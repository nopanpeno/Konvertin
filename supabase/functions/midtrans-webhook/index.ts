// POST /functions/v1/midtrans-webhook  (dipanggil Midtrans, deploy dengan --no-verify-jwt)
// Keaslian dicek lewat signature_key. Langganan hanya aktif lewat activate_subscription setelah status lunas.
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { mapTransaction, parseGrossAmount, verifySignature } from "../_shared/midtrans.ts";
import { json } from "../_shared/http.ts";
import { secretKey } from "../_shared/keys.ts";

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Metode tidak diizinkan." }, 405);

  const serverKey = Deno.env.get("MIDTRANS_SERVER_KEY") ?? "";
  if (!serverKey) return json({ error: "Webhook belum dikonfigurasi." }, 503);

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return json({ error: "Body tidak valid." }, 400);
  }

  const orderId = String(data.order_id ?? "");
  const statusCode = String(data.status_code ?? "");
  const grossAmount = String(data.gross_amount ?? "");
  const signature = String(data.signature_key ?? "");
  if (!(await verifySignature(orderId, statusCode, grossAmount, serverKey, signature))) {
    return json({ error: "Signature tidak valid." }, 401);
  }

  const amount = parseGrossAmount(grossAmount);
  const transactionStatus = String(data.transaction_status ?? "").toLowerCase();
  const fraudStatus = String(data.fraud_status ?? "").toLowerCase();
  const state = mapTransaction(transactionStatus, fraudStatus);

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: payment, error: findError } = await admin.from("payments")
    .select("id,amount,status,subscription_id").eq("order_id", orderId).maybeSingle();
  if (findError) {
    console.error("baca payments gagal:", findError.message);
    return json({ error: "Gagal membaca pembayaran." }, 500);
  } // Midtrans akan mencoba lagi
  if (!payment) return json({ error: "Pesanan tidak dikenal." }, 404);

  if (state === "paid") {
    // Nominal harus cocok dengan harga di database, meski signature sudah valid.
    if (amount === null || amount !== payment.amount) return json({ error: "Nominal tidak cocok." }, 400);
    const { error } = await admin.rpc("activate_subscription", { p_order_id: orderId, p_provider_status: transactionStatus });
    if (error) return json({ error: "Gagal mengaktifkan langganan." }, 500); // Midtrans akan mencoba lagi
    return json({ ok: true, order_id: orderId, state });
  }

  if (state === "failed" || state === "cancelled" || state === "expired") {
    // Pembayaran yang sudah lunas tidak boleh diturunkan statusnya oleh notifikasi terlambat.
    if (payment.status !== "paid") {
      await admin.from("payments").update({ status: state }).eq("id", payment.id).neq("status", "paid");
      const subStatus = state === "expired" ? "expired" : state === "cancelled" ? "cancelled" : "failed";
      await admin.from("subscriptions").update({ status: subStatus })
        .eq("id", payment.subscription_id).eq("status", "pending");
    }
  }
  return json({ ok: true, order_id: orderId, state });
});
