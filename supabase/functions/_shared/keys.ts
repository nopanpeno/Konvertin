// Kunci Supabase untuk Edge Function. Format baru dibaca dari SUPABASE_*_KEYS (JSON, entri default),
// format lama (SUPABASE_*_KEY) dipakai sebagai cadangan.
function pick(dictName: string, legacyName: string): string {
  const raw = Deno.env.get(dictName);
  if (raw) {
    try {
      const dict = JSON.parse(raw) as Record<string, unknown>;
      const value = dict.default ?? Object.values(dict)[0];
      if (typeof value === "string" && value) return value;
    } catch {
      // format tidak dikenal: lanjut ke nama lama
    }
  }
  return Deno.env.get(legacyName) ?? "";
}

export const secretKey = () => pick("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
export const publishableKey = () => pick("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
