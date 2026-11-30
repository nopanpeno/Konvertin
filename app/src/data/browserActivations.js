const NOTES = {
  subtitle: 'Waktu dan teks cue dipertahankan. Gaya, font, posisi, dan efek khusus tidak disalin. File UTF-8 diperlukan.',
  geo: 'Mendukung koordinat WGS84. Gaya peta, properti khusus, dan timestamp tidak disalin. Polygon menjadi jejak saat diekspor ke GPX.',
  documents: 'Konversi berbasis teks, bukan reproduksi tata letak. Gambar, tabel kompleks, gaya, dan animasi tidak disalin. PDF scan, password, dan DRM tidak didukung. PDF keluaran memakai font Latin standar.',
  models: 'Hanya geometri mesh statis. Material sumber, tekstur, rig, dan animasi tidak disalin. GLTF harus memiliki buffer tertanam; aset eksternal tidak dimuat. Maksimal 3 juta vertex.',
};
function pair(from, to, cat, engine, slug = `${from}-ke-${to}`) {
  const source = from.toUpperCase(), target = to.toUpperCase();
  return { slug, title: `${source} ke ${target}`, short: `${source} menjadi ${target}${engine === 'documents' ? ' berbasis teks' : ''}`, cat, server: false, op: `browser-${engine}`, source: from, target: to, accept: `.${from}${from === 'md' ? ',.markdown' : ''}`, formats: source, tag: `${source} → ${target}`, maxMB: engine === 'subtitle' ? 10 : engine === 'geo' ? 20 : 50,
    desc: `Konversi ${source} ke ${target} langsung di browser. ${NOTES[engine]}`, opts: [{ key: 'hasil', type: 'fixed', label: 'Format hasil', value: target }], notes: ['File sumber diproses di perangkatmu.', NOTES[engine]],
    guide: { intro: `Gunakan untuk mengubah ${source} menjadi ${target} sesuai batas pemrosesan di bawah.`, steps: [`Pilih file ${source} yang valid.`, 'Periksa catatan dukungan format, lalu klik Konversi.', `Periksa hasil ${target} dan unduh ke perangkat.`] }, faqs: [{ q: 'Apakah semua elemen file dipertahankan?', a: NOTES[engine] }],
  };
}
const subs = ['srt', 'vtt', 'ssa', 'ass', 'sbv'];
const models = ['stl', 'obj', 'fbx', 'glb', 'gltf', '3ds'];
const docPairs = [
  ['pdf', 'html'], ['pdf', 'epub'], ['pdf', 'md'], ['epub', 'pdf'], ['epub', 'docx'], ['epub', 'html'],
  ['fb2', 'pdf'], ['fb2', 'txt'], ['fb2', 'docx'], ['fb2', 'html'],
  ['md', 'pdf', 'markdown-ke-pdf'], ['md', 'docx', 'markdown-ke-docx'], ['md', 'rtf'], ['md', 'odt'], ['md', 'epub'],
  ['txt', 'rtf'], ['txt', 'odt'], ['odt', 'docx'], ['odt', 'pdf'], ['odt', 'html'],
  ['docx', 'html'], ['docx', 'odt', 'word-ke-odt'], ['docx', 'xlsx', 'docx-ke-excel'], ['html', 'docx'], ['html', 'epub'], ['pptx', 'docx'], ['odp', 'pdf'],
];
export const BROWSER_ACTIVATIONS = [
  ...subs.flatMap(from => subs.filter(to => to !== from).map(to => pair(from, to, 'subtitle', 'subtitle'))),
  ...['gpx', 'kml', 'geojson'].flatMap(from => ['gpx', 'kml', 'geojson', 'csv'].filter(to => to !== from).map(to => pair(from, to, 'geo', 'geo'))),
  ...models.flatMap(from => ['stl', 'obj', 'glb', 'gltf'].filter(to => to !== from).map(to => pair(from, to, 'tigaD', 'models'))),
  ...docPairs.map(([from, to, slug]) => pair(from, to, ['epub', 'fb2'].includes(from) ? 'ebook' : ['html', 'md'].includes(from) || to === 'html' ? 'web' : from === 'odp' || from === 'pptx' ? 'presentasi' : 'dokumen', 'documents', slug)),
  ...[['buka-tar', 'tar', 'file'], ['buka-gz', 'gz', 'file'], ['kompres-gz', 'file', 'gz'], ['bikin-tar', 'file', 'tar']].map(([slug, from, to]) => ({ ...pair(from, to, 'arsip', 'archive', slug), title: slug === 'buka-tar' ? 'Ekstrak TAR' : slug === 'buka-gz' ? 'Ekstrak GZIP' : slug === 'bikin-tar' ? 'Buat TAR' : 'Kompres GZIP', accept: from === 'file' ? '*' : `.${from}`, formats: from === 'file' ? 'File apa saja' : from.toUpperCase(), batch: slug === 'bikin-tar', desc: 'Pemrosesan arsip lokal. TAR mendukung file reguler tanpa password; maksimal 50 file saat ekstraksi. GZIP memerlukan browser modern, batas hasil 150 MB.', notes: ['File sumber diproses di browser.', 'Symlink dan metadata permission TAR tidak disalin. Format PAX/GNU longname belum didukung. GZIP tidak mengenkripsi file.'], faqs: [], guide: { intro: 'Buat atau ekstrak arsip tanpa mengirim file sumber.', steps: ['Pilih file sesuai format.', 'Klik Konversi dan tunggu sampai selesai.', 'Unduh hasil.'] } })),
];