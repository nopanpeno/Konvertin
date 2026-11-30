// Entri tambahan katalog Konvertin.
// Semua tool di bawah ini diproses sepenuhnya di browser (serverless) kecuali
// yang masih bertanda server:true (ditandai "Segera").

const fHasil = (v) => ({ key: 'hasil', type: 'fixed', label: 'Hasil', value: v });
const BROWSER = 'Diproses di browser. File tidak diunggah ke server.';
const PRIV_FAQ = { q: 'Apakah file saya diunggah?', a: 'Tidak. Semua diproses di browser kamu, jadi privasi tetap aman.' };

// Entri "Segera": pemrosesnya sedang disiapkan.
const P = (slug, fl, tl, cat, extra = {}) => ({
  slug, title: `${fl} ke ${tl}`, short: `Ubah ${fl} jadi ${tl}`,
  cat, server: true,
  desc: `Ubah ${fl} menjadi ${tl}. Pemroses untuk tool ini sedang disiapkan dan akan diaktifkan pada pembaruan berikutnya.`,
  opts: [fHasil(tl)],
  notes: ['Pemroses belum terhubung pada versi ini. Tool diaktifkan bertahap, tool sejenis lainnya sudah bisa dipakai sekarang.'],
  faqs: [{ q: 'Kapan aktif?', a: 'Sedang disiapkan. Sementara, gunakan tool sejenis yang sudah aktif atau simpan manual dari aplikasi sumber.' }],
  ...extra,
});

export const ADDITIONAL_TOOLS = [
  // ---------------- SPREADSHEET (browser) ----------------
  {
    slug: 'excel-ke-csv', title: 'Excel ke CSV', short: 'Ekspor lembar pertama XLSX ke CSV', cat: 'spreadsheet',
    op: 'xlsx-to-csv', accept: '.xlsx', maxMB: 50, formats: 'XLSX', tag: 'XLSX → CSV',
    desc: 'Ekspor data lembar pertama workbook XLSX ke CSV UTF-8 langsung di browser. File tidak diunggah.',
    opts: [fHasil('CSV')],
    notes: [BROWSER, 'Hanya lembar kerja pertama yang diekspor.', 'File CSV diberi tanda UTF-8 agar aman dibuka di Excel.'],
    guide: {
      intro: 'Pakai tool ini kalau data tabel perlu diimpor ke aplikasi lain yang hanya menerima CSV.',
      steps: ['Tarik file XLSX ke kotak.', 'Klik Konversi untuk mengekspor lembar pertamanya.', 'Unduh file CSV hasilnya.'],
    },
    faqs: [PRIV_FAQ, { q: 'Lembar kedua dst. bagaimana?', a: 'Yang diekspor lembar pertama saja. Pindahkan lembar yang diinginkan ke posisi pertama di Excel, lalu konversi ulang.' }],
  },
  {
    slug: 'xlsx-ke-csv', title: 'XLSX ke CSV', short: 'Ekspor lembar pertama ke CSV', cat: 'spreadsheet',
    op: 'xlsx-to-csv', accept: '.xlsx', maxMB: 50, formats: 'XLSX', tag: 'XLSX → CSV',
    desc: 'Sama seperti Excel ke CSV: lembar pertama XLSX jadi CSV UTF-8 di browser. File tidak diunggah.',
    opts: [fHasil('CSV')],
    notes: [BROWSER, 'Rumus dihitung sebagai nilai terakhir yang tersimpan.'],
    guide: {
      intro: 'Cara tercepat mengubah workbook jadi data CSV tanpa membuka Excel.',
      steps: ['Tarik file XLSX ke kotak.', 'Klik Konversi.', 'Unduh file CSV hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'csv-ke-excel', title: 'CSV ke Excel', short: 'Buat XLSX dari CSV UTF-8', cat: 'spreadsheet',
    op: 'csv-to-xlsx', accept: '.csv', maxMB: 50, formats: 'CSV', tag: 'CSV → XLSX',
    desc: 'Ubah CSV UTF-8 menjadi workbook XLSX langsung di browser. File tidak diunggah.',
    opts: [fHasil('XLSX')],
    notes: [BROWSER, 'Baris pertama CSV menjadi baris data di lembar kerja.', 'Pemisah koma dan titik-koma didukung.'],
    guide: {
      intro: 'Pakai tool ini kalau data CSV harus dibuka atau dikirim sebagai file Excel asli.',
      steps: ['Tarik file CSV ke kotak.', 'Klik Konversi.', 'Unduh file XLSX hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'csv-ke-json', title: 'CSV ke JSON', short: 'Baris CSV jadi array JSON', cat: 'spreadsheet',
    op: 'csv-to-json', accept: '.csv', maxMB: 50, formats: 'CSV', tag: 'CSV → JSON',
    desc: 'Ubah CSV menjadi array JSON, baris pertama dipakai sebagai kunci. Diproses di browser.',
    opts: [fHasil('JSON')],
    notes: [BROWSER, 'Baris pertama menjadi nama kunci.', 'Semua nilai tetap berupa teks apa adanya.'],
    guide: {
      intro: 'Pakai tool ini untuk menyiapkan data CSV bagi aplikasi atau skrip yang membaca JSON.',
      steps: ['Tarik file CSV ke kotak.', 'Klik Konversi.', 'Unduh file JSON hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'json-ke-csv', title: 'JSON ke CSV', short: 'Array objek JSON jadi CSV', cat: 'spreadsheet',
    op: 'json-to-csv', accept: '.json', maxMB: 50, formats: 'JSON', tag: 'JSON → CSV',
    desc: 'Ubah array objek JSON menjadi CSV UTF-8 langsung di browser. File tidak diunggah.',
    opts: [fHasil('CSV')],
    notes: [BROWSER, 'Kunci dari objek pertama menjadi header kolom.', 'JSON harus berupa array berisi objek.'],
    guide: {
      intro: 'Pakai tool ini untuk membuka hasil ekspor API atau log JSON di Excel.',
      steps: ['Tarik file JSON ke kotak.', 'Klik Konversi.', 'Unduh file CSV hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'json-ke-xlsx', title: 'JSON ke Excel', short: 'Array objek JSON jadi XLSX', cat: 'spreadsheet',
    op: 'json-to-xlsx', accept: '.json', maxMB: 50, formats: 'JSON', tag: 'JSON → XLSX',
    desc: 'Ubah array objek JSON menjadi workbook XLSX langsung di browser. File tidak diunggah.',
    opts: [fHasil('XLSX')],
    notes: [BROWSER, 'Kunci dari objek pertama menjadi header kolom.'],
    guide: {
      intro: 'Pakai tool ini untuk mengolah data JSON di Excel atau Google Sheets.',
      steps: ['Tarik file JSON ke kotak.', 'Klik Konversi.', 'Unduh file XLSX hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'xlsx-ke-json', title: 'Excel ke JSON', short: 'Lembar pertama XLSX jadi JSON', cat: 'spreadsheet',
    op: 'xlsx-to-json', accept: '.xlsx', maxMB: 50, formats: 'XLSX', tag: 'XLSX → JSON',
    desc: 'Ubah data lembar pertama XLSX menjadi array JSON langsung di browser. File tidak diunggah.',
    opts: [fHasil('JSON')],
    notes: [BROWSER, 'Baris pertama lembar dipakai sebagai kunci JSON.'],
    guide: {
      intro: 'Pakai tool ini untuk membawa data Excel ke aplikasi yang membaca JSON.',
      steps: ['Tarik file XLSX ke kotak.', 'Klik Konversi.', 'Unduh file JSON hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'csv-ke-pdf', title: 'CSV ke PDF', short: 'Tabel CSV jadi PDF', cat: 'spreadsheet',
    op: 'csv-to-pdf', accept: '.csv', maxMB: 50, formats: 'CSV', tag: 'CSV → PDF',
    desc: 'Ubah tabel CSV jadi PDF rapi, satu halaman per bagian data, langsung di browser. File tidak diunggah.',
    opts: [fHasil('PDF')],
    notes: [BROWSER, 'Maksimal 6 kolom per halaman agar mudah dibaca.', 'File terproteksi password belum didukung.'],
    guide: {
      intro: 'Pakai tool ini kalau data CSV perlu dibagikan dalam bentuk PDF yang rapi.',
      steps: ['Tarik file CSV ke kotak.', 'Klik Konversi.', 'Unduh PDF hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'excel-ke-ods', title: 'Excel ke ODS', short: 'XLSX jadi spreadsheet OpenDocument', cat: 'spreadsheet',
    op: 'xlsx-to-ods', accept: '.xlsx', maxMB: 50, formats: 'XLSX', tag: 'XLSX → ODS',
    desc: 'Ubah workbook XLSX menjadi ODS untuk LibreOffice langsung di browser. File tidak diunggah.',
    opts: [fHasil('ODS')],
    notes: [BROWSER, 'Semua lembar kerja ikut dikonversi.'],
    guide: {
      intro: 'Pakai tool ini kalau file Excel harus dibuka di LibreOffice Calc.',
      steps: ['Tarik file XLSX ke kotak.', 'Klik Konversi.', 'Unduh file ODS hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'ods-ke-excel', title: 'ODS ke Excel', short: 'Spreadsheet ODS jadi XLSX', cat: 'spreadsheet',
    op: 'ods-to-xlsx', accept: '.ods', maxMB: 50, formats: 'ODS', tag: 'ODS → XLSX',
    desc: 'Ubah spreadsheet ODS menjadi workbook XLSX langsung di browser. File tidak diunggah.',
    opts: [fHasil('XLSX')],
    notes: [BROWSER, 'Semua lembar kerja ikut dikonversi.'],
    guide: {
      intro: 'Pakai tool ini kalau file LibreOffice perlu dibuka atau dikirim sebagai Excel.',
      steps: ['Tarik file ODS ke kotak.', 'Klik Konversi.', 'Unduh file XLSX hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'ods-ke-csv', title: 'ODS ke CSV', short: 'Lembar pertama ODS jadi CSV', cat: 'spreadsheet',
    op: 'ods-to-csv', accept: '.ods', maxMB: 50, formats: 'ODS', tag: 'ODS → CSV',
    desc: 'Ekspor data lembar pertama ODS ke CSV UTF-8 langsung di browser. File tidak diunggah.',
    opts: [fHasil('CSV')],
    notes: [BROWSER, 'Hanya lembar kerja pertama yang diekspor.'],
    guide: {
      intro: 'Pakai tool ini untuk membawa data LibreOffice ke aplikasi yang menerima CSV.',
      steps: ['Tarik file ODS ke kotak.', 'Klik Konversi.', 'Unduh file CSV hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },

  // ---------------- DOKUMEN TEKS (browser) ----------------
  {
    slug: 'txt-ke-word', title: 'TXT ke Word', short: 'Buat DOCX dari file teks UTF-8', cat: 'dokumen',
    op: 'txt-to-docx', accept: '.txt', maxMB: 20, formats: 'TXT', tag: 'TXT → DOCX',
    desc: 'Ubah file teks UTF-8 menjadi dokumen Word: setiap baris menjadi paragraf. Diproses di browser.',
    opts: [fHasil('DOCX')],
    notes: [BROWSER, 'Baris kosong dilewati, sisanya jadi paragraf berurutan.'],
    guide: {
      intro: 'Pakai tool ini kalau catatan atau ekspor teks perlu dibuka di Microsoft Word.',
      steps: ['Tarik file TXT ke kotak.', 'Klik Konversi.', 'Unduh file DOCX hasilnya.'],
    },
    faqs: [PRIV_FAQ, { q: 'Format huruf ikut?', a: 'File TXT tidak menyimpan format, jadi hasilnya paragraf polos yang bisa kamu rapikan di Word.' }],
  },
  {
    slug: 'txt-ke-pdf', title: 'TXT ke PDF', short: 'Teks rapi jadi PDF', cat: 'dokumen',
    op: 'txt-to-pdf', accept: '.txt', maxMB: 20, formats: 'TXT', tag: 'TXT → PDF',
    desc: 'Ubah file teks UTF-8 menjadi PDF rapi dengan baris yang dibungkus otomatis. Diproses di browser.',
    opts: [fHasil('PDF')],
    notes: [BROWSER, 'Halaman A4, lanjut ke halaman berikutnya bila teks panjang.', 'Karakter non-Latin (mis. aksara daerah) belum didukung.'],
    guide: {
      intro: 'Pakai tool ini kalau catatan teks perlu dibagikan sebagai PDF yang tidak berubah tampilannya.',
      steps: ['Tarik file TXT ke kotak.', 'Klik Konversi.', 'Unduh PDF hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'txt-ke-markdown', title: 'TXT ke Markdown', short: 'Teks tersalin jadi file MD', cat: 'dokumen',
    op: 'txt-to-md', accept: '.txt', maxMB: 20, formats: 'TXT', tag: 'TXT → MD',
    desc: 'Salin isi file teks menjadi file Markdown siap diedit langsung di browser. File tidak diunggah.',
    opts: [fHasil('MD')],
    notes: [BROWSER, 'Teks dipindah apa adanya; tambahkan sendiri tanda # untuk judul atau ** untuk tebal.'],
    guide: {
      intro: 'Pakai tool ini sebagai titik awal saat teks biasa mau dirapikan menjadi Markdown.',
      steps: ['Tarik file TXT ke kotak.', 'Klik Konversi.', 'Unduh file MD hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'markdown-ke-html', title: 'Markdown ke HTML', short: 'Judul, daftar, dan kode jadi HTML', cat: 'dokumen',
    op: 'md-to-html', accept: '.md,.markdown,.txt', maxMB: 20, formats: 'MD', tag: 'MD → HTML',
    desc: 'Ubah file Markdown menjadi HTML mandiri yang bisa dibuka di browser. Diproses di browser.',
    opts: [fHasil('HTML')],
    notes: [BROWSER, 'Judul (#), tebal/miring, kode, dan daftar dikonversi.', 'Tabel dan gambar belum didukung.'],
    guide: {
      intro: 'Pakai tool ini kalau tulisan Markdown harus ditampilkan di tempat yang hanya menerima HTML.',
      steps: ['Tarik file MD ke kotak.', 'Klik Konversi.', 'Unduh file HTML hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },
  {
    slug: 'odt-ke-txt', title: 'ODT ke TXT', short: 'Ambil teks dari dokumen ODT', cat: 'dokumen',
    op: 'odt-to-txt', accept: '.odt', maxMB: 50, formats: 'ODT', tag: 'ODT → TXT',
    desc: 'Ambil teks dari dokumen LibreOffice (ODT) menjadi file TXT langsung di browser. File tidak diunggah.',
    opts: [fHasil('TXT')],
    notes: [BROWSER, 'Paragraf dan judul diambil berurutan.', 'Gambar, tabel, dan tata letak tidak disalin.'],
    guide: {
      intro: 'Pakai tool ini kalau isi dokumen LibreOffice perlu dibaca atau diproses sebagai teks polos.',
      steps: ['Tarik file ODT ke kotak.', 'Klik Konversi.', 'Unduh file TXT hasilnya.'],
    },
    faqs: [PRIV_FAQ],
  },

  // ---------------- VIDEO & AUDIO (browser) ----------------
  {
    slug: 'mp4-ke-mp3', title: 'MP4 ke MP3', short: 'Ambil audio dari video MP4', cat: 'video',
    op: 'audio-convert', accept: '.mp4', maxMB: 50, formats: 'MP4', tag: 'MP4 → MP3',
    desc: 'Ambil jalur audio dari video MP4 dan simpan sebagai MP3 langsung di browser. File tidak diunggah.',
    opts: [
      fHasil('MP3'),
      { key: 'bitrate', type: 'seg', label: 'Bitrate', values: [{ v: 128, label: '128' }, { v: 192, label: '192' }, { v: 320, label: '320' }], def: 192, hint: 'kbps.' },
    ],
    notes: [
      BROWSER,
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'Video besar butuh waktu lebih lama; biarkan tab terbuka sampai selesai.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau ingin menyimpan audio dari video: rekaman rapat, kuliah, atau konten kreator.',
      steps: ['Tarik file MP4 ke kotak.', 'Pilih bitrate; 192 kbps biasanya pas.', 'Klik Konversi, lalu unduh MP3 hasilnya.'],
    },
    faqs: [PRIV_FAQ, { q: 'Video apa saja?', a: 'MP4 dengan jalur audio standar (AAC). Video tanpa audio tidak bisa dikonversi.' }],
  },
  {
    slug: 'kompres-mp3', title: 'Kompres MP3', short: 'Turunkan bitrate MP3', cat: 'kompres',
    op: 'audio-convert', accept: '.mp3', maxMB: 50, formats: 'MP3', tag: 'MP3', compare: true,
    desc: 'Kecilkan ukuran MP3 dengan menurunkan bitrate-nya langsung di browser. File tidak diunggah.',
    opts: [
      fHasil('MP3'),
      { key: 'bitrate', type: 'seg', label: 'Bitrate', values: [{ v: 128, label: '128' }, { v: 96, label: '96' }, { v: 64, label: '64' }], def: 128, hint: 'Makin rendah, makin kecil file.' },
    ],
    notes: [
      BROWSER,
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'Bitrate rendah cocok untuk suara bicara; untuk musik, jangan turunkan terlalu jauh.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau MP3 harus masuk batas unggah email atau formulir.',
      steps: ['Tarik file MP3 ke kotak.', 'Pilih bitrate yang lebih rendah.', 'Klik Konversi, lalu unduh hasilnya.'],
    },
    faqs: [PRIV_FAQ, { q: 'Bitrate berapa yang aman?', a: '128 kbps masih enak untuk musik. 96 atau 64 kbps cocok untuk rekaman suara/bicara.' }],
  },

  // ---------------- SEGERA: DOKUMEN ----------------
  P('pdf-ke-html', 'PDF', 'HTML', 'dokumen'),
  P('pdf-ke-epub', 'PDF', 'EPUB', 'dokumen'),
  P('epub-ke-pdf', 'EPUB', 'PDF', 'dokumen'),
  P('markdown-ke-pdf', 'Markdown', 'PDF', 'dokumen'),
  P('markdown-ke-docx', 'Markdown', 'DOCX', 'dokumen'),
  P('docx-ke-pptx', 'DOCX', 'PPTX', 'dokumen'),
  P('docx-ke-excel', 'DOCX', 'XLSX', 'dokumen'),
  P('doc-ke-docx', 'DOC', 'DOCX', 'dokumen'),
  P('doc-ke-pdf', 'DOC', 'PDF', 'dokumen'),
  P('rtf-ke-docx', 'RTF', 'DOCX', 'dokumen'),
  P('rtf-ke-pdf', 'RTF', 'PDF', 'dokumen'),
  P('odt-ke-docx', 'ODT', 'DOCX', 'dokumen'),
  P('odt-ke-pdf', 'ODT', 'PDF', 'dokumen'),
  P('pages-ke-pdf', 'Pages', 'PDF', 'dokumen'),
  P('word-ke-odt', 'DOCX', 'ODT', 'dokumen'),

  // ---------------- SEGERA: SPREADSHEET ----------------
  P('pdf-ke-excel', 'PDF', 'XLSX', 'spreadsheet'),

  // ---------------- SEGERA: PRESENTASI ----------------
  P('pdf-ke-pptx', 'PDF', 'PPTX', 'presentasi'),
  P('pptx-ke-png', 'PPTX', 'PNG', 'presentasi'),
  P('pptx-ke-jpg', 'PPTX', 'JPG', 'presentasi'),
  P('pptx-ke-docx', 'PPTX', 'DOCX', 'presentasi'),
  P('ppt-ke-pptx', 'PPT', 'PPTX', 'presentasi'),
  P('odp-ke-pptx', 'ODP', 'PPTX', 'presentasi'),
  P('pptx-ke-odp', 'PPTX', 'ODP', 'presentasi'),

  // ---------------- SEGERA: VIDEO ----------------
  P('mp4-ke-gif', 'MP4', 'GIF', 'video'),
  P('mp4-ke-webm', 'MP4', 'WEBM', 'video'),
  P('mov-ke-mp4', 'MOV', 'MP4', 'video'),
  P('webm-ke-mp4', 'WEBM', 'MP4', 'video'),
  P('avi-ke-mp4', 'AVI', 'MP4', 'video'),
  P('mkv-ke-mp4', 'MKV', 'MP4', 'video'),
  P('kompres-video', 'Video', 'Video kecil', 'video', { title: 'Kompres video', short: 'Kecilkan ukuran video' }),

  // ---------------- SEGERA: GAMBAR ----------------
  P('psd-ke-jpg', 'PSD', 'JPG', 'gambar'),
  P('psd-ke-png', 'PSD', 'PNG', 'gambar'),
  P('tiff-ke-jpg', 'TIFF', 'JPG', 'gambar'),
  P('tiff-ke-png', 'TIFF', 'PNG', 'gambar'),
  P('tiff-ke-webp', 'TIFF', 'WEBP', 'gambar'),
  P('eps-ke-png', 'EPS', 'PNG', 'gambar'),
  P('ai-ke-png', 'AI', 'PNG', 'gambar'),
  P('dng-ke-jpg', 'DNG', 'JPG', 'gambar'),
  P('cr2-ke-jpg', 'CR2', 'JPG', 'gambar'),
  P('kompres-gif', 'GIF', 'GIF kecil', 'kompres', { title: 'Kompres GIF', short: 'Kecilkan GIF animasi' }),
];