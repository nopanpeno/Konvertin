// Logika Midtrans yang tidak bergantung pada runtime. Dipakai Edge Function dan tes Node.
// Sumber resmi: docs.midtrans.com (Snap API dan notifikasi HTTP).

export type PaymentState = "paid" | "pending" | "failed" | "cancelled" | "expired" | "ignored";

export function snapBaseUrl(isProduction: boolean): string {
  return isProduction ? "https://app.midtrans.com/snap/v1" : "https://app.sandbox.midtrans.com/snap/v1";
}

export function basicAuth(serverKey: string): string {
  return "Basic " + btoa(serverKey + ":");
}

// signature_key = SHA512(order_id + status_code + gross_amount + server_key), dalam hex.
export async function sha512Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifySignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
  provided: string,
): Promise<boolean> {
  if (!orderId || !serverKey || !provided) return false;
  const expected = await sha512Hex(orderId + statusCode + grossAmount + serverKey);
  return safeEqual(provided.toLowerCase(), expected);
}

// Bandingkan dua string tanpa berhenti di karakter pertama yang beda.
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Nominal notifikasi berupa string, mis. "29000.00". Hanya rupiah bulat yang diterima.
export function parseGrossAmount(gross: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(gross)) return null;
  const value = Number(gross);
  return Number.isInteger(value) ? value : null;
}

// Peta status transaksi Midtrans ke status pembayaran di database.
export function mapTransaction(transactionStatus: string, fraudStatus: string): PaymentState {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      if (fraudStatus === "accept") return "paid";
      if (fraudStatus === "deny") return "failed";
      return "pending"; // challenge: menunggu tinjauan Midtrans
    case "pending":
      return "pending";
    case "deny":
    case "failure":
      return "failed";
    case "cancel":
      return "cancelled";
    case "expire":
      return "expired";
    default:
      return "ignored"; // refund, chargeback, dll. ditangani manual
  }
}

export function buildSnapPayload(input: {
  orderId: string;
  amount: number;
  planId: string;
  planName: string;
  customerName: string;
  email: string;
  finishUrl?: string;
}) {
  const payload: Record<string, unknown> = {
    transaction_details: { order_id: input.orderId, gross_amount: input.amount },
    item_details: [{
      id: input.planId.slice(0, 50),
      price: input.amount,
      quantity: 1,
      name: `Konvertin ${input.planName}`.slice(0, 50),
    }],
    customer_details: {
      first_name: input.customerName.slice(0, 50) || "Pengguna",
      email: input.email,
    },
  };
  if (input.finishUrl) payload.callbacks = { finish: input.finishUrl };
  return payload;
}

// Batas pesanan yang masih pending per user dalam jendela waktu tertentu. Dipakai create-checkout
// supaya satu akun tidak bisa membuat baris pending tanpa batas.
export const PENDING_WINDOW_MINUTES = 60;
export const MAX_PENDING_CHECKOUTS = 3;

export function checkoutAllowed(pendingCount: number): boolean {
  return Number.isInteger(pendingCount) && pendingCount >= 0 && pendingCount < MAX_PENDING_CHECKOUTS;
}
