// Tes logika Midtrans. Jalankan: node --experimental-strip-types --test supabase/functions/_shared/midtrans.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { basicAuth, buildSnapPayload, checkoutAllowed, MAX_PENDING_CHECKOUTS, mapTransaction, parseGrossAmount, safeEqual, snapBaseUrl, verifySignature } from "./midtrans.ts";

const KEY = "SB-Mid-server-test-key";

test("signature cocok dengan hitungan SHA-512 independen", async () => {
  const order = "KVT-abc123", status = "200", gross = "29000.00";
  const expected = createHash("sha512").update(order + status + gross + KEY).digest("hex");
  assert.equal(await verifySignature(order, status, gross, KEY, expected), true);
  assert.equal(await verifySignature(order, status, gross, KEY, expected.toUpperCase()), true);
});

test("signature salah atau nominal diubah ditolak", async () => {
  const order = "KVT-abc123", status = "200", gross = "29000.00";
  const good = createHash("sha512").update(order + status + gross + KEY).digest("hex");
  assert.equal(await verifySignature(order, status, "1000.00", KEY, good), false);
  assert.equal(await verifySignature(order, status, gross, "kunci-lain", good), false);
  assert.equal(await verifySignature(order, status, gross, KEY, ""), false);
  assert.equal(await verifySignature("", status, gross, KEY, good), false);
});

test("safeEqual menolak panjang berbeda", () => {
  assert.equal(safeEqual("abc", "abcd"), false);
  assert.equal(safeEqual("abc", "abd"), false);
  assert.equal(safeEqual("abc", "abc"), true);
});

test("parseGrossAmount hanya menerima rupiah bulat", () => {
  assert.equal(parseGrossAmount("29000.00"), 29000);
  assert.equal(parseGrossAmount("29000"), 29000);
  assert.equal(parseGrossAmount("29000.5"), null);
  assert.equal(parseGrossAmount("-1"), null);
  assert.equal(parseGrossAmount("1e5"), null);
  assert.equal(parseGrossAmount(""), null);
});

test("mapTransaction memetakan status Midtrans ke status pembayaran", () => {
  assert.equal(mapTransaction("settlement", ""), "paid");
  assert.equal(mapTransaction("capture", "accept"), "paid");
  assert.equal(mapTransaction("capture", "challenge"), "pending");
  assert.equal(mapTransaction("capture", "deny"), "failed");
  assert.equal(mapTransaction("capture", ""), "pending");
  assert.equal(mapTransaction("pending", ""), "pending");
  assert.equal(mapTransaction("deny", ""), "failed");
  assert.equal(mapTransaction("failure", ""), "failed");
  assert.equal(mapTransaction("cancel", ""), "cancelled");
  assert.equal(mapTransaction("expire", ""), "expired");
  assert.equal(mapTransaction("refund", ""), "ignored");
});

test("snapBaseUrl memakai host sandbox secara default", () => {
  assert.equal(snapBaseUrl(false), "https://app.sandbox.midtrans.com/snap/v1");
  assert.equal(snapBaseUrl(true), "https://app.midtrans.com/snap/v1");
});

test("basicAuth sama dengan base64 server key + titik dua", () => {
  assert.equal(basicAuth(KEY), "Basic " + Buffer.from(KEY + ":").toString("base64"));
});

test("buildSnapPayload memotong teks dan menambah callback hanya jika ada", () => {
  const base = { orderId: "KVT-1", amount: 29000, planId: "premium_monthly", planName: "Premium Bulanan", customerName: "", email: "a@b.id" };
  const plain = buildSnapPayload(base) as Record<string, any>;
  assert.equal(plain.transaction_details.gross_amount, 29000);
  assert.equal(plain.customer_details.first_name, "Pengguna");
  assert.equal(plain.item_details[0].name, "Konvertin Premium Bulanan");
  assert.equal("callbacks" in plain, false);
  const withFinish = buildSnapPayload({ ...base, finishUrl: "https://x.example/profil.html#billing" }) as Record<string, any>;
  assert.equal(withFinish.callbacks.finish, "https://x.example/profil.html#billing");
  const long = buildSnapPayload({ ...base, customerName: "n".repeat(90) }) as Record<string, any>;
  assert.equal(long.customer_details.first_name.length, 50);
});

test("checkoutAllowed menolak setelah batas pesanan pending tercapai", () => {
  assert.equal(checkoutAllowed(0), true);
  assert.equal(checkoutAllowed(MAX_PENDING_CHECKOUTS - 1), true);
  assert.equal(checkoutAllowed(MAX_PENDING_CHECKOUTS), false);
  assert.equal(checkoutAllowed(MAX_PENDING_CHECKOUTS + 5), false);
  assert.equal(checkoutAllowed(-1), false);
  assert.equal(checkoutAllowed(NaN), false);
});
