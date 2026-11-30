// Kerangka mesin browser untuk format yang belum aktif: RAW foto, CAD, dan font.
// Tool di katalog masih bertanda "Segera". Saat mesinnya siap, cukup pasang op
// 'browser-raw' / 'browser-cad' / 'browser-font' pada data tool dan isi loader-nya;
// handler konversi, kelas kualitas, dan progres sudah disiapkan di sini.
// Semua pemrosesan tetap berjalan di browser, tanpa unggah ke server.

const userError = message => Object.assign(new Error(message), { user: true });
const extOf = (name = '') => { const m = /\.([^.]+)$/.exec(name); return m ? m[1].toLowerCase() : ''; };

// ---- registrasi format sumber ----
export const RAW_SOURCES = ['dng', 'cr2', 'cr3', 'nef', 'arw', 'raf', 'orf', 'rw2', 'erf', 'srw', 'x3f', 'kdc'];
export const CAD_SOURCES = ['dxf', 'dwg', 'skp', 'step', 'stp'];
export const FONT_SOURCES = ['ttf', 'otf', 'woff', 'woff2'];

// ---- kelas kualitas hasil, dipilih sesuai paket akun ----
export const QUALITY_PRESETS = {
  preview: { raw: { maxPx: 613, demosaic: 'cepat' }, cad: { dpi: 96 }, font: { subset: false } },
  medium: { raw: { maxPx: 1600, demosaic: 'standar' }, cad: { dpi: 150 }, font: { subset: false } },
  full: { raw: { maxPx: 3008, demosaic: 'penuh' }, cad: { dpi: 300 }, font: { subset: true } },
};

// ---- loader sekali-muat; dimuat dari CDN hanya pada pemakaian pertama ----
const cache = {};
function once(key, load) {
  if (!cache[key]) cache[key] = load().catch(err => { delete cache[key]; throw err; });
  return cache[key];
}

export async function loadRawEngine() {
  return once('raw', async () => {
    // TODO: muat dekoder RAW (mis. libraw wasm) di sini, lalu kembalikan
    // { convert } yang menerima { file, preset, onProgress }.
    throw userError('Mesin RAW belum aktif pada versi ini. Tool-nya sedang disiapkan.');
  });
}

export async function loadCadEngine() {
  return once('cad', async () => {
    // TODO: muat pembaca DXF/DWG (mis. dxf-parser + renderer) di sini, lalu
    // kembalikan { convert } yang menerima { file, preset, onProgress }.
    throw userError('Mesin CAD belum aktif pada versi ini. Tool-nya sedang disiapkan.');
  });
}

export async function loadFontEngine() {
  return once('font', async () => {
    // TODO: muat pengolah font (mis. opentype.js + konversi woff2) di sini,
    // lalu kembalikan { convert } yang menerima { file, preset, onProgress }.
    throw userError('Mesin font belum aktif pada versi ini. Tool-nya sedang disiapkan.');
  });
}

// ---- dispatch mesin: dipanggil dari browserTools/dispatch.js ----
export async function runEngine(tool, file, o, ctx) {
  const group = { 'browser-raw': 'raw', 'browser-cad': 'cad', 'browser-font': 'font' }[tool.op];
  if (!group) throw userError('Pemroses browser tidak ditemukan.');
  if (!file) throw userError('Tidak ada file yang diproses.');
  ctx.progress(0.1);
  const engine = await (group === 'raw' ? loadRawEngine() : group === 'cad' ? loadCadEngine() : loadFontEngine());
  ctx.progress(0.35);
  const preset = QUALITY_PRESETS[o.qualityPreset || 'medium'];
  return engine.convert({
    file,
    group,
    source: extOf(file.name),
    preset: preset[group],
    options: o,
    onProgress: p => ctx.progress(Math.min(0.98, 0.35 + (p || 0) * 0.6)),
  });
}