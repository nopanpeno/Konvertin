// Bangun halaman statis dari tools.json.
// Pakai: node scripts/build.mjs
// Output: frontend/. API_BASE="/" mengaktifkan tool server dan UI akun satu origin; kosong = build GitHub Pages tanpa UI akun dan tool server berlabel Segera.
// Env opsional lain: API_BASE (URL backend), ADS=1 + ADSENSE_ID + ADSENSE_SLOT (iklan), GTM_ID (Google Tag Manager, mis. GTM-XXXX), SITE_URL (untuk sitemap), EMAIL (email kontak; default novankaresa@students.amikom.ac.id)
// FFMPEG_CORE_BASE: URL unduhan mesin audio. Kosong/tidak diisi = pakai salinan lokal di vendor/ffmpeg-core/ (tanpa CDN pihak ketiga).
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "frontend");
// versi file lewat isi, supaya browser tidak memakai css/js lama setelah deploy
const ver = (f) => createHash("md5").update(readFileSync(join(root, f))).digest("hex").slice(0, 8);

// Ikon garis (gaya Lucide) untuk menu akun dan hamburger.
const ICON_PATHS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sliders: '<path d="M4 6h6M14 6h6M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="12" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
  userPlus: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7"/><path d="M19 8v6M16 11h6"/>',
  // ikon kategori tool (beranda)
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  film: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5"/>',
  compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  slides: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21l4-4 4 4M12 17v4"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  captions: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 11h3M14 11h3M7 15h7"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  devices: '<rect x="3" y="4" width="13" height="10" rx="2"/><path d="M7 20h5M9.5 14v6"/><rect x="18" y="9" width="4" height="11" rx="1"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.85 12.15L19 4M18 5l2 2M15 8l2 2"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v-3M12 15V8M17 15v-6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  crown: '<path d="M2 18h20l-2-10-5 4-3-6-3 6-5-4z"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17h.01"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/>',
  headset: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 19a2 2 0 0 1-2 2h-4v-6h4a2 2 0 0 1 2 2zM3 19a2 2 0 0 0 2 2h4v-6H5a2 2 0 0 0-2 2z"/>',
};
const icon = (name) => `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
const data = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "tools.json"), "utf8"));
const apiBaseArg = process.argv.slice(2).find((arg) => arg.startsWith("--api-base="));
const API_BASE = process.env.API_BASE ?? apiBaseArg?.slice("--api-base=".length) ?? "";
if (API_BASE && API_BASE !== "/") {
  let apiUrl;
  try {
    apiUrl = new URL(API_BASE);
  } catch {
    throw new Error("API_BASE harus berupa URL backend lengkap atau '/'.");
  }
  if (!["https:", "http:"].includes(apiUrl.protocol) || (apiUrl.protocol === "http:" && !["localhost", "127.0.0.1"].includes(apiUrl.hostname))) {
    throw new Error("API_BASE publik harus memakai HTTPS; HTTP hanya diizinkan untuk localhost.");
  }
}
// UI akun tampil pada build satu origin (API_BASE="/"). Build lintas origin (mis. Pages + backend Render) butuh ACCOUNT_UI=1 dan backend dengan KONVERTIN_APP_BASE_URL.
const ACCOUNT_UI = API_BASE === "/" || process.env.ACCOUNT_UI === "1";
if (process.env.ACCOUNT_UI === "1" && !API_BASE) throw new Error("ACCOUNT_UI=1 butuh API_BASE (URL backend).");
const STATIC_MODE = !API_BASE;
// Mode Supabase: login dan riwayat lewat Supabase, tanpa backend sendiri. Cukup SUPABASE_URL dan SUPABASE_KEY (publishable/anon key, bukan secret).
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SUPABASE_KEY = process.env.SUPABASE_KEY || "";
const SUPABASE_GOOGLE = process.env.SUPABASE_GOOGLE === "1";
const SB_UI = !!(SUPABASE_URL && SUPABASE_KEY);
if (SB_UI) {
  let sbUrl;
  try { sbUrl = new URL(SUPABASE_URL); } catch { throw new Error("SUPABASE_URL harus berupa URL project, mis. https://xxxx.supabase.co"); }
  if (sbUrl.protocol !== "https:" || sbUrl.pathname !== "/") throw new Error("SUPABASE_URL harus HTTPS dan tanpa path (hapus /rest/v1/).");
  if (/^sb_secret_|service_role/.test(SUPABASE_KEY) || SUPABASE_KEY.split(".").length === 3 && /service_role/.test(Buffer.from(SUPABASE_KEY.split(".")[1], "base64").toString())) {
    throw new Error("SUPABASE_KEY tidak boleh secret/service_role. Pakai publishable atau anon key.");
  }
  if (ACCOUNT_UI) throw new Error("Mode Supabase tidak bisa dipakai bersama akun backend (API_BASE='/' atau ACCOUNT_UI=1).");
}
const ADS = process.env.ADS === "1";
const SITE_URL = (process.env.SITE_URL || "").replace(/\/$/, "");
const EMAIL = process.env.EMAIL || "novankaresa@students.amikom.ac.id";
// AdSense: ADS=1 + ADSENSE_ID (ca-pub-...) memuat skrip dan menulis ads.txt. ADSENSE_SLOT (angka) menampilkan satu unit iklan di bawah daftar file.
// Catatan: sebelum iklan benar-benar hidup untuk pengunjung EEA/UK, pasang banner persetujuan cookie.
const ADSENSE_ID = /^ca-pub-\d+$/.test(process.env.ADSENSE_ID || "") ? process.env.ADSENSE_ID : "";
const ADSENSE_SLOT = /^\d+$/.test(process.env.ADSENSE_SLOT || "") ? process.env.ADSENSE_SLOT : "";
const ADS_LIVE = ADS && !!ADSENSE_ID;
// Google Tag Manager: GTM_ID (GTM-XXXX) memasang snippet GTM di setiap halaman. Tag Google Analytics 4 (G-XXXX) diatur di dalam container GTM, bukan di build ini.
const GTM_ID = /^GTM-[A-Z0-9]+$/.test(process.env.GTM_ID || "") ? process.env.GTM_ID : "";
// Kosong = tidak ada baris tambahan, jadi build tanpa GTM_ID identik dengan sebelumnya.
const GTM_HEAD = GTM_ID ? `
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
<script async src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}"></script>` : "";
const GTM_BODY = GTM_ID ? `
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : "";
// Iklan sementara: pop-up 10 detik sebelum unduhan untuk pengguna tanpa langganan aktif, berisi slot iklan dan QRIS (frontend/img/qris-iklan.webp). Ubah ke false untuk mematikan.
const DOWNLOAD_AD = true;
const guides = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "guides.json"), "utf8"));
// Mesin audio: default dari repo sendiri (vendor/ffmpeg-core), bukan CDN pihak ketiga.
const FFMPEG_LOCAL = existsSync(join(root, "vendor", "ffmpeg-core", "ffmpeg-core.wasm"));
const FFMPEG_CORE_BASE = process.env.FFMPEG_CORE_BASE || (FFMPEG_LOCAL ? "./vendor/ffmpeg-core" : "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd");
// Teks privasi harus cocok dengan asal mesin audio yang benar-benar dipakai build ini.
const FFMPEG_HOST = /^https?:\/\//.test(FFMPEG_CORE_BASE) ? new URL(FFMPEG_CORE_BASE).hostname : "";
const FFMPEG_NOTE = FFMPEG_HOST
  ? `Untuk konversi audio, browser mengunduh mesin pemroses (ffmpeg.wasm) dari ${FFMPEG_HOST}, layanan pihak ketiga.`
  : "Untuk konversi audio, browser memuat mesin pemroses (ffmpeg.wasm) dari situs ini sendiri, bukan dari pihak ketiga, lalu menyimpannya di browser.";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (path, content) => {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};

const isSoon = (t) => t.side === "server" && !API_BASE;
const cats = data.categories;
const tools = data.tools;
const byCat = (id) => tools.filter((t) => t.cat === id);
// ikon dan warna tile kategori di beranda; warna mengikuti palet di style.css
const CAT_META = {
  gambar: { icon: "img", tone: "sky" },
  audio: { icon: "music", tone: "accent" },
  video: { icon: "film", tone: "lav" },
  kompres: { icon: "compress", tone: "light" },
  dokumen: { icon: "doc", tone: "navy" },
  ebook: { icon: "book", tone: "mint" },
  spreadsheet: { icon: "table", tone: "mint" },
  presentasi: { icon: "slides", tone: "amber" },
  data: { icon: "database", tone: "amber" },
  "3d": { icon: "cube", tone: "lav" },
  geo: { icon: "map", tone: "sky" },
  subtitle: { icon: "captions", tone: "light" },
  arsip: { icon: "archive", tone: "navy" },
  metadata: { icon: "info", tone: "accent" },
  keamanan: { icon: "shield", tone: "mint" },
};

// Logo "G" Google (warna resmi), inline supaya tidak memuat aset pihak ketiga.
const GOOGLE_LOGO = '<svg class="google-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const googleBlock = SUPABASE_GOOGLE ? `<button class="btn ghost google-login" type="button">${GOOGLE_LOGO}<span>Lanjutkan dengan Google</span></button>
        <div class="login-divider"><span>atau pakai email</span></div>` : "";

// ---------- layout ----------
function layout({ title, desc, body, path, bodyClass = "", scripts = "", noindex = false }) {
  const pathDepth = path.endsWith("/") ? path.split("/").filter(Boolean).length : 0;
  const rootHref = pathDepth ? "../".repeat(pathDepth) : "./";
  const homeHref = `${rootHref}index.html`;
  const stylesheet = `${rootHref}css/style.css?v=${ver("css/style.css")}`;
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${GTM_HEAD}
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${SITE_URL ? `<link rel="canonical" href="${SITE_URL}${path}">` : ""}
${noindex ? `<meta name="robots" content="noindex">` : ""}
${ADS_LIVE ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ID}" crossorigin="anonymous"></script>` : ""}

<meta name="color-scheme" content="light">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="${rootHref}logo-mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${stylesheet}">
</head>
<body class="${bodyClass}${path === "/" ? " home-page" : ""}${ADS ? " ads-on" : ""}">${GTM_BODY}
<a class="skip" href="#main">Lewati ke isi</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="${homeHref}" aria-label="Konvertin, beranda"><img src="${rootHref}logo.svg" alt="" width="159" height="41"></a>
    <nav aria-label="Utama">
      <ul>
        <li class="nl"><a href="${homeHref}#tool">Tool</a></li>
        <li class="nl"><a href="${homeHref}#cara-kerja">Cara kerja</a></li>
        <li class="nl"><a href="${homeHref}#privasi">Privasi</a></li>
        <li class="nl"><a href="${homeHref}#faq">FAQ</a></li>
        ${SB_UI ? `<li class="nl"><a href="${rootHref}harga.html">Langganan</a></li>` : ""}
        ${ACCOUNT_UI ? `<li id="account-login-item"><a id="account-link" href="${rootHref}akun.html">Masuk</a></li>
        <li id="account-menu-item" hidden>
          <details class="account-menu">
            <summary id="account-menu-name">Akun</summary>
            <div class="account-menu-panel">
              <a id="account-dashboard-link" data-user-href="${rootHref}profil.html" data-admin-href="${rootHref}admin.html" href="${rootHref}profil.html">${icon("grid")}Dashboard</a>
              <a id="account-settings-link" data-user-href="${rootHref}profil.html#settings" data-admin-href="${rootHref}admin.html#admin-tools" href="${rootHref}profil.html#settings">${icon("sliders")}Pengaturan</a>
              <a id="account-history-link" href="${rootHref}riwayat.html">${icon("history")}Riwayat konversi</a>
              <button id="account-menu-logout" data-account-logout type="button">${icon("logout")}Keluar</button>
            </div>
          </details>
        </li>` : ""}
        ${SB_UI ? `<li id="account-login-item"><a id="account-link" href="${rootHref}akun.html">Masuk</a></li>
        <li id="account-menu-item" hidden>
          <details class="account-menu">
            <summary id="account-menu-name">Akun</summary>
            <div class="account-menu-panel">
              <a href="${rootHref}profil.html">${icon("user")}Profil saya</a>
              <a class="account-menu-mobile" href="${rootHref}harga.html">${icon("tag")}Langganan</a>
              <a href="${rootHref}riwayat.html">${icon("history")}Riwayat konversi</a>
              <button id="account-menu-logout" data-account-logout type="button">${icon("logout")}Keluar</button>
            </div>
          </details>
        </li>` : ""}
      </ul>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer>
  <div class="wrap footer-layout">
    <div class="footer-brand">
      <a class="footer-logo" href="${homeHref}" aria-label="Konvertin, kembali ke beranda"><img src="${rootHref}logo.svg" alt="" width="159" height="41"></a>
      <p>Ruang kerja file yang simpel, rapi, dan siap membantu.</p>
    </div>
    <div class="footer-links">
      <span class="footer-label">JELAJAHI KONVERTIN</span>
      <ul>
        <li><a href="${homeHref}#tool">Semua tool</a></li>
        <li><a href="${homeHref}#cara-kerja">Cara kerja</a></li>
        <li><a href="${homeHref}#privasi">Privasi file</a></li>
        <li><a href="${homeHref}#faq">FAQ</a></li>
      </ul>
    </div>
    <div class="footer-meta">
      <ul>
        <li><a href="${rootHref}tentang.html">Tentang</a></li>
        <li><a href="${rootHref}privasi.html">Kebijakan privasi</a></li>
        <li><a href="${rootHref}syarat.html">Syarat penggunaan</a></li>
        <li><a href="${rootHref}bantuan.html">Bantuan</a></li>
        <li><a href="${rootHref}kontak.html">Kontak</a></li>
      </ul>
      <span>© ${new Date().getFullYear()} Konvertin</span>
    </div>
  </div>
