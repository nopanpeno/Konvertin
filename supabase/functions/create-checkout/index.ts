// POST /functions/v1/create-checkout  body: { plan_id }
// Harga diambil dari tabel plans di server, bukan dari browser. Mengembalikan redirect_url Midtrans Snap.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { buildSnapPayload, basicAuth, checkoutAllowed, PENDING_WINDOW_MINUTES, snapBaseUrl } from "../_shared/midtrans.ts";
import { CORS_HEADERS, json } from "../_shared/http.ts";
import { publishableKey, secretKey } from "../_shared/keys.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Metode tidak diizinkan." }, 405);

  const serverKey = Deno.env.get("MIDTRANS_SERVER_KEY") ?? "";
  if (!serverKey) return json({ error: "Pembayaran belum aktif. Admin perlu mengatur kredensial Midtrans." }, 503);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Masuk dulu untuk berlangganan." }, 401);

  const userClient = createClient(supabaseUrl, publishableKey(), { auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "Sesi kamu sudah habis. Masuk lagi." }, 401);
  const user = userData.user;

  let body: { plan_id?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Permintaan tidak valid." }, 400);
  }
  const planId = typeof body.plan_id === "string" ? body.plan_id : "";

  const admin = createClient(supabaseUrl, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: plan, error: planError } = await admin.from("plans").select("plan_id,name,price").eq("plan_id", planId).eq("active", true).maybeSingle();
  if (planError) {
    console.error("baca plans gagal:", planError.message);
    return json({ error: "Server belum bisa membaca paket. Coba lagi nanti." }, 500);
  }
  if (!plan || plan.price <= 0) return json({ error: "Paket langganan tidak valid." }, 400);

  // Batasi pesanan yang belum dibayar per user, supaya tabel tidak dipenuhi baris pending.
  const since = new Date(Date.now() - PENDING_WINDOW_MINUTES * 60_000).toISOString();
  const { count: pendingCount, error: pendingError } = await admin.from("payments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("status", "pending").gte("created_at", since);
  if (pendingError) {
    console.error("hitung pesanan pending gagal:", pendingError.message);
    return json({ error: "Server belum bisa memeriksa pesanan. Coba lagi nanti." }, 500);
  }
  if (!checkoutAllowed(pendingCount ?? 0)) {
    return json({ error: "Ada terlalu banyak pesanan yang belum dibayar. Selesaikan salah satunya, atau coba lagi nanti." }, 429);
  }

  const orderId = "KVT-" + crypto.randomUUID().replaceAll("-", "");
  const { data: sub, error: subError } = await admin.from("subscriptions")
    .insert({ user_id: user.id, plan_id: plan.plan_id, status: "pending" })
    .select("id").single();
  if (subError || !sub) {
    console.error("insert subscriptions gagal:", subError?.message);
    return json({ error: "Gagal membuat pesanan. Coba lagi." }, 500);
  }

  const { error: payError } = await admin.from("payments").insert({
    user_id: user.id, subscription_id: sub.id, order_id: orderId,
    amount: plan.price, currency: "IDR", status: "pending", provider: "midtrans",
  });
  if (payError) {
    console.error("insert payments gagal:", payError.message);
    await admin.from("subscriptions").update({ status: "failed" }).eq("id", sub.id);
    return json({ error: "Gagal membuat pesanan. Coba lagi." }, 500);
  }

  const isProduction = Deno.env.get("MIDTRANS_IS_PRODUCTION") === "1";
  const siteUrl = Deno.env.get("SITE_URL") ?? "";
  const payload = buildSnapPayload({
    orderId,
    amount: plan.price,
    planId: plan.plan_id,
    planName: plan.name,
    customerName: String(user.user_metadata?.display_name ?? user.user_metadata?.full_name ?? ""),
    email: user.email ?? "",
    finishUrl: siteUrl ? `${siteUrl.replace(/\/+$/, "")}/harga.html#pembayaran` : undefined,
  });

  let snap: { token?: string; redirect_url?: string } | null = null;
  try {
    const res = await fetch(`${snapBaseUrl(isProduction)}/transactions`, {
      method: "POST",
      headers: { Authorization: basicAuth(serverKey), "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) snap = await res.json();
  } catch {
    snap = null;
  }

  if (!snap?.redirect_url) {
    await admin.from("payments").update({ status: "failed" }).eq("order_id", orderId);
    await admin.from("subscriptions").update({ status: "failed" }).eq("id", sub.id);
    return json({ error: "Midtrans belum bisa membuat pembayaran. Coba lagi nanti." }, 502);
  }

  await admin.from("payments").update({ snap_token: snap.token ?? null, redirect_url: snap.redirect_url })
    .eq("order_id", orderId);
  return json({ order_id: orderId, redirect_url: snap.redirect_url, status: "pending" }, 201);
});