</footer>
<script src="${rootHref}js/config.js"></script>
${ACCOUNT_UI ? `<script src="${rootHref}js/accounts.js?v=${ver("js/accounts.js")}" defer></script>` : ""}
${SB_UI ? `<script src="${rootHref}vendor/supabase.js?v=${ver("vendor/supabase.js")}" defer></script>
<script src="${rootHref}js/supabase-accounts.js?v=${ver("js/supabase-accounts.js")}" defer></script>` : ""}
<script src="${rootHref}js/app.js?v=${ver("js/app.js")}" defer></script>
${scripts}
</body>
</html>
`;
}

// ---------- beranda ----------
function toolCard(t) {
  const tag = isSoon(t) ? `<span class="tag">Segera</span>` : "";
  const inner = `<span><span class="t">${esc(t.name)}</span><span class="s">${esc(t.short)}</span></span>${tag}`;
  const search = esc((t.name + " " + t.short + " " + t.inputs + " " + t.slug).toLowerCase());
  return isSoon(t)
    ? `<li data-search="${search}"><div class="soon">${inner}</div></li>`
    : `<li data-search="${search}"><a href="./${t.slug}/index.html">${inner}</a></li>`;
}

// tile kategori: klik untuk menampilkan daftar tool kategori itu (lihat initHome di app.js)
function catTile(c, i) {
  const all = byCat(c.id);
  const soon = all.filter(isSoon).length;
  const ready = all.length - soon;
  const meta = CAT_META[c.id] || { icon: "grid", tone: "sky" };
  const count = `${ready} siap${soon ? ` · ${soon} segera` : ""}`;
  return `      <button type="button" class="cat-tab cat-tile${i === 0 ? " is-active" : ""}" data-tone="${meta.tone}" data-cat-tab="${c.id}" aria-pressed="${i === 0}">
        <span class="cat-tile-icon" aria-hidden="true">${icon(meta.icon)}</span>
        <span class="cat-tile-text"><span class="cat-tile-name">${esc(c.label)}</span><span class="cat-tile-count">${count}</span></span>
      </button>`;
}

const catBlocks = cats
  .map((c) => `    <div class="cat" data-cat="${c.id}">
      <h3>${c.label}</h3>
      <ul class="tool-list">
${byCat(c.id).map(toolCard).join("\n")}
      </ul>
    </div>`)
  .join("\n");

// pasangan format untuk kalimat di hero
const NAMA = { word: "Word", excel: "Excel", pptx: "PowerPoint", gambar: "Gambar" };
const nama = (x) => NAMA[x] || x.toUpperCase();
// Tiap kartu yang bergerak di hero mewakili satu kategori file: format asal -> hasil.
// Ikon dokumen (gambar vektor) dengan label format dan logo di dalam halaman.
const HERO_DOC_ICON = `<span class="hero-file-icon hero-doc-art"><svg class="hero-doc-svg" viewBox="0 0 740 740" focusable="false"><rect class="doc-back" x="115" y="125" width="395" height="545" rx="32"/><path class="doc-page" d="M262 68H535L625 158V580Q625 610 595 610H262Q232 610 232 580V98Q232 68 262 68Z"/><path class="doc-fold" d="M535 68V138Q535 155 552 155H625"/></svg><span class="hero-doc-label">DOCX</span><img class="hero-doc-logo" src="./logo-mark.svg" alt="" width="60" height="60"></span>`;
const HERO_PASS_PAIRS = [
  ["MP4", "WEBM"],
  ["PPTX", "PDF"],
  ["M4A", "MP3"],
];
const pairs = tools
  .filter((t) => !isSoon(t) && /^[a-z0-9]+-ke-[a-z0-9]+$/.test(t.slug))
  .map((t) => { const [a, b] = t.slug.split("-ke-"); return [a, b, t.slug, nama(b)]; });
const fromLabels = [...new Set(pairs.map((p) => nama(p[0])))];
const toLabels = [...new Set(pairs.map((p) => p[3]))];
// satu kotak per kata; semua label ditumpuk di sel yang sama supaya lebar kotak tetap
const slot = (id, labels) => `<b class="slot" id="${id}">${labels.map((l, i) => `<span${i === 0 ? ' class="on"' : ""}>${l}</span>`).join("")}</b>`;

const index = layout({
  title: "Konvertin: Konverter Dokumen, Spreadsheet, Presentasi, Gambar, dan Audio",
  desc: "Konversi file dokumen, spreadsheet, presentasi, gambar, dan audio langsung di browser. File tidak diunggah ke server.",
  path: "/",
  body: `
<section class="hero">
  <div class="wrap hero-layout">
    <div class="hero-copy">
      <p class="hero-eyebrow"><span aria-hidden="true"></span> Ruang konversi file yang praktis</p>
      <h1>Ubah file.<br><span>Lebih mudah.</span></h1>
      <div class="hero-conversion">
        <span class="hero-conversion-label">PILIHAN FORMAT</span>
        <div class="swap" aria-label="Contoh format yang didukung">
          <b class="slot" id="swap-from">${fromLabels.map((l, i) => `<span${i === 0 ? ' class="on"' : ""}>${l}</span>`).join("")}</b>
          <span class="swap-arrow" aria-hidden="true">→</span>
          <b class="slot" id="swap-to">${toLabels.map((l, i) => `<span${i === 0 ? ' class="on"' : ""}>${l}</span>`).join("")}</b>
        </div>
      </div>
      <p class="lead">${STATIC_MODE ? "Semua tool diproses langsung di browser, jadi file tidak keluar dari perangkatmu." + (SB_UI ? " Masuk untuk menyimpan riwayat." : "") : ACCOUNT_UI ? "Semua tool diproses langsung di browser, jadi file tidak diunggah. Pakai tanpa akun, atau masuk untuk menyimpan riwayat." : "Semua tool diproses langsung di browser; file tidak diunggah. Versi ini belum menyediakan akun atau riwayat."}</p>
      <div class="hero-go">
        <a class="btn" href="#tool">Jelajahi semua tool <span aria-hidden="true">→</span></a>
        <a class="btn ghost" href="#cara-kerja">Lihat cara kerja</a>
      </div>
      <ul class="hero-highlights" aria-label="Keunggulan Konvertin">
        <li><span aria-hidden="true">✓</span> Tanpa instalasi</li>
        <li><span aria-hidden="true">✓</span> File tidak diunggah ke server</li>
      </ul>
    </div>
    <div class="hero-visual" aria-hidden="true">
      <div class="hero-midline"></div>
      <div class="hero-brand">
        <img src="./logo-mark.svg" alt="" width="184" height="184">
      </div>
      <div class="hero-file-card hero-pass">
        ${HERO_DOC_ICON}
        <span><strong>MP4</strong></span>
      </div>
      <div class="hero-file-card hero-pass hero-pass-b">
        ${HERO_DOC_ICON}
        <span><strong>PPTX</strong></span>
      </div>
      <div class="hero-file-card hero-pass hero-pass-c">
        ${HERO_DOC_ICON}
        <span><strong>M4A</strong></span>
      </div>
    </div>
  </div>
</section>
<script>
(function () {
  var pairs = ${JSON.stringify(pairs.map((p) => [nama(p[0]), p[3]]))};
  var a = document.getElementById("swap-from"), b = document.getElementById("swap-to");
  if (!a || !b || pairs.length < 2) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function show(slot, label) {
    Array.prototype.forEach.call(slot.children, function (s) { s.className = s.textContent === label ? "on" : ""; });
  }
  var i = 0;
  setInterval(function () {
    i = (i + 1) % pairs.length;
    show(a, pairs[i][0]);
    show(b, pairs[i][1]);
  }, 1800);
})();
</script>
<script>
(function () {
  var visual = document.querySelector(".hero-visual");
  var logo = document.querySelector(".hero-brand");
  var els = Array.prototype.slice.call(document.querySelectorAll(".hero-pass"));
  if (!visual || !logo || !els.length || !window.requestAnimationFrame) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var pairs = ${JSON.stringify(HERO_PASS_PAIRS)};
  // Tiap kartu jalan sendiri naik turun di jalurnya, kiri atau kanan logo. Kalau menabrak kartu lain
  // atau logo, kartu berbalik arah. Kartu yang dilepas tetap di tempat, lalu lanjut jalan dari situ.
  var DOWN_MS = 9000, UP_MS = 14000, PAUSE_MS = 1200, GAP = 4, MARGIN = 4;
  var SIDE = [-1, 1, -1], DIR = [1, -1, 1];
  // kecepatan tiap kartu sedikit beda, supaya dua kartu di jalur yang sama tidak terus bertemu di tempat yang sama
  var SPD = [1, 1.3, 0.85];
  var states = els.map(function (el, k) {
    return {
      k: k, el: el, side: SIDE[k % SIDE.length], dir: DIR[k % DIR.length], spd: SPD[k % SPD.length], wait: 0,
      drag: null, idx: k % pairs.length, key: -1,
      x: 0, y: 0, w: 0, h: 0,
      ext: el.querySelector(".hero-doc-label"), name: el.querySelector("strong")
    };
  });
  var started = false, inView = false, raf = 0, last = 0, rz = 0;

  function pop(el) {
    el.classList.remove("is-swap");
    void el.offsetWidth;
    el.classList.add("is-swap");
  }
  // Ukuran dan posisi logo dihitung ulang tiap frame supaya ikut lebar layar.
  function geom() {
    var lw = logo.offsetWidth, rad = getComputedStyle(logo).borderTopLeftRadius, f = 0.34;
    if (rad.indexOf("%") > -1) f = parseFloat(rad) / 100;
    else if (rad.indexOf("px") > -1) f = parseFloat(rad) / lw;
    // jari-jari lingkaran penghalang: jarak terjauh dari pusat ke tepi logo yang sudutnya membulat
    var k = (0.5 - f) * Math.SQRT2 + f;
    return {
      c: { x: logo.offsetLeft + lw / 2, y: logo.offsetTop + logo.offsetHeight / 2, r: lw * k },
      vw: visual.clientWidth, vh: visual.clientHeight
    };
  }
  // Kartu tidak boleh menyentuh lingkaran logo (sisa 1px supaya pembulatan piksel aman).
  function hitsLogo(x, y, w, h, c) {
    var qx = Math.max(x, Math.min(c.x, x + w)), qy = Math.max(y, Math.min(c.y, y + h));
    return Math.hypot(qx - c.x, qy - c.y) < c.r + 1;
  }
  // Kartu lain tidak boleh tertumpuk, dengan jarak aman MARGIN.
  function overlapsCard(st, x, y, w, h) {
    for (var i = 0; i < states.length; i++) {
      var o = states[i];
      if (o === st || !o.w) continue;
      if (x < o.x + o.w + MARGIN && o.x < x + w + MARGIN && y < o.y + o.h + MARGIN && o.y < y + h + MARGIN) return true;
    }
    return false;
  }
  function free(st, x, y, g) {
    return !hitsLogo(x, y, st.w, st.h, g.c) && !overlapsCard(st, x, y, st.w, st.h);
  }
  // Label: di atas garis tengah logo = format asal, di bawahnya = format hasil.
  function setLabel(st, side) {
    var key = st.idx * 2 + side;
    if (key === st.key) return;
    var pr = pairs[st.idx], f = side === 1 ? pr[1] : pr[0];
    st.ext.textContent = f;
    st.name.textContent = f;
    if (st.key !== -1) pop(st.el);
    st.key = key;
  }
  function draw(st, x, y, g) {
    st.x = x; st.y = y;
    st.el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    setLabel(st, y + st.h / 2 >= g.c.y ? 1 : 0);
  }
  // Lebar kartu dikunci ke label yang paling lebar, supaya kartu tidak melebar saat label berganti.
  function fixWidths() {
    states.forEach(function (st) {
      var el = st.el, keep = st.name.textContent, max = 0;
      el.style.width = "";
      pairs[st.idx].forEach(function (f) {
        st.name.textContent = f; st.ext.textContent = f;
        max = Math.max(max, el.offsetWidth);
      });
      el.style.width = max + "px";
      st.name.textContent = keep; st.ext.textContent = keep;
      st.w = el.offsetWidth; st.h = el.offsetHeight;
    });
  }
  // Posisi awal: kiri atas, kanan tengah, kiri bawah.
  function place(g) {
    var n = states.length;
    states.forEach(function (st) {
      var c = g.c, w = st.w, maxY = Math.max(0, g.vh - st.h);
      var x = c.x + st.side * (c.r + GAP + w / 2) - w / 2;
      x = Math.max(0, Math.min(g.vw - w, x));
      st.wait = 0;
      draw(st, x, n > 1 ? maxY * st.k / (n - 1) : 0, g);
    });
  }
  // Setelah layar berubah: posisi yang masih aman dipakai, kalau tidak kartu kembali ke posisi awal.
  function settle() {
    var g = geom();
    fixWidths();
    states.forEach(function (st) {
      st.x = Math.max(0, Math.min(g.vw - st.w, st.x));
      st.y = Math.max(0, Math.min(g.vh - st.h, st.y));
    });
    var ok = true;
    for (var i = 0; i < states.length && ok; i++) {
      var a = states[i];
      if (hitsLogo(a.x, a.y, a.w, a.h, g.c)) ok = false;
      for (var j = i + 1; j < states.length && ok; j++) {
        var b = states[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) ok = false;
      }
    }
    if (ok) states.forEach(function (st) { draw(st, st.x, st.y, g); });
    else place(g);
  }
  function jitter() { return 0.75 + Math.random() * 0.6; }
  // Kartu yang tidak sedang ditarik naik turun. Kalau langkah berikutnya menabrak, kartu berbalik arah.
  function move(st, dt, g) {
    if (st.wait > 0) { st.wait -= dt; return; }
    var maxY = Math.max(0, g.vh - st.h);
    var speed = maxY / ((st.dir > 0 ? DOWN_MS : UP_MS) * st.spd);
    var ny = st.y + st.dir * speed * dt;
    if (ny >= maxY) { ny = maxY; st.dir = -1; st.wait = PAUSE_MS; st.spd = jitter(); }
    else if (ny <= 0) { ny = 0; st.dir = 1; st.wait = PAUSE_MS; st.spd = jitter(); }
    // kecepatan diacak tiap berbalik arah, supaya titik tabrakan dua kartu di satu jalur tidak selalu sama
    if (ny !== st.y && !free(st, st.x, ny, g)) { st.dir = -st.dir; st.wait = 0; st.spd = jitter(); return; }
    draw(st, st.x, ny, g);
  }
  // Kartu yang ditarik mendorong kartu yang tertabrak. Kartu yang terdorong terpental menjauh dari tabrakan
  // dan bisa mendorong kartu berikutnya. Kalau dorongan terhalang logo, dinding, atau kartu yang sedang
  // dipegang user, gerakan dibatalkan dan kartu yang ditarik berhenti. Kartu tidak pernah kembali ke jalur.
  var PUSH_GAP = MARGIN + 0.5;
  function inside(r, g) {
    return r.x >= 0 && r.y >= 0 && r.x + r.w <= g.vw + 0.01 && r.y + r.h <= g.vh + 0.01;
  }
  function near(a, r) {
    return a.x < r.x + r.w + MARGIN && r.x < a.x + a.w + MARGIN && a.y < r.y + r.h + MARGIN && r.y < a.y + a.h + MARGIN;
  }
  // Posisi baru untuk kartu r yang tertabrak kartu a. Sumbu yang dipakai adalah sumbu tabrakan yang paling dangkal.
  function pushTarget(a, r, g) {
    var ox = Math.min(a.x + a.w, r.x + r.w) - Math.max(a.x, r.x) + MARGIN;
    var oy = Math.min(a.y + a.h, r.y + r.h) - Math.max(a.y, r.y) + MARGIN;
    var sx = r.x + r.w / 2 >= a.x + a.w / 2 ? 1 : -1;
    var sy = r.y + r.h / 2 >= a.y + a.h / 2 ? 1 : -1;
    var hx = { x: sx > 0 ? a.x + a.w + PUSH_GAP : a.x - PUSH_GAP - r.w, y: r.y, w: r.w, h: r.h, vs: 0 };
    var vy = { x: r.x, y: sy > 0 ? a.y + a.h + PUSH_GAP : a.y - PUSH_GAP - r.h, w: r.w, h: r.h, vs: sy };
    var opts = ox < oy ? [hx, vy] : [vy, hx];
    for (var i = 0; i < opts.length; i++) {
      if (inside(opts[i], g) && !hitsLogo(opts[i].x, opts[i].y, r.w, r.h, g.c)) return opts[i];
    }
    return null;
  }
  // Menyusun semua gerakan untuk satu langkah tarikan. Kartu yang ditarik ada di urutan pertama,
  // kartu yang terdorong menyusul. Hasilnya null kalau ada dorongan yang buntu.
  function plan(st, x, y, g) {
    var list = [{ st: st, x: x, y: y, w: st.w, h: st.h, vs: 0 }];
    if (!inside(list[0], g) || hitsLogo(x, y, st.w, st.h, g.c)) return null;
    var queue = [list[0]], guard = 0;
    while (queue.length) {
      if (++guard > 60) return null;
      var a = queue.shift();
      for (var i = 0; i < states.length; i++) {
        var o = states[i];
        if (o === a.st || !o.w) continue;
        var e = null;
        for (var j = 0; j < list.length; j++) { if (list[j].st === o) { e = list[j]; break; } }
        var r = e || { x: o.x, y: o.y, w: o.w, h: o.h };
        if (!near(a, r)) continue;
        if (o.drag) return null;
        var p = pushTarget(a, r, g);
        if (!p) return null;
        if (!e) { e = { st: o, x: p.x, y: p.y, w: o.w, h: o.h, vs: p.vs }; list.push(e); }
        else { e.x = p.x; e.y = p.y; e.vs = p.vs; }
        queue.push(e);
      }
    }
    return list;
  }
  function apply(list, g) {
    list.forEach(function (e, idx) {
      if (idx > 0) {
        e.st.wait = 0;
        if (e.vs) e.st.dir = e.vs;
      }
      draw(e.st, e.x, e.y, g);
    });
  }
  // Kartu ikut kursor. Kalau tujuan menabrak kartu lain, kartu itu terdorong. Kalau dorongan buntu,
  // kartu bergeser ke arah yang masih bisa, atau diam di tempat terakhirnya.
  function dragTo(st, px, py, g) {
    var x = Math.max(0, Math.min(g.vw - st.w, px));
    var y = Math.max(0, Math.min(g.vh - st.h, py));
    var cands = [[x, y], [x, st.y], [st.x, y]];
    for (var i = 0; i < cands.length; i++) {
      var list = plan(st, cands[i][0], cands[i][1], g);
      if (list) { apply(list, g); return true; }
    }
    return false;
  }
  function frame(now) {
    var dt = last ? Math.min(64, now - last) : 0;
    last = now;
    var g = geom();
    states.forEach(function (st) {
      if (st.drag || !st.el.getClientRects().length) return;
      move(st, dt, g);
    });
    raf = requestAnimationFrame(frame);
  }
  function init() {
    started = true;
    states.forEach(function (st) {
      st.el.classList.add("is-on");
      st.idx = st.k % pairs.length;
      st.key = -1;
    });
    fixWidths();
    place(geom());
  }
  function run() {
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function sync() {
    var on = inView && !document.hidden;
    if (on) { if (!started) init(); run(); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  // Kartu bisa ditarik ke mana saja di area hero, dan tetap di tempat saat dilepas.
  states.forEach(function (st) {
    var el = st.el;
    el.addEventListener("pointerdown", function (e) {
      if (!started || e.button > 0 || st.drag) return;
      var r = el.getBoundingClientRect();
      st.drag = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, dir: 0 };
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-drag");
    });
    el.addEventListener("pointermove", function (e) {
      if (!st.drag || e.pointerId !== st.drag.id) return;
      var v = visual.getBoundingClientRect(), g = geom();
      var x = e.clientX - v.left - st.drag.ox, y = e.clientY - v.top - st.drag.oy;
      var prev = st.y;
      if (dragTo(st, x, y, g)) {
        if (st.y > prev) st.drag.dir = 1;
        else if (st.y < prev) st.drag.dir = -1;
      }
    });
    function end(e) {
      if (!st.drag || e.pointerId !== st.drag.id) return;
      // setelah dilepas, kartu lanjut jalan ke arah terakhir ia digeser
      if (st.drag.dir) st.dir = st.drag.dir;
      st.wait = 0;
      st.drag = null;
      el.classList.remove("is-drag");
    }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  });

  window.addEventListener("resize", function () {
    if (!started) return;
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(settle);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting; sync();
    }).observe(visual);
  } else {
    inView = true; sync();
  }
  document.addEventListener("visibilitychange", sync);
})();
</script>

<section class="block" id="tool">
  <div class="wrap home-section-wrap">
    <div class="section-heading">
      <div>
        <p class="section-kicker"><span>01</span> WORKSPACE</p>
        <h2>Pilih konversi</h2>
        <p class="section-intro">Temukan tool yang pas, pilih format, lalu lanjutkan dalam beberapa klik.</p>
      </div>
      <div class="tool-count"><strong>${tools.length.toString().padStart(2, "0")}</strong><span>tool tersedia</span></div>
    </div>
    <div class="tool-browser">
      <div class="search">
        <label class="sr-only" for="q">Cari tool</label>
        <input id="q" type="search" placeholder="Cari format atau tool..." autocomplete="off">
        <kbd aria-hidden="true">Ctrl K</kbd>
      </div>
      <span class="search-hint">Pilih kategori untuk mulai menjelajah</span>
    </div>
    <div class="cat-tabs" role="group" aria-label="Kategori tool">
${cats.filter((c) => byCat(c.id).length).map(catTile).join("\n")}
    </div>
${catBlocks}
    <p class="empty" id="empty">Tidak ada tool yang cocok. Coba kata lain, misalnya nama format.</p>
  </div>
</section>

<section class="block" id="cara-kerja">
  <div class="wrap home-section-wrap">
    <div class="section-heading">
      <div>
        <p class="section-kicker"><span>02</span> ALUR SEDERHANA</p>
        <h2>Tiga langkah</h2>
        <p class="section-intro">Dari file awal sampai hasil siap diunduh, tanpa alur yang berbelit.</p>
      </div>
    </div>
    <ol class="steps">
      <li><span class="step-icon" aria-hidden="true">↥</span><span class="step-label">LANGKAH 01</span><h3>Masukkan file</h3><p>Tarik file ke area upload atau pilih dari perangkat. Bisa sampai 10 file sekaligus.</p></li>
      <li><span class="step-icon" aria-hidden="true">⇄</span><span class="step-label">LANGKAH 02</span><h3>Pilih format</h3><p>Pilih hasil yang kamu butuhkan dan sesuaikan opsi yang tersedia.</p></li>
      <li><span class="step-icon" aria-hidden="true">↓</span><span class="step-label">LANGKAH 03</span><h3>Unduh hasil</h3><p>Ambil file hasil satu per satu atau unduh sekaligus sebagai ZIP.</p></li>
    </ol>
  </div>
</section>

<section class="block" id="privasi">
  <div class="wrap home-section-wrap">
    <div class="section-heading">
      <div>
        <p class="section-kicker"><span>03</span> KONTROL FILE</p>
        <h2>File kamu, jelas ke mana</h2>
        <p class="section-intro">Kami jelaskan lokasi pemrosesan dan masa simpan supaya kamu tahu apa yang terjadi.</p>
      </div>
    </div>
    <div class="cols privacy-cards">
      <div><span class="privacy-index">A / LOKAL</span><h3>Di browser</h3><p>Semua tool, termasuk dokumen, spreadsheet, presentasi, gambar, audio, dan video, diproses langsung di perangkatmu. File tidak diunggah ke server.</p><span class="privacy-status"><i></i> Tetap di perangkat</span></div>
      <div><span class="privacy-index">B / UNGGAH</span><h3>Tidak diunggah</h3><p>Tidak ada tool yang mengirim file ke server. Hasil langsung diunduh dari perangkatmu.</p><span class="privacy-status"><i></i> Tanpa unggahan</span></div>
      <div><span class="privacy-index">C / RIWAYAT</span><h3>Hanya jenis tool</h3><p>Jika masuk, riwayat mencatat jenis tool dan waktu, bukan nama atau isi file.</p><span class="privacy-status"><i></i> Tanpa file</span></div>
    </div>
  </div>
</section>

<section class="block" id="batas">
  <div class="wrap home-section-wrap">
    <div class="section-heading">
      <div>
        <p class="section-kicker"><span>04</span> PANDUAN PAKAI</p>
        <h2>Batas penggunaan</h2>
        <p class="section-intro">Batas ini membantu menjaga proses tetap andal dan hasil tetap nyaman diunduh.</p>
      </div>
      <span class="limit-badge"><span></span> Batas saat ini</span>
    </div>
    <div class="table-scroll">
    <table>
      <thead><tr><th>Jenis file</th><th>Ukuran maksimal</th><th>Catatan penggunaan</th></tr></thead>
      <tbody>
        <tr><td data-label="Jenis file">Dokumen</td><td class="mono" data-label="Ukuran maksimal">25 MB</td><td data-label="Catatan penggunaan">Tidak ada OCR. PDF hasil scan belum didukung.</td></tr>
        <tr><td data-label="Jenis file">PDF di browser</td><td class="mono" data-label="Ukuran maksimal">50 MB</td><td data-label="Catatan penggunaan">Gabung dan pisah PDF. Sampai 10 file per proses.</td></tr>
        <tr><td data-label="Jenis file">Gambar</td><td class="mono" data-label="Ukuran maksimal">20 MB</td><td data-label="Catatan penggunaan">Sampai 10 file per proses.</td></tr>
        <tr><td data-label="Jenis file">Audio</td><td class="mono" data-label="Ukuran maksimal">50 MB / 10 menit</td><td data-label="Catatan penggunaan">Mana yang lebih dulu tercapai.</td></tr>
      </tbody>
    </table>
    </div>
    ${SB_UI ? '<p class="muted">Untuk tool yang berjalan di browser, paket Premium tanpa batas ukuran dan durasi.</p>' : ""}
  </div>
</section>

<section class="block" id="faq">
  <div class="wrap home-section-wrap faq-layout">
    <div class="section-heading">
      <div>
        <p class="section-kicker"><span>05</span> PUSAT BANTUAN</p>
        <h2>Pertanyaan umum</h2>
        <p class="section-intro">Jawaban singkat untuk membantu kamu mulai menggunakan Konvertin.</p>
      </div>
      <a class="faq-contact" href="./kontak.html">Butuh bantuan? <span aria-hidden="true">↗</span></a>
    </div>
    <div class="faq-list">
    <details><summary>Apakah file saya diunggah?</summary><p>Tidak. Semua tool diproses di browser kamu, jadi file tidak diunggah ke server. Yang dikirim ke server hanya data akun, riwayat jenis tool, dan pembayaran.</p></details>
    <details><summary>Kenapa hasil PDF ke Word layoutnya berubah?</summary><p>PDF menyimpan posisi tiap huruf, bukan struktur paragraf. Mengubahnya ke Word berarti menebak struktur itu, dan tebakan tidak selalu tepat. Tabel rumit dan kolom ganda paling sering bergeser.</p></details>
    <details><summary>Bisa untuk PDF hasil scan?</summary><p>Belum. PDF hasil scan berisi gambar, jadi butuh OCR untuk jadi teks. OCR belum ada di versi ini.</p></details>
    <details><summary>Kenapa konversi audio mengunduh file besar dulu?</summary><p>Mesin konversi audio (sekitar 30 MB) dimuat sekali supaya audio bisa diproses di browser. Setelah itu disimpan oleh browser.</p></details>
    <details><summary>Kenapa kompres PNG hematnya kecil?</summary><p>PNG menyimpan gambar tanpa kehilangan data. Untuk hemat lebih besar, ubah ke WEBP atau JPG, atau kecilkan resolusinya.</p></details>
    <details><summary>Apakah ada batas jumlah konversi?</summary><p>Paket gratis dibatasi 20 konversi per hari. Untuk paket berbayar, lihat halaman harga.</p></details>
    </div>
  </div>
</section>`,
});
write("index.html", index);

// ---------- halaman tool ----------
const FORMAT_LABEL = { jpg: "JPG", png: "PNG", webp: "WEBP", mp3: "MP3", wav: "WAV", m4a: "M4A", ogg: "OGG", flac: "FLAC", mp4: "MP4", webm: "WEBM", avi: "AVI", mkv: "MKV" };
const catLabel = Object.fromEntries(cats.map((c) => [c.id, c.label]));

function optionsHtml(t) {
  const f = [];
  if (t.formats && t.formats.length > 1) {
    f.push(`<div class="field"><label for="o-format">Format tujuan</label><select id="o-format" name="format">${t.formats
      .map((x) => `<option value="${x}"${x === t.defaultFormat ? " selected" : ""}>${FORMAT_LABEL[x]}</option>`).join("")}</select></div>`);
  } else if (t.formats) {
    f.push(`<div class="field"><label>Format tujuan</label><div class="mono">${FORMAT_LABEL[t.formats[0]]}</div><input type="hidden" id="o-format" name="format" value="${t.formats[0]}"></div>`);
  } else if (t.outExt) {
    f.push(`<div class="field"><label>Hasil</label><div class="mono">${t.outExt.toUpperCase()}</div></div>`);
  }
  if (t.quality) {
    f.push(`<div class="field" id="f-quality"><label for="o-quality">Kualitas <output id="o-quality-v">80</output></label><input id="o-quality" type="range" min="10" max="100" value="80" step="1"><div class="hint">Makin rendah, makin kecil file.</div></div>`);
  }
  if (t.target) {
    f.push(`<div class="field"><label for="o-target">Target ukuran (KB, opsional)</label><input id="o-target" type="number" min="10" step="10" inputmode="numeric" placeholder="contoh: 200"><div class="hint">Kalau diisi, slider kualitas diabaikan. Tidak berlaku untuk PNG yang tidak diperkecil resolusinya.</div></div>`);
  }
  if (t.resize) {
    f.push(`<div class="field"><label for="o-w">Lebar (px)</label><input id="o-w" type="number" min="1" max="10000" inputmode="numeric"></div>
<div class="field"><label for="o-h">Tinggi (px)</label><input id="o-h" type="number" min="1" max="10000" inputmode="numeric"><div class="hint">Rasio terkunci. Isi salah satu.</div></div>`);
  }
  if (t.bitrate) {
    f.push(`<div class="field" id="f-bitrate"><fieldset><legend>Bitrate</legend><div class="seg">
<label><input type="radio" name="bitrate" value="128"><span>128</span></label>
<label><input type="radio" name="bitrate" value="192" checked><span>192</span></label>
<label><input type="radio" name="bitrate" value="320"><span>320</span></label></div><div class="hint">kbps. Tidak berlaku untuk WAV dan FLAC.</div></fieldset></div>`);
  }
  if (t.trim) {
    f.push(`<div class="field"><label for="o-ts">Potong dari detik (opsional)</label><input id="o-ts" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></div>
<div class="field"><label for="o-te">Sampai detik (opsional)</label><input id="o-te" type="number" min="1" step="1" inputmode="numeric" placeholder="akhir"></div>`);
  }
  if (t.split) {
    f.push(`<div class="field"><fieldset><legend>Cara pisah</legend><div class="seg">
<label><input type="radio" name="splitmode" value="range" checked><span>Ambil halaman</span></label>
<label><input type="radio" name="splitmode" value="all"><span>Semua halaman</span></label></div></fieldset></div>
<div class="field" id="f-pages"><label for="o-pages">Halaman yang diambil</label><input id="o-pages" type="text" inputmode="text" autocomplete="off" placeholder="contoh: 1-3, 5"><div class="hint">Angka dan rentang, dipisah koma.</div></div>`);
  }
  if (t.upscale) {
    f.push(`<div class="field"><fieldset><legend>Skala</legend><div class="seg">
<label><input type="radio" name="upscale" value="2" checked><span>2x</span></label>
<label><input type="radio" name="upscale" value="4"><span>4x</span></label></div><div class="hint">4x lebih lambat dan butuh memori lebih besar.</div></fieldset></div>`);
  }
  if (t.pageSize) {
    f.push(`<div class="field"><label for="o-page">Ukuran halaman</label><select id="o-page" name="page"><option value="a4" selected>A4, dengan margin</option><option value="asli">Ukuran asli gambar</option></select></div>`);
  }
  if (t.level) {
    f.push(`<div class="field"><fieldset><legend>Level kompres</legend><div class="seg">
<label><input type="radio" name="level" value="light"><span>Ringan</span></label>
<label><input type="radio" name="level" value="medium" checked><span>Sedang</span></label>
<label><input type="radio" name="level" value="max"><span>Maksimal</span></label></div><div class="hint">Maksimal paling kecil, kualitas gambar turun.</div></fieldset></div>`);
  }
  return f.join("\n");
}

function guideHtml(t) {
  const g = guides[t.slug];
  if (!g) return "";
  return `  <section class="guide">
    <h2>Cara memakai</h2>
    <p>${esc(g.use)}</p>
    <ol>${g.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
    <h2>Pertanyaan umum</h2>
${g.faq.map((f) => `    <details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}
  </section>`;
}

function toolPage(t) {
  const rootHref = "../";
  const soon = isSoon(t);
  const related = tools.filter((x) => x.slug !== t.slug && x.cat === t.cat && !isSoon(x)).slice(0, 5)
    .concat(tools.filter((x) => x.slug !== t.slug && x.cat !== t.cat && x.op === t.op && !isSoon(x)).slice(0, 2));
  const where = t.side === "browser"
    ? "Diproses di browser kamu. File tidak diunggah ke server."
    : "Diproses di server dalam wadah terisolasi. File dihapus otomatis paling lama 1 jam setelah selesai.";
  const maxFiles = t.side === "server" ? 10 : 10;
  const limit = t.side === "server" || t.maxMB ? `${t.maxMB} MB per file` : t.cat === "audio" ? "50 MB atau 10 menit per file" : "20 MB per file";
  const dataAttrs = [
    `data-op="${t.op}"`, `data-slug="${t.slug}"`, `data-accept="${esc(t.accept)}"`,
    t.job ? `data-job="${t.job}"` : "", t.outExt ? `data-out="${t.outExt}"` : "",
    t.maxMB ? `data-max-mb="${t.maxMB}"` : "", t.min ? `data-min="${t.min}"` : "", t.compare ? `data-compare="1"` : "",
    soon ? `data-soon="1"` : "",
  ].filter(Boolean).join(" ");

  const notes = (t.notes || []).map((n) => `<li>${esc(n)}</li>`).join("");
  const body = `
<div class="wrap">
  <p class="crumb"><a href="${rootHref}index.html">Konvertin</a> / <a href="${rootHref}index.html#tool">${catLabel[t.cat]}</a> / ${esc(t.name)}</p>
  <div class="tool-head">
    <h1>${esc(t.h1)}</h1>
    <p>${esc(t.desc)}</p>
  </div>
${[t.warning ? `  <div class="notice"><b>Perlu diketahui</b>${esc(t.warning)}</div>` : "", soon ? `  <div class="notice"><b>Segera</b>Tool ini butuh server dan belum aktif. Tool gambar, audio, dan PDF dasar di beranda sudah bisa dipakai.${SITE_URL ? ` <a href="${rootHref}index.html#tool">Lihat tool yang sudah aktif</a>.` : ""}</div>` : ""].filter(Boolean).join("\n")}
  <div class="notice err" id="alert" role="alert" hidden><b>Ada masalah</b><span id="alert-text"></span></div>

  <div class="tool-grid" id="tool" ${dataAttrs}>
    <div>
      <label class="dropzone" id="drop">
        <input type="file" id="file" accept="${esc(t.accept)}" multiple>
        <strong>Tarik file ke sini</strong>
        <span>atau klik untuk memilih, atau tempel dengan Ctrl+V. Sampai ${maxFiles} file.</span>
        <span class="formats">${esc(t.inputs)} &middot; ${limit}</span>
      </label>
      <ul class="files" id="files" aria-live="polite"></ul>
${ADS_LIVE && ADSENSE_SLOT ? `      <div class="ad-slot" data-slot="bawah-upload"><ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE_ID}" data-ad-slot="${ADSENSE_SLOT}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>` : ""}
    </div>
    <form class="panel options" id="opts" onsubmit="return false">
      <h2>Opsi</h2>
${optionsHtml(t)}
      <div class="actions">
        <button class="btn" type="button" id="go" disabled>Konversi</button>
        <button class="btn ghost" type="button" id="cancel" hidden>Batalkan</button>
        <button class="btn ghost" type="button" id="zip" hidden>Unduh semua (ZIP)</button>
      </div>
      <p class="sum" id="sum" hidden></p>
    </form>
  </div>

  <div class="tool-notes">
    <div>
      <h2>Yang perlu kamu tahu</h2>
      <ul><li>${where}</li><li>Format masuk: ${esc(t.inputs)}.</li>${notes}</ul>
    </div>
    <div>
      <h2>Tool lain</h2>
      <ul class="related">${related.map((r) => `<li><a href="${rootHref}${r.slug}/index.html">${esc(r.name)}</a></li>`).join("")}</ul>
    </div>
  </div>
${guideHtml(t)}
</div>
<div style="height:72px"></div>`;
  return layout({ title: `${t.title} | Konvertin`, desc: t.desc, path: `/${t.slug}/`, body, noindex: soon });
}

for (const t of tools) write(`${t.slug}/index.html`, toolPage(t));

// ---------- halaman statis ----------
write("404.html", layout({
  title: "Halaman tidak ditemukan | Konvertin", desc: "Halaman tidak ditemukan.", path: "/404.html",
  body: `<div class="wrap nf"><h1>Halaman tidak ada</h1><p class="muted">Alamat yang kamu buka tidak ditemukan. Mungkin salah ketik, atau tool itu belum dibuat.</p><a class="btn" href="./index.html#tool">Lihat semua tool</a></div>`,
}));

const accountPages = [
  ["akun.html", "Akun | Konvertin", `
<div class="wrap account-wrap">
  <p class="eyebrow">Ruang kerja Konvertin</p><h1>Akun Konvertin</h1>
  <p id="account-message" class="notice" role="status" hidden></p>
  <section id="account-signed-in" class="account-card" hidden>
    <h2 id="welcome-name"></h2><p>Kelola konversi, paket, dan preferensi akun dari dashboard.</p>
    <p><a id="signed-in-dashboard" class="btn" href="./profil.html">Buka dashboard</a>
    <a class="btn ghost" href="./riwayat.html">Riwayat konversi</a>
    <button class="btn ghost" id="logout-button" data-account-logout type="button">Keluar</button></p>
  </section>
  <div id="account-forms" class="account-columns">
    <form id="login-form" class="account-card">
      <p class="eyebrow">Selamat datang kembali</p><h2>Masuk</h2>
      <label>Email<input type="email" name="email" autocomplete="username" required maxlength="254"></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required maxlength="256"></label>
      <button class="btn" type="submit">Masuk ke akun</button>
      <div class="login-divider"><span>atau</span></div>
      <a class="btn google-login" href="/api/auth/google">Masuk atau daftar dengan Google</a>
      <p class="hint">Akun Google terverifikasi otomatis mendapat dashboard pengguna. Email admin yang dikonfigurasi mendapat akses admin; hanya akun Google pemilik yang diizinkan mendapat akses superadmin.</p>
    </form>
    <form id="register-form" class="account-card">
      <p class="eyebrow">Mulai gratis</p><h2>Buat akun</h2>
      <label>Nama lengkap<span class="input-wrap">${icon("user")}<input type="text" name="display_name" autocomplete="name" required maxlength="80"></span></label>
      <label>Email<input type="email" name="email" autocomplete="email" required maxlength="254"></label>
      <label>Nomor telepon/WhatsApp (opsional)<input type="tel" name="phone" autocomplete="tel" maxlength="30"></label>
      <label>Password<input type="password" name="password" autocomplete="new-password" required minlength="10" maxlength="256"><span class="hint">Minimal 10 karakter.</span></label>
      <button class="btn" type="submit">Buat akun gratis</button>
    </form>
  </div>
  <form id="verification-resend-form" class="account-card">
    <h2>Belum menerima email verifikasi?</h2>
    <label>Email akun<input type="email" name="email" autocomplete="email" required maxlength="254"></label>
    <button class="btn ghost" type="submit">Kirim ulang tautan verifikasi</button>
  </form>
  <p class="muted">Daftar dengan email pribadi. Riwayat menyimpan metadata aktivitas, bukan isi file; file server tetap sementara.</p>
</div>`],
  ["profil.html", "Profil saya | Konvertin", `
<div class="wrap account-wrap dashboard-page user-dashboard profile-page">
  <p class="eyebrow">Halaman profil</p>
  <h1>Profil saya</h1>
  <p id="account-message" class="notice" role="status" hidden></p>
  <div id="user-announcements"></div>
  <div id="user-notifications" aria-live="polite"></div>
  <section id="ringkasan" class="account-hero account-card profile-hero">
    <div class="profile-id">
      <span id="profile-avatar" class="profile-avatar" aria-hidden="true">N</span>
      <div>
        <h2 id="dashboard-welcome">Memuat akun...</h2>
        <p id="dashboard-email" class="muted"></p>
        <span class="profile-badge">Pengguna</span>
        <span id="dashboard-email-status" class="status-pill pending">Status verifikasi email</span>
      </div>
    </div>
    <div class="hero-actions"><a class="btn" href="#settings">Menu pengaturan</a><button class="btn ghost" data-account-logout type="button">Keluar</button></div>
  </section>
  <div class="profile-columns">
    <form id="profile-form" class="account-card profile-identity">
      <h2>Data identitas</h2>
      <p class="muted">Edit langsung di sini, tanpa perlu ke pengaturan.</p>
      <label>Nama lengkap (resmi)<input type="text" name="full_name" autocomplete="name" maxlength="80"></label>
      <label>Email<input type="email" name="email" disabled></label>
      <label>Nama tampilan<input type="text" name="display_name" required maxlength="80"></label>
      <label>Nomor telepon<input type="tel" name="phone" autocomplete="tel" maxlength="30" placeholder="Opsional"></label>
      <p id="profile-registered" class="hint"></p>
      <div class="profile-actions"><button class="btn" type="submit">Simpan</button><a class="btn ghost" href="#settings">Edit lengkap di pengaturan</a></div>
    </form>
    <section id="langganan" class="account-card profile-plan">
      <h2>Langganan</h2>
      <p class="plan-name"><strong id="account-plan-name">—</strong></p>
      <p id="account-plan-status" class="muted"></p>
      <p class="muted">Kuota hari ini: <strong id="account-quota-remaining">—</strong> <span id="account-quota-detail"></span></p>
      <div class="quota-bar" role="progressbar" aria-label="Pemakaian kuota hari ini" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="quota-fill"></i></div>
      <p class="muted">Maksimum file: <strong id="account-file-limit">—</strong></p>
      <div class="profile-actions"><a class="btn" href="#billing">Kelola paket</a><a class="btn ghost" href="#billing">Info paket</a></div>
    </section>
  </div>
  <div class="stats-grid user-stats profile-stats">
    <article class="stat-card"><span>Total konversi</span><strong id="profile-total">—</strong><small>Semua tool, sejak bergabung</small></article>
    <article class="stat-card stat-ok"><span>Berhasil</span><strong id="profile-success">—</strong><small>File selesai dikonversi</small></article>
    <article class="stat-card stat-bad"><span>Gagal</span><strong id="profile-failed">—</strong><small>Umumnya file terproteksi/rusak</small></article>
  </div>
  <nav class="dashboard-links" aria-label="Pintasan profil">
    <a href="#ringkasan">Dashboard <span>›</span></a><a href="#recent-activity">Riwayat konversi <span>›</span></a><a href="#settings">Pengaturan <span>›</span></a>
  </nav>
  <section id="recent-activity" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Aktivitas terbaru</p><h2>Riwayat konversi</h2></div><a class="btn ghost" href="./riwayat.html">Lihat semua</a></div>
    <div id="recent-history" class="account-card"><p class="muted">Memuat aktivitas...</p></div>
  </section>
  <section id="billing" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Paket dan pembayaran</p><h2>Kelola langganan</h2></div><p class="muted" id="billing-status"></p></div>
    <div id="plans-list" class="plan-grid"><p class="muted">Memuat paket...</p></div>
    <h3>Riwayat pembayaran</h3><div id="payment-list" class="table-scroll"><p class="muted">Memuat pembayaran...</p></div>
    <p class="hint">Pembayaran baru diproses melalui Midtrans. Langganan hanya aktif atau diperpanjang setelah notifikasi pembayaran tervalidasi. Jika masa aktif berakhir, akun otomatis kembali ke paket Free; pilihan notifikasi tetap mengikuti pengaturan akun.</p>
  </section>
  <section id="settings" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Pengaturan</p><h2>Keamanan dan notifikasi</h2></div></div>
    <div class="account-columns">
      <form id="password-form" class="account-card"><h3>Keamanan akun</h3>
        <label>Password saat ini<input type="password" name="current_password" autocomplete="current-password" required maxlength="256"></label>
        <label>Password baru<input type="password" name="new_password" autocomplete="new-password" required minlength="10" maxlength="256"><span class="hint">Gunakan minimal 10 karakter.</span></label>
        <button class="btn" type="submit">Perbarui password</button>
      </form>
      <form id="preferences-form" class="account-card"><h3>Notifikasi</h3>
        <label class="check-label"><input type="checkbox" name="email_notifications"> Notifikasi penting melalui email</label>
        <label class="check-label"><input type="checkbox" name="product_updates"> Informasi produk dan pemeliharaan</label>
        <p class="hint">Preferensi disimpan pada akun. Pengiriman email memerlukan layanan email yang dikonfigurasi.</p>
        <button class="btn" type="submit">Simpan preferensi</button>
      </form>
    </div>
  </section>
  <section id="help" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Kami siap membantu</p><h2>Bantuan dan feedback</h2></div></div>
    <div class="account-columns">
      <form id="support-form" class="account-card"><h3>Kirim laporan</h3>
        <label>Jenis laporan<select name="category"><option value="help">Minta bantuan</option><option value="bug">Laporkan masalah</option><option value="feedback">Berikan feedback</option><option value="billing">Masalah pembayaran</option></select></label>
        <label>Judul<input type="text" name="subject" required maxlength="120"></label>
        <label>Detail<textarea name="message" rows="5" required maxlength="5000"></textarea></label>
        <button class="btn" type="submit">Kirim ke tim Konvertin</button>
      </form>
      <div class="account-card"><h3>Laporan saya</h3><div id="support-list"><p class="muted">Memuat laporan...</p></div></div>
    </div>
  </section>
</div>`],
  ["riwayat.html", "Riwayat konversi | Konvertin", `
<div class="wrap account-wrap dashboard-page">
  <p class="eyebrow">Aktivitas akun</p><h1>Riwayat konversi</h1>
  <p id="account-message" class="notice" role="status" hidden></p>
  <div class="section-heading"><p class="muted">Status terbaru, hasil yang masih tersedia, dan riwayat aktivitasmu.</p><button class="btn ghost" id="clear-history" type="button">Hapus semua riwayat</button></div>
  <div id="history-list" class="account-card"><p>Memuat riwayat...</p></div>
  <p class="muted">File hasil server tersedia paling lama satu jam. Riwayat browser tidak menyimpan file; file hasil browser diunduh langsung ke perangkat.</p>
</div>`],
  ["admin.html", "Pusat Admin | Konvertin", `
<div class="wrap account-wrap dashboard-page admin-page">
  <div class="section-heading"><div><p class="eyebrow">Konvertin · Control center</p><h1>Pusat Admin</h1><p id="dashboard-email" class="muted"></p><p id="admin-role-summary" class="role-summary"></p></div><button class="btn ghost" id="admin-logout" data-account-logout type="button">Keluar</button></div>
  <p id="account-message" class="notice" role="status" hidden></p>
  <nav class="dashboard-links admin-nav" aria-label="Navigasi admin">
    <a href="#admin-overview">Ringkasan <span>›</span></a><a href="#admin-users">Akun user <span>›</span></a><a href="#admin-tools">Konverter &amp; batas <span>›</span></a>
    <a href="#admin-plans">Paket <span>›</span></a><a href="#admin-payments">Pembayaran <span>›</span></a><a href="#admin-jobs">Antrean <span>›</span></a>
    <a href="#admin-support">Bantuan <span>›</span></a><a href="#admin-announcements">Pengumuman <span>›</span></a><a href="#admin-audit">Log admin <span>›</span></a>
  </nav>
  <section id="admin-overview" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Ikhtisar layanan</p><h2>Ringkasan operasional</h2></div>
      <label>Periode<select id="usage-days"><option value="7">7 hari</option><option value="30" selected>30 hari</option><option value="90">90 hari</option></select></label>
    </div>
    <div class="stats-grid admin-stats">
      <article class="stat-card"><span>Total user</span><strong id="admin-users-total">—</strong><small id="admin-users-new"></small></article>
      <article class="stat-card"><span>Konversi</span><strong id="admin-conversions-total">—</strong><small id="admin-conversions-failed"></small></article>
      <article id="admin-premium-stat" class="stat-card"><span>Pelanggan Premium</span><strong id="admin-premium-total">—</strong><small>Langganan aktif</small></article>
      <article id="admin-revenue-stat" class="stat-card"><span>Pendapatan 30 hari</span><strong id="admin-revenue-total">—</strong><small>Dari pembayaran berstatus paid</small></article>
      <article class="stat-card"><span>Keberhasilan proses</span><strong id="admin-success-rate">—</strong><small>Sesuai rentang waktu pilihan</small></article>
      <article class="stat-card"><span>Tiket terbuka</span><strong id="admin-open-tickets">—</strong><small>Perlu ditindaklanjuti</small></article>
    </div>
    <div class="account-columns">
      <div class="account-card"><h3>Tren penggunaan harian</h3><p id="usage-total" class="usage-total"></p><canvas id="usage-chart" width="900" height="300" aria-label="Grafik konversi per hari"></canvas><h3>Komposisi penggunaan</h3><div class="usage-mix"><canvas id="usage-mix-chart" width="320" height="260" aria-label="Diagram komposisi tool"></canvas><ul id="usage-mix-legend" class="usage-mix-legend"></ul></div><h3>Tool paling sering dipakai</h3><div id="usage-types"></div><p class="hint">Analitik dihitung dari aktivitas yang tercatat di Konvertin pada periode pilihan; bukan data pihak ketiga.</p></div>
      <div class="account-card"><h3>Kondisi sistem</h3><div id="system-status" class="system-metrics">Memuat metrik...</div></div>
    </div>
  </section>
  <section id="admin-users" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Akses dan pelanggan</p><h2>Kelola akun user</h2></div><input id="users-search" type="search" placeholder="Cari nama atau email" aria-label="Cari akun user"></div>
    <p class="hint">Admin dapat melihat data profil yang diberikan pengguna, riwayat metadata konversi, pembayaran, preferensi, dan tiket bantuan. Data sensitif yang tidak diperlukan tidak dikumpulkan.</p><div id="users-list" class="table-scroll"><p>Memuat user...</p></div>
    <dialog id="user-detail-dialog" class="account-dialog">
      <div class="section-heading"><div><p class="eyebrow">Data akun terpadu</p><h2 id="user-detail-title">Detail pengguna</h2></div><button id="user-detail-close" class="btn ghost" type="button">Tutup</button></div>
      <div id="user-detail-content"><p class="muted">Pilih akun untuk memuat data.</p></div>
      <form id="user-notification-form" class="account-card">
        <h3>Kirim notifikasi atau peringatan</h3><input type="hidden" name="user_id">
        <label>Jenis<select name="kind"><option value="info">Informasi</option><option value="warning">Peringatan</option><option value="critical">Peringatan keras</option></select></label>
        <label>Judul<input name="title" required maxlength="120"></label>
        <label>Pesan<textarea name="message" rows="4" required maxlength="3000"></textarea></label>
        <p id="user-notification-delivery" class="hint">Notifikasi tersimpan di dashboard user. Email terkirim jika sudah diverifikasi dan notifikasi email aktif.</p>
        <button class="btn" type="submit">Kirim notifikasi</button>
      </form>
    </dialog>
  </section>
  <section id="admin-tools" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Konfigurasi layanan</p><h2>Konverter, format, dan batas</h2></div></div>
    <form id="limits-form" class="account-card limits-grid">
      <label>Kuota Free per hari<input name="free_daily_quota" type="number" min="1" max="100000" required></label>
      <label>Maksimum file Free (MB)<input name="free_max_file_mb" type="number" min="1" required></label>
      <label>Maksimum file Premium (MB)<input name="premium_max_file_mb" type="number" min="1" required></label>
      <p class="hint">Batas ukuran maksimum ini tidak dapat melewati limit server yang ditetapkan saat deployment. Batas halaman PDF adalah konfigurasi server.</p><button class="btn" type="submit">Simpan batas</button>
    </form>
    <h3>Format dan ketersediaan tool</h3><p class="hint">Daftar menunjukkan format yang benar-benar didukung aplikasi. Admin dapat mengaktifkan/nonaktifkan tool; format baru perlu ditambahkan melalui implementasi konverter.</p>
    <div id="features-list" class="table-scroll"><p>Memuat konverter...</p></div>
  </section>
  <section id="admin-plans" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Monetisasi</p><h2>Paket Free &amp; Premium</h2></div></div>
    <div id="admin-plans-list" class="table-scroll"><p>Memuat paket...</p></div>
  </section>
  <section id="admin-payments" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Midtrans · transaksi baru</p><h2>Pembayaran dan langganan</h2></div></div>
    <p id="gateway-status" class="notice"></p><div id="admin-payments-list" class="table-scroll"><p>Memuat transaksi...</p></div>
  </section>
  <section id="admin-jobs" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Kesehatan pemrosesan</p><h2>Antrean dan kegagalan</h2></div></div>
    <div id="jobs-list" class="table-scroll"><p>Memuat antrean...</p></div>
  </section>
  <section id="admin-support" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Layanan pelanggan</p><h2>Laporan dan permintaan bantuan</h2></div></div>
    <div id="admin-support-list" class="support-admin-list"><p>Memuat laporan...</p></div>
  </section>
  <section id="admin-announcements" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Komunikasi layanan</p><h2>Pengumuman &amp; pemeliharaan</h2></div></div>
    <form id="announcement-form" class="account-card">
      <input type="hidden" name="announcement_id">
      <label>Judul<input name="title" required maxlength="120"></label><label>Pesan<textarea name="message" rows="3" required maxlength="3000"></textarea></label>
      <div class="limits-grid"><label>Jenis<select name="kind"><option value="info">Informasi</option><option value="maintenance">Pemeliharaan</option><option value="warning">Peringatan</option></select></label>
        <label>Mulai ditampilkan (opsional)<input type="datetime-local" name="starts_at"></label>
        <label>Berakhir (opsional)<input type="datetime-local" name="ends_at"></label>
        <label class="check-label"><input type="checkbox" name="published" checked> Tampilkan saat jadwal aktif</label></div>
      <button class="btn" id="announcement-submit" type="submit">Terbitkan pengumuman</button>
      <button class="btn ghost" id="announcement-reset" type="button" hidden>Batal mengedit</button>
    </form><div id="announcements-list" class="support-admin-list"><p>Memuat pengumuman...</p></div>
  </section>
  <section id="admin-audit" class="dashboard-section"><div class="section-heading"><div><p class="eyebrow">Keamanan</p><h2>Log aktivitas admin</h2></div></div>
    <div id="audit-list" class="table-scroll"><p>Memuat log...</p></div>
  </section>
</div>`],
];
const sbPages = [
  ["akun.html", "Akun | Konvertin", `
<div class="auth-stage">
  <div class="wrap account-wrap auth-wrap">
    <div class="auth-head">
      <img class="auth-mark" src="./logo-mark.svg" alt="" width="52" height="52">
      <h1 id="auth-title">Selamat datang kembali</h1>
      <p id="auth-subtitle" class="muted">Masuk ke akun Konvertin untuk menyimpan riwayat konversi.</p>
    </div>
    <p id="account-message" class="notice" role="status" hidden></p>
    <section id="account-signed-in" class="account-card auth-card" hidden>
      <h2 id="welcome-name"></h2>
      <p>Riwayat konversi browser tersimpan di akunmu. File tidak disimpan.</p>
      <p><a class="btn" href="./riwayat.html">Buka riwayat konversi</a>
      <button class="btn ghost" id="logout-button" data-account-logout type="button">Keluar</button></p>
    </section>
    <div id="account-forms">
      <section id="login-view" class="account-card auth-card">
        ${googleBlock}
        <form id="login-form">
          <label>Email<span class="input-wrap">${icon("mail")}<input type="email" name="email" autocomplete="username" placeholder="you@example.com" required maxlength="254"></span></label>
          <label>Kata sandi<span class="input-wrap">${icon("lock")}<input type="password" name="password" autocomplete="current-password" required maxlength="256"></span></label>
          <button class="btn" type="submit">${icon("login")}Masuk</button>
        </form>
        <p class="auth-switch">Belum punya akun? <a href="#daftar" data-switch="register">Daftar</a></p>
      </section>
      <section id="register-view" class="account-card auth-card" hidden>
        ${googleBlock}
        <form id="register-form">
          <label>Nama lengkap<span class="input-wrap">${icon("user")}<input type="text" name="display_name" autocomplete="name" required maxlength="80"></span></label>
          <label>Email<span class="input-wrap">${icon("mail")}<input type="email" name="email" autocomplete="email" placeholder="you@example.com" required maxlength="254"></span></label>
          <label>Kata sandi<span class="input-wrap">${icon("lock")}<input type="password" name="password" autocomplete="new-password" required minlength="8" maxlength="256"></span><span class="hint">Minimal 8 karakter.</span></label>
          <button class="btn" type="submit">${icon("userPlus")}Daftar</button>
        </form>
        <p class="auth-switch">Sudah punya akun? <a href="#masuk" data-switch="login">Masuk</a></p>
      </section>
    </div>
    <p class="muted auth-foot">Riwayat menyimpan jenis tool dan waktu, bukan nama atau isi file.</p>
  </div>
</div>`],
  ["profil.html", "Profil saya | Konvertin", `
<div class="wrap account-wrap dashboard-page profile-page">
  <div class="profile-page-heading">
    <div><p class="eyebrow">Akun Konvertin</p><h1>Profil saya</h1><p class="muted">Kelola identitas akun dan lihat ringkasan aktivitas konversimu.</p></div>
    <a class="btn ghost" href="./index.html#tool">Mulai konversi <span aria-hidden="true">→</span></a>
  </div>
  <p id="account-message" class="notice" role="status" hidden></p>
  <section id="ringkasan" class="account-hero account-card profile-hero">
    <div class="profile-id">
      <span id="profile-avatar" class="profile-avatar" aria-hidden="true">N</span>
      <div>
        <h2 id="dashboard-welcome">Memuat akun...</h2>
        <p id="dashboard-email" class="muted"></p>
        <span id="plan-badge" class="profile-badge is-free">Memuat paket...</span>
        <p id="plan-detail" class="muted"></p>
      </div>
    </div>
    <div class="hero-actions"><a class="btn" href="./riwayat.html">${icon("history")}Lihat riwayat <span aria-hidden="true">→</span></a><button class="btn ghost" data-account-logout type="button">${icon("logout")}Keluar</button></div>
  </section>
  <div class="profile-columns">
    <form id="profile-form" class="account-card profile-identity">
      <div class="profile-card-heading"><span class="profile-section-icon" aria-hidden="true">${icon("user")}</span><div><h2>Data profil</h2><p class="muted">Nama dan kontak yang kamu berikan.</p></div></div>
      <label>Nama lengkap (resmi)<input type="text" name="full_name" autocomplete="name" maxlength="80"></label>
      <label>Email<input type="email" name="email" disabled></label>
      <label>Nama tampilan<input type="text" name="display_name" required maxlength="80"></label>
      <label>Nomor telepon<input type="tel" name="phone" autocomplete="tel" maxlength="30" placeholder="Opsional"></label>
      <p id="profile-registered" class="hint"></p>
      <div class="profile-actions"><button class="btn" type="submit">${icon("check")}Simpan perubahan</button></div>
    </form>
    <section class="account-card profile-privacy">
      <div class="profile-card-heading"><span class="profile-section-icon" aria-hidden="true">${icon("shield")}</span><div><h2>Privasi file</h2><p class="muted">File konversimu tetap milikmu.</p></div></div>
      <div class="privacy-highlight"><span aria-hidden="true">✓</span><strong>Riwayat hanya mencatat metadata</strong></div>
      <p>Riwayat akun menyimpan jenis tool dan waktu, bukan file. Semua tool memproses file di perangkat.</p>
      <a class="text-link" href="./privasi.html">Baca kebijakan privasi <span aria-hidden="true">→</span></a>
    </section>
  </div>
  <div class="profile-columns profile-security">
    <form id="password-form" class="account-card profile-identity">
      <div class="profile-card-heading"><span class="profile-section-icon" aria-hidden="true">${icon("lock")}</span><div><h2>Ganti password</h2><p class="muted">Minimal 8 karakter.</p></div></div>
      <label>Password baru<input type="password" name="new_password" autocomplete="new-password" minlength="8" maxlength="72" required></label>
      <label>Ulangi password baru<input type="password" name="confirm_password" autocomplete="new-password" minlength="8" maxlength="72" required></label>
      <div class="profile-actions"><button class="btn" type="submit">${icon("key")}Ganti password</button></div>
    </form>
    <section class="account-card profile-privacy">
      <div class="profile-card-heading"><span class="profile-section-icon" aria-hidden="true">${icon("devices")}</span><div><h2>Sesi login</h2><p class="muted">Keluar dari semua perangkat sekaligus.</p></div></div>
      <p>Kalau kamu masuk di perangkat yang bukan milikmu, tombol ini mengakhiri sesi di semua perangkat. Kamu perlu masuk lagi di tiap perangkat.</p>
      <div class="profile-actions"><button class="btn ghost" id="logout-all" type="button">${icon("logout")}Keluar dari semua perangkat</button></div>
    </section>
  </div>
  <section id="billing" class="dashboard-section">
    <div class="section-heading"><div><p class="eyebrow">Paket dan pembayaran</p><h2>Kelola langganan</h2></div><p class="muted" id="billing-status"></p></div>
    <div id="plans-list" class="plan-grid"><p class="muted">Memuat paket...</p></div>
    <h3>Riwayat pembayaran</h3><div id="payment-list" class="table-scroll"><p class="muted">Memuat pembayaran...</p></div>
    <p class="hint">Pembayaran diproses oleh Midtrans, dan data kartu tidak masuk ke Konvertin. Paket aktif setelah Midtrans mengirim notifikasi pembayaran lunas.</p>
  </section>
</div>`],
  ["riwayat.html", "Riwayat konversi | Konvertin", `
<div class="wrap account-wrap">
  <div class="history-page-heading">
    <div><p class="eyebrow">Akun Konvertin</p><h1>Riwayat konversi</h1><p class="muted">Temukan lagi tool yang pernah kamu gunakan.</p></div>
  </div>
  <p id="account-message" class="notice" role="status" hidden></p>
  <div class="stats-grid user-stats history-stats">
    <article class="stat-card"><span>${icon("history")}Aktivitas tersimpan</span><strong id="stat-total">—</strong><small>maksimal 200 terbaru</small></article>
    <article class="stat-card"><span>${icon("calendar")}7 hari terakhir</span><strong id="stat-week">—</strong><small>aktivitas minggu ini</small></article>
    <article class="stat-card"><span>${icon("star")}Tool favorit</span><strong id="stat-top">—</strong><small>paling sering digunakan</small></article>
  </div>
  <section class="history-charts" aria-label="Grafik konversi">
    <div class="account-card">
      <div class="chart-head">
        <h2>${icon("chart")}Tren konversi</h2>
        <div class="range-switch" id="history-range" role="group" aria-label="Rentang waktu">
          <button type="button" data-range="7" aria-pressed="true">7 hari</button>
          <button type="button" data-range="30" aria-pressed="false">30 hari</button>
        </div>
      </div>
      <div id="history-trend" class="chart-box"><p class="muted">Memuat grafik...</p></div>
      <p id="trend-summary" class="chart-summary" aria-live="polite"></p>
    </div>
    <div class="account-card">
      <div class="chart-head"><h2>${icon("grid")}Tool paling sering</h2></div>
      <div id="history-tools" class="chart-box"><p class="muted">Memuat grafik...</p></div>
    </div>
  </section>
  <section class="history-panel account-card" aria-labelledby="history-title">
    <div class="history-panel-heading"><div><p class="eyebrow">Aktivitas akun</p><h2 id="history-title">Semua riwayat</h2><p id="history-count" class="muted" role="status">Memuat riwayat...</p></div><button class="btn ghost history-clear" id="clear-history" type="button">Hapus riwayat</button></div>
    <div class="history-controls"><label class="history-search-label" for="history-search">Cari aktivitas</label><input id="history-search" type="search" placeholder="Cari tool, mis. jpg ke png" autocomplete="off"><span class="history-search-icon" aria-hidden="true">${icon("search")}</span></div>
    <div id="history-list" class="history-list"><p class="muted">Memuat riwayat...</p></div>
  </section>
  <p class="history-privacy-note"><span aria-hidden="true">i</span> Riwayat hanya menyimpan jenis tool dan waktu konversi, bukan nama atau isi file. File hasil tool browser diunduh langsung ke perangkat.</p>
</div>`],
  ["panel-admin.html", "Pusat Admin | Konvertin", `
<div class="wrap account-wrap dashboard-page admin-page">
  <div class="section-heading"><div><p class="eyebrow">Konvertin · Pusat Admin</p><h1>Pusat Admin</h1><p id="admin-who" class="muted"></p></div><button id="admin-logout" class="btn ghost" type="button" hidden>Keluar</button></div>
  <p id="admin-message" class="notice" hidden></p>
  <form id="admin-login" class="account-card" hidden>
    <h2>Masuk admin</h2>
    <label>Email<input type="email" name="email" autocomplete="username" required maxlength="254"></label>
    <label>Password<input type="password" name="password" autocomplete="current-password" required maxlength="256"></label>
    <button class="btn" type="submit">Masuk</button>
  </form>
  <section id="admin-users" class="dashboard-section" hidden>
    <div class="stats-grid user-stats" aria-live="polite">
      <article class="stat-card"><span>Total user</span><strong id="stat-total">—</strong></article>
      <article class="stat-card"><span>Email terverifikasi</span><strong id="stat-verified">—</strong></article>
      <article class="stat-card"><span>Langganan aktif</span><strong id="stat-premium">—</strong></article>
    </div>
    <div class="section-heading"><div><p class="eyebrow">Baca saja</p><h2>Daftar user</h2></div><input id="user-search" type="search" placeholder="Cari email atau nama" aria-label="Cari user"></div>
    <div id="user-filters" class="admin-chips" role="group" aria-label="Filter user">
      <button class="btn ghost" type="button" data-filter="all" aria-pressed="true">Semua</button>
      <button class="btn ghost" type="button" data-filter="unverified" aria-pressed="false">Belum verifikasi</button>
      <button class="btn ghost" type="button" data-filter="premium" aria-pressed="false">Langganan aktif</button>
    </div>
    <p class="hint">Admin hanya bisa melihat status akun, email, telepon, jumlah konversi, langganan, dan riwayat konversi. Perubahan akun tidak tersedia di halaman ini.</p>
    <p id="user-count" class="muted" aria-live="polite"></p>
    <div id="user-list"><p class="muted">Memuat user...</p></div>
    <p class="admin-more"><button id="user-more" class="btn ghost" type="button" hidden>Muat lebih banyak</button></p>
  </section>
  <section id="user-detail" class="dashboard-section account-card" hidden>
    <div class="section-heading"><div><p class="eyebrow">Detail user</p><h2 id="detail-title">Detail user</h2></div><button id="detail-close" class="btn ghost" type="button">Tutup</button></div>
    <div id="detail-content"></div>
  </section>
</div>`],
];
for (const [path, title, body] of accountPages) {
  if (ACCOUNT_UI) write(path, layout({
    title, desc: title, path: `/${path}`, body, noindex: true,
    scripts: path === "admin.html" ? `<script src="./js/admin.js?v=${ver("js/admin.js")}" defer></script>` : "",
  }));
  else if (existsSync(join(root, path))) unlinkSync(join(root, path));
}
if (SB_UI) for (const [path, title, body] of sbPages) {
  write(path, layout({ title, desc: title, path: `/${path}`, body, noindex: true, scripts: path === "panel-admin.html" ? `<script src="./js/supabase-admin.js?v=${ver("js/supabase-admin.js")}" defer></script>` : "" }));
}

// Halaman harga: hanya mode Supabase. Daftar paket dibaca dari tabel plans lewat initBilling di supabase-accounts.js.
// live: true hanya untuk benefit yang sudah dijalankan kode. Selebihnya "Segera" sampai logikanya dibuat.
const PREMIUM_BENEFITS = [
  { title: "Tanpa iklan", icon: "ban", desc: "Iklan di halaman tool tidak tampil selama paket aktif.", live: true },
  { title: "Tanpa batas ukuran file", icon: "upload", desc: "Berlaku untuk tool yang berjalan di browser, termasuk durasi audio dan video.", live: true },
  { title: "Tanpa batas konversi", icon: "zap", desc: "Paket gratis dibatasi 20 konversi per hari. Premium tidak punya batas harian.", live: true },
  { title: "Perpanjang tanpa hangus", icon: "refresh", desc: "Perpanjangan dihitung dari sisa masa aktif, jadi hari yang belum terpakai tetap berlaku.", live: true },
];
if (SB_UI) write("harga.html", layout({
  title: "Langganan | Konvertin", desc: "Paket Premium Konvertin, pembayaran lewat Midtrans, dan keuntungan yang didapat.", path: "/harga.html",
  body: `
<div class="wrap account-wrap pricing-page">
  <p class="eyebrow">Langganan</p>
  <h1>${icon("crown")}Pilih paket Konvertin</h1>
  <p class="muted pricing-lead">Tool yang berjalan di browser bisa dipakai gratis, dengan batas 20 konversi per hari. Paket Premium menambah keuntungan di bawah.</p>
  <p id="account-message" class="notice" role="status" hidden></p>
  <section class="account-card pricing-free" aria-labelledby="harga-gratis">
    <div><h2 id="harga-gratis">${icon("grid")}Gratis</h2><p class="muted">Semua tool yang berjalan di browser, 20 konversi per hari. File kamu tidak dikirim ke server.</p></div>
    <a class="btn ghost" href="./index.html#tool">Lihat semua tool</a>
  </section>
  <h2 class="pricing-subtitle">Paket Premium</h2>
  <div id="plans-list" class="plan-grid"><p class="muted">Memuat paket...</p></div>
  <section class="pricing-section" aria-labelledby="premium-benefit">
    <p class="eyebrow">Keuntungan Premium</p>
    <h2 id="premium-benefit">Yang kamu dapat</h2>
    <div class="benefit-grid">${PREMIUM_BENEFITS.map((b) => `<article class="benefit"><span class="tag${b.live ? " on" : ""}">${b.live ? "Sudah aktif" : "Segera"}</span><span class="benefit-icon" aria-hidden="true">${icon(b.icon)}</span><h3>${esc(b.title)}</h3><p class="muted">${esc(b.desc)}</p></article>`).join("")}</div>
  </section>
  <section class="pricing-section" aria-labelledby="harga-faq">
    <p class="eyebrow">Pertanyaan</p>
    <h2 id="harga-faq">Sebelum berlangganan</h2>
    <div class="pricing-faq">
      <details><summary>Apa yang terjadi kalau masa aktif habis?</summary><p>Akun kembali ke paket gratis otomatis, dengan batas 20 konversi per hari.</p></details>
      <details><summary>Kalau saya perpanjang sebelum habis, masa aktifnya hangus?</summary><p>Tidak. Perpanjangan dihitung dari tanggal berakhir yang masih berjalan, jadi sisa masa aktif tetap terpakai.</p></details>
      <details><summary>Bagaimana cara bayar?</summary><p>Pilih paket, lalu bayar lewat Midtrans. Data kartu diisi di halaman Midtrans, bukan di Konvertin.</p></details>
    </div>
  </section>
  <p class="muted pricing-note">Data kartu diisi langsung di halaman Midtrans, tidak lewat Konvertin. Setiap pembayaran berlaku untuk satu periode paket.</p>
</div>`,
}));
else if (existsSync(join(root, "harga.html"))) unlinkSync(join(root, "harga.html"));

write("privasi.html", layout({
  title: "Kebijakan Privasi | Konvertin", desc: "Apa yang diproses di browser, apa yang dicatat di server, dan apa yang tidak dikirim.", path: "/privasi.html",
  body: `<div class="wrap prose">
<h1>${icon("shield")}Kebijakan privasi</h1>
<p class="muted">Terakhir diubah 29 Desember 2026. Tinjau ulang sebelum rilis publik, terutama bagian iklan dan cookie.</p>
<h2 class="sec-h">${icon("devices")}Yang diproses di browser</h2>
<p>Semua tool Konvertin, termasuk konversi dokumen, spreadsheet, presentasi, gambar, audio, dan video, berjalan sepenuhnya di browser kamu. File tidak dikirim ke server kami. ${FFMPEG_NOTE}</p>
<h2 class="sec-h">${icon("upload")}${STATIC_MODE ? "Privasi versi GitHub Pages" : "Yang dikirim ke server"}</h2>
<p>${STATIC_MODE ? "Versi GitHub Pages ini hanya menyediakan tool yang berjalan di browser." : "Tidak ada tool yang mengirim file ke server. Data yang sampai ke server hanya akun, riwayat jenis tool, dan pembayaran."}</p>
${!STATIC_MODE ? `<ul>
<li>File dan nama file tidak dikirim ke server.</li>
<li>Kami tidak membaca isi file, dan isi file tidak dicatat di log.</li>
<li>Kami mencatat jenis konversi, status, dan waktu. Alamat IP dipakai sementara di memori untuk pembatasan laju dan tidak disimpan di database.</li>
</ul>` : `<p>Tool browser memproses file di perangkatmu. File tidak dikirim ke server Konvertin.</p>`}
<h2 class="sec-h">${icon("user")}Akun</h2>
${ACCOUNT_UI ? `<p>Kamu dapat memakai tool tanpa akun. Sistem mencatat jumlah konversi secara agregat, termasuk penggunaan tanpa akun. Jika mendaftar, kami menyimpan email, nama tampilan, dan hash password untuk mengelola akun. Sesi masuk disimpan dalam cookie HttpOnly. Untuk akun login, riwayat mencatat jenis tool, status, dan waktu; nama file serta isi file tidak dicatat. Riwayat disimpan sampai 1 tahun. File hasil tetap dihapus otomatis paling lama 1 jam setelah selesai.</p>
<p>Admin hanya dapat melihat jumlah penggunaan agregat per hari dan jenis tool, tanpa akses ke file atau riwayat per pengguna.</p>` : SB_UI ? `<p>Kamu dapat memakai tool tanpa akun. Jika mendaftar, email, nama tampilan, dan hash password disimpan oleh Supabase untuk mengelola akun. Untuk akun login, riwayat mencatat jenis tool dan waktu konversi di browser; nama file serta isi file tidak dicatat. Jika berlangganan, Supabase menyimpan paket, nominal, dan status pembayaran. Data kartu diproses langsung oleh Midtrans.</p>` : `<p>Fitur akun, riwayat, dan dashboard admin belum tersedia di situs GitHub Pages ini.</p>`}
${GTM_ID ? `<h2 class="sec-h">${icon("shield")}Analitik</h2>
<p>Situs ini memakai Google Tag Manager dan Google Analytics untuk mengukur kunjungan halaman secara agregat. Layanan ini dapat memakai cookie dan mencatat data seperti halaman yang dibuka, jenis browser dan perangkat, serta perkiraan lokasi. Konvertin tidak mengirim isi file atau nama file ke layanan ini.</p>` : ""}
<h2 class="sec-h">${icon("lock")}Iklan dan cookie</h2>
<p>Situs ini direncanakan menampilkan iklan lewat Google AdSense. Saat iklan aktif, Google dapat memakai cookie untuk menampilkan iklan, dan kami akan menampilkan banner persetujuan cookie. Bagian ini harus diperbarui saat iklan dipasang.</p>
<h2 class="sec-h">${icon("mail")}Kontak</h2>
${EMAIL ? `<p>Pertanyaan soal privasi: ${EMAIL}.</p>` : "<p>Pertanyaan soal privasi: hubungi pengelola situs ini.</p>"}
</div>`,
}));

write("tentang.html", layout({
  title: "Tentang Konvertin", desc: "Apa itu Konvertin, siapa yang membuatnya, dan kenapa sebagian besar konversi berjalan di browser.", path: "/tentang.html",
  body: `<div class="wrap prose">
<h1>${icon("book")}Tentang Konvertin</h1>
<p>Konvertin adalah konverter file berbahasa Indonesia untuk pekerjaan sehari-hari: mengubah format gambar dan audio, memperkecil ukuran gambar, serta mengubah dokumen PDF, Word, PowerPoint, dan Excel.</p>
<h2 class="sec-h">${icon("star")}Kenapa dibuat</h2>
<p>${ACCOUNT_UI ? "Konvertin bisa dipakai tanpa akun, dan sebisa mungkin file tidak meninggalkan perangkatmu. Akun opsional menyimpan riwayat metadata konversi, bukan file." : SB_UI ? "Versi ini memakai tool browser. Akun opsional lewat Supabase menyimpan riwayat metadata konversi, bukan file." : STATIC_MODE ? "Versi GitHub Pages ini memakai tool browser dan tidak menyediakan akun. File yang diproses tool browser tidak diunggah ke server." : "Semua tool diproses di browser; file tidak diunggah ke server. Versi ini belum menyediakan akun."}</p>
<h2 class="sec-h">${icon("sliders")}Cara kerjanya</h2>
<ul>
<li><b>Semua tool</b> diproses di browser. File tidak diunggah ke server kami.</li>
</ul>
<p>Rincian lengkap ada di <a href="./privasi.html">kebijakan privasi</a>.</p>
<h2 class="sec-h">${icon("user")}Pembuat</h2>
<p>Konvertin dibuat oleh seorang mahasiswa sebagai proyek kuliah, dan dikembangkan terbuka di <a href="https://github.com/nopanpeno/konvertin" rel="noopener">GitHub</a>. Masukan dan laporan masalah bisa dikirim lewat halaman <a href="./kontak.html">kontak</a>.</p>
<h2 class="sec-h">${icon("info")}Batasan yang jujur</h2>
<p>Hasil konversi bisa berbeda dari file asli, terutama PDF ke Word. Periksa hasilnya sebelum dipakai untuk hal penting. Tidak ada OCR, jadi PDF hasil scan belum didukung.</p>
</div>`,
}));

write("kontak.html", layout({
  title: "Kontak | Konvertin", desc: "Cara menghubungi Konvertin untuk laporan masalah, saran, atau pertanyaan.", path: "/kontak.html",
  body: `<div class="wrap prose">
<h1>${icon("mail")}Kontak</h1>
<p>Kirim laporan masalah, saran tool baru, atau pertanyaan lewat email di bawah.</p>
<a class="contact-card" href="mailto:${EMAIL}">${icon("mail")}<span><strong>Email Konvertin</strong><small>${EMAIL}</small></span></a>
<h2 class="sec-h">${icon("check")}Supaya laporan cepat ditangani</h2>
<ul>
<li>Sebutkan tool yang dipakai, misalnya "JPG ke WEBP".</li>
<li>Sebutkan jenis dan ukuran file, serta browser dan perangkat yang dipakai.</li>
<li>Jelaskan pesan yang muncul, atau apa yang kamu harapkan dan apa yang terjadi.</li>
<li>Jangan melampirkan file yang berisi data pribadi atau rahasia.</li>
</ul>
<p>Kami membalas sebisanya. Konvertin dikelola sendirian sebagai proyek kuliah, jadi balasan bisa butuh beberapa hari.</p>
<p>Kode sumber dan daftar masalah ada di <a href="https://github.com/nopanpeno/konvertin/issues" rel="noopener">GitHub</a>.</p>
</div>`,
}));

write("bantuan.html", layout({
  title: "Pusat bantuan | Konvertin", desc: "Panduan cepat: cara kerja, privasi file, pertanyaan umum, dan cara menghubungi Konvertin.", path: "/bantuan.html",
  body: `<div class="wrap prose">
<h1>${icon("help")}Pusat bantuan</h1>
<p>Pilih topik yang kamu butuhkan. Setiap panduan punya halaman sendiri supaya lebih fokus.</p>
<h2 class="sec-h">${icon("book")}Topik</h2>
<ul class="help-grid">
<li><a class="help-card" href="./cara-kerja.html">${icon("sliders")}<span><strong>Cara kerja konversi</strong><small>Dari memilih tool sampai mengunduh hasil.</small></span></a></li>
<li><a class="help-card" href="./privasi-file.html">${icon("shield")}<span><strong>Privasi file</strong><small>Cara file diproses dan apa yang tidak dikirim ke server.</small></span></a></li>
<li><a class="help-card" href="./faq.html">${icon("help")}<span><strong>Pertanyaan umum</strong><small>Format, batas file, dan kualitas hasil.</small></span></a></li>
<li><a class="help-card" href="./kontak.html">${icon("mail")}<span><strong>Kontak</strong><small>Laporan masalah atau saran tool baru.</small></span></a></li>
</ul>
<h2 class="sec-h">${icon("search")}Belum menemukan solusinya?</h2>
<p>Sertakan nama tool, format dan ukuran file, browser yang dipakai, dan pesan kesalahan yang muncul. Jangan kirim file pribadi atau rahasia.</p>
</div>`,
}));

write("cara-kerja.html", layout({
  title: "Cara kerja | Konvertin", desc: "Empat langkah memakai Konvertin, dan apa yang perlu diperhatikan sebelum mulai.", path: "/cara-kerja.html",
  body: `<div class="wrap prose">
<h1>${icon("sliders")}Cara kerja</h1>
<p>Alurnya sederhana. Semua tool bekerja di perangkatmu, tanpa antrean di server.</p>
<h2 class="sec-h">${icon("file")}Empat langkah</h2>
<ol>
<li><b>Pilih tool.</b> Cari berdasarkan format di <a href="./#tool">daftar tool</a>. Tool yang bertanda Segera belum aktif di versi ini.</li>
<li><b>Masukkan file.</b> Pilih file dari perangkat. Maksimal 10 file per proses. Batas ukuran tiap tool tertera di halamannya.</li>
<li><b>Atur dan konversi.</b> Pilih format tujuan atau pengaturan lain yang tersedia, lalu klik konversi. Biarkan tab terbuka sampai proses selesai.</li>
<li><b>Periksa dan unduh.</b> Periksa hasilnya, lalu unduh. Hasil tidak disimpan, jadi unduh sebelum menutup halaman.</li>
</ol>
<h2 class="sec-h">${icon("check")}Sebelum mulai</h2>
<ul>
<li>Pastikan format file sesuai daftar yang diterima tool.</li>
<li>Mesin audio dimuat sekitar 30 MB pada pemakaian pertama. Mesin upscale gambar sekitar 3 MB.</li>
<li>Biarkan tab terbuka sampai pemrosesan selesai.</li>
<li>Periksa hasil, terutama tata letak konversi dokumen.</li>
</ul>
<p>Pertanyaan lain ada di <a href="./faq.html">pertanyaan umum</a>.</p>
</div>`,
}));

write("privasi-file.html", layout({
  title: "Privasi file | Konvertin", desc: "Bagaimana file diproses di browser dan apa yang tidak dikirim ke server.", path: "/privasi-file.html",
  body: `<div class="wrap prose">
<h1>${icon("shield")}Privasi file</h1>
<p>Semua tool Konvertin memproses file di perangkatmu. Tidak ada tool yang mengirim file ke server.</p>
<h2 class="sec-h">${icon("grid")}Semua tool</h2>
<p>Gambar, audio, video, dokumen, spreadsheet, data, subtitle, dan peta diproses di perangkatmu. File sumber tidak dikirim ke server Konvertin. Mesin audio dan upscale gambar dimuat dari situs ini saat pertama dipakai.</p>
<h2 class="sec-h">${icon("history")}Akun dan riwayat</h2>
<p>Di versi dengan akun, riwayat hanya mencatat metadata: nama file, tool, format, ukuran, dan waktu. Isi file tidak disimpan di riwayat. Data riwayat dihapus setelah 365 hari.</p>
<h2 class="sec-h">${icon("key")}Kendali di tanganmu</h2>
<ul>
<li>Karena file tidak dikirim ke server, tidak ada file yang perlu dihapus dari server.</li>
<li>Di versi dengan akun, menghapus akun menghapus identitas, riwayat, tiket bantuan, dan file akun. Catatan transaksi tetap ada tanpa identitas pribadi.</li>
</ul>
<p>Baca juga <a href="./privasi.html">kebijakan privasi</a> lengkap.</p>
</div>`,
}));

write("faq.html", layout({
  title: "Pertanyaan umum | Konvertin", desc: "Jawaban singkat soal akun, pengiriman file, format, batas, dan hasil konversi.", path: "/faq.html",
  body: `<div class="wrap prose">
<h1>${icon("help")}Pertanyaan umum</h1>
<p>Jawaban singkat. Untuk detail, buka halaman yang disebut di tiap jawaban.</p>
<h2 class="sec-h">${icon("user")}Apakah harus membuat akun?</h2>
<p>Tidak. Semua tool bisa dipakai tanpa akun. Di versi dengan akun, akun hanya menambah riwayat metadata.</p>
<h2 class="sec-h">${icon("shield")}Apakah file saya dikirim ke server?</h2>
<p>Tidak. Semua tool memproses file di perangkatmu. Rincian ada di <a href="./privasi-file.html">privasi file</a>.</p>
<h2 class="sec-h">${icon("file")}Format apa yang didukung?</h2>
<p>Setiap tool punya daftar format masuk sendiri. Cek daftar itu di halaman tool. Label Segera berarti tool belum aktif di versi ini.</p>
<h2 class="sec-h">${icon("info")}Berapa batas file dan jumlah prosesnya?</h2>
<p>Maksimal 10 file dalam satu proses. Ukuran dibatasi oleh tiap tool, misalnya 20 MB untuk gambar. Rincian ada di tabel batas penggunaan di <a href="./#batas">beranda</a>.</p>
<h2 class="sec-h">${icon("zap")}Kenapa mesin audio dimuat lebih dulu?</h2>
<p>Browser perlu memuat mesin audio sekitar 30 MB sebelum pemrosesan pertama. Unduhan ini biasanya hanya terjadi sekali. Waktunya bergantung pada jaringan dan perangkat.</p>
<h2 class="sec-h">${icon("doc")}Apakah PDF hasil scan bisa menjadi teks?</h2>
<p>Belum. Ekstraksi teks PDF membaca teks yang sudah ada di dokumen, bukan gambar scan. Tata letak rumit, tabel, dan gambar juga tidak selalu dipertahankan.</p>
<h2 class="sec-h">${icon("compress")}Kenapa hasil kompresi tidak lebih kecil?</h2>
<p>File yang sudah efisien mungkin tidak menyusut. PNG bersifat lossless. Kompres DOCX dan PPTX hanya memperkecil gambar JPG dan PNG di dalamnya, jadi file tanpa gambar hampir tidak berubah.</p>
<h2 class="sec-h">${icon("refresh")}Bagaimana mengunduh ulang hasil?</h2>
<p>Hasil tidak disimpan di server. Unduh sebelum menutup halaman.</p>
<h2 class="sec-h">${icon("headset")}Ke mana melaporkan konversi yang gagal?</h2>
<p>Buka <a href="./kontak.html">halaman kontak</a>. Sebutkan nama tool, format, ukuran file, browser, dan pesan kesalahan. Jangan kirim dokumen pribadi atau rahasia.</p>
</div>`,
}));

write("blog.html", layout({
  title: "Blog | Konvertin", desc: "Panduan praktis, penjelasan privasi, dan catatan produk Konvertin.", path: "/blog.html",
  body: `<div class="wrap prose">
<h1>Blog</h1>
<p>Panduan praktis, penjelasan privasi, dan catatan produk. Baca sesuai kebutuhan, lalu buka tool yang relevan.</p>
<article>
<p class="muted">PRIVASI · 14 Oktober 2026</p>
<h2>Kenapa konversi di browser berbeda</h2>
<p>Tool browser memproses file sumber langsung di perangkatmu. Kamu tidak perlu mengirim foto atau dokumen ke layanan pemrosesan.</p>
<p>Tool yang memakai server berbeda. File diunggah, diproses, lalu dihapus paling lama 1 jam setelah selesai. Label Di browser atau Server tertulis di setiap tool.</p>
<p><a href="./privasi-file.html">Pahami privasi file</a></p>
</article>
<article>
<p class="muted">PANDUAN · 8 Oktober 2026</p>
<h2>HEIC ke JPG: mengurus foto iPhone</h2>
<p>iPhone dapat menyimpan foto sebagai HEIC. Format ini efisien, tetapi tidak semua aplikasi, komputer lama, atau formulir menerimanya.</p>
<p>Gunakan tool HEIC ke JPG, pilih foto, atur kualitas, lalu konversi. Periksa hasilnya sebelum menghapus file asli. Mengubah format tidak mengembalikan detail yang sudah hilang dari sumber.</p>
<p><a href="./heic-ke-jpg/">Buka HEIC ke JPG</a></p>
</article>
</div>`,
}));

write("syarat.html", layout({
  title: "Syarat Penggunaan | Konvertin", desc: "Syarat memakai Konvertin.", path: "/syarat.html",
  body: `<div class="wrap prose">
<h1>${icon("file")}Syarat penggunaan</h1>
<p class="muted">Draft. Terakhir diubah 9 Oktober 2026. Tinjau ulang sebelum rilis publik.</p>
<h2 class="sec-h">${icon("check")}Pemakaian</h2>
<p>Konvertin gratis untuk pemakaian dasar dengan batas ukuran dan jumlah yang tertera di beranda. Kamu bertanggung jawab atas file yang kamu proses dan hak atas isinya. Jangan unggah file yang melanggar hukum atau hak orang lain.</p>
<h2 class="sec-h">${icon("shield")}Tanpa jaminan hasil</h2>
<p>Hasil konversi, terutama PDF ke Word, bisa berbeda dari file asli. Periksa hasilnya sebelum dipakai untuk hal penting. Layanan diberikan apa adanya, tanpa jaminan ketersediaan atau kecocokan untuk tujuan tertentu.</p>
<h2 class="sec-h">${icon("ban")}Pembatasan</h2>
<p>Kami membatasi jumlah proses per alamat IP dan boleh menolak file yang mencurigakan atau berukuran tidak wajar untuk menjaga layanan tetap stabil.</p>
<h2 class="sec-h">${icon("history")}Perubahan</h2>
<p>Syarat ini bisa berubah. Tanggal perubahan terakhir ada di atas halaman.</p>
</div>`,
}));

// ---------- config, sitemap, robots, favicon ----------
write("js/config.js", `// Dibuat oleh scripts/build.mjs. Ubah lewat env API_BASE dan ADS, lalu build ulang.
window.KONVERTIN = {
  apiBase: ${JSON.stringify(API_BASE)},
  supabaseUrl: ${JSON.stringify(SB_UI ? SUPABASE_URL : "")},
  supabaseKey: ${JSON.stringify(SB_UI ? SUPABASE_KEY : "")},
  ads: ${ADS},
  downloadAd: ${DOWNLOAD_AD},
  ffmpegCoreBase: ${JSON.stringify(FFMPEG_CORE_BASE)}
};
`);

if (SITE_URL) {
  const urls = ["/", ...tools.filter((t) => !isSoon(t)).map((t) => `/${t.slug}/`), "/tentang.html", "/privasi.html", "/syarat.html", "/kontak.html", "/bantuan.html", "/cara-kerja.html", "/privasi-file.html", "/faq.html", "/blog.html", ...(SB_UI ? ["/harga.html"] : [])];
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
}
if (ADS_LIVE) write("ads.txt", `google.com, ${ADSENSE_ID.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`);
write("robots.txt", `User-agent: *\nAllow: /\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ""}`);
write(".nojekyll", "");
write("_headers", `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/vendor/ffmpeg-core/*\n  Cache-Control: public, max-age=31536000, immutable\n`);

console.log(`Selesai: ${tools.length} halaman tool + beranda. API_BASE=${API_BASE || "(kosong)"} ADS=${ADS}`);
