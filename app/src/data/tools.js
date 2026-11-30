// Katalog tool Konvertin — data + copy halaman (Bahasa Indonesia)
// Struktur: BASE_TOOLS (tool utama) + REAL_TOOLS (konversi browser tambahan)
// + GENERATED (pasangan format otomatis) + ADDITIONAL_TOOLS.
// Tool dengan server:true ditandai "Segera" dan TIDAK diklaim berfungsi.
import { ADDITIONAL_TOOLS } from '@/data/additionalTools';
import { BROWSER_ACTIVATIONS } from '@/data/browserActivations';

export const CATEGORIES = [
  { id: 'gambar', label: 'Gambar', icon: 'Image', desc: 'Ubah format, kecilkan, dan ubah ukuran foto antar JPG, PNG, WEBP, HEIC, dan lainnya.', tone: 'bg-sky text-ink' },
  { id: 'audio', label: 'Audio', icon: 'Music', desc: 'Ubah MP3, WAV, M4A, OGG, FLAC, AAC, dan OPUS langsung di browser.', tone: 'bg-primary text-primary-foreground' },
  { id: 'video', label: 'Video', icon: 'Film', desc: 'Ambil audio dari video dan konversi kontainer video populer.', tone: 'bg-home-lavender text-home-indigo-ink' },
  { id: 'dokumen', label: 'Dokumen', icon: 'FileText', desc: 'PDF, Word, teks, dan dokumen kantor: ubah, gabung, pisah, dan ambil teksnya.', tone: 'bg-navy text-white' },
  { id: 'pdf', label: 'PDF', icon: 'File', desc: 'Khusus PDF: gabung, pisah, kompres, ambil teks, dan info dokumen.', tone: 'bg-home-amber text-home-amber-ink' },
  { id: 'spreadsheet', label: 'Spreadsheet', icon: 'Table', desc: 'Excel, ODS, dan CSV: ekspor data ke CSV, JSON, PDF, dan sebaliknya.', tone: 'bg-home-green text-home-green-ink' },
  { id: 'presentasi', label: 'Presentasi', icon: 'Presentation', desc: 'Slide PowerPoint dan ODP jadi PDF, teks, dan format lainnya.', tone: 'bg-home-amber text-home-amber-ink' },
  { id: 'kompres', label: 'Kompresi', icon: 'Minimize2', desc: 'Kecilkan gambar, PDF, Word, PowerPoint, dan MP3 tanpa mengubah isinya.', tone: 'bg-light text-ink' },
  { id: 'arsip', label: 'Arsip & ZIP', icon: 'Archive', desc: 'Buka isi ZIP, satukan banyak file jadi ZIP, dan format arsip lainnya.', tone: 'bg-home-soft text-ink' },
  { id: 'teks', label: 'Teks & OCR', icon: 'ScanLine', desc: 'Ambil teks dari PDF, dokumen, dan e-book; ekstraksi lanjutan menyusul.', tone: 'bg-home-wash text-ink' },
  { id: 'data', label: 'Data', icon: 'Braces', desc: 'Pertukaran data terstruktur: CSV, TSV, JSON, JSONL, XML, dan HTML.', tone: 'bg-home-indigo text-home-indigo-ink' },
  { id: 'kode', label: 'Coding', icon: 'Code', desc: 'Rapikan dan ringkaskan JSON; konversi format konfigurasi populer.', tone: 'bg-home-lavender text-home-indigo-ink' },
  { id: 'web', label: 'Web', icon: 'Globe', desc: 'Konversi antar HTML, Markdown, dan teks untuk kebutuhan publikasi web.', tone: 'bg-sky text-ink' },
  { id: 'ebook', label: 'E-book', icon: 'BookOpen', desc: 'EPUB dan format e-book lain jadi teks atau dokumen.', tone: 'bg-home-green text-home-green-ink' },
  { id: 'subtitle', label: 'Subtitle', icon: 'Captions', desc: 'Ubah file subtitle antar SRT, VTT, dan format caption lainnya.', tone: 'bg-home-wash text-ink' },
  { id: 'font', label: 'Font', icon: 'Type', desc: 'Konversi antar TTF, OTF, WOFF, dan WOFF2.', tone: 'bg-home-lavender text-home-indigo-ink' },
  { id: 'geo', label: 'Peta & GPS', icon: 'Map', desc: 'Jejak GPS dan data lokasi: GPX, KML, dan GeoJSON.', tone: 'bg-home-green text-home-green-ink' },
  { id: 'database', label: 'Database', icon: 'Database', desc: 'Ekspor isi database dan dump SQL ke format tabel.', tone: 'bg-navy text-white' },
  { id: 'desain', label: 'Desain & Cetak', icon: 'Palette', desc: 'Format desain profesional: PSD, TIFF, EPS, AI, dan sejenisnya.', tone: 'bg-home-indigo text-home-indigo-ink' },
  { id: 'tigaD', label: 'Model 3D', icon: 'Box', desc: 'Konversi antar model 3D: STL, OBJ, FBX, GLB, dan GLTF.', tone: 'bg-home-soft text-ink' },
  { id: 'keamanan', label: 'Keamanan', icon: 'ShieldCheck', desc: 'Hitung sidik jari file (hash) dan perlindungan dokumen.', tone: 'bg-home-amber text-home-amber-ink' },
  { id: 'metadata', label: 'Metadata', icon: 'Tags', desc: 'Lihat info file, hapus data lokasi/EXIF dari foto.', tone: 'bg-light text-ink' },
];

export const CAT_LABEL = Object.fromEntries(CATEGORIES.map(c => [c.id, c.label]));

const IMG_ACCEPT = '.jpg,.jpeg,.png,.webp,.heic,.heif';
const IMG_FORMATS = 'JPG, PNG, WEBP, HEIC';

const fFormat = (values, def, extra = {}) => ({ key: 'format', type: 'select', label: 'Format tujuan', values, def, ...extra });
const fQuality = (extra = {}) => ({ key: 'quality', type: 'range', label: 'Kualitas', def: 80, hint: 'Makin rendah, makin kecil file.', ...extra });
const fBitrate = (hideIf) => ({
  key: 'bitrate', type: 'seg', label: 'Bitrate',
  values: [{ v: 128, label: '128' }, { v: 192, label: '192' }, { v: 320, label: '320' }],
  def: 192, hint: 'kbps. Tidak berlaku untuk WAV dan FLAC.', hideIf,
});
const fHasil = (v) => ({ key: 'hasil', type: 'fixed', label: 'Hasil', value: v });

const IMG_OPTS_FORMAT = [
  fFormat([{ v: 'jpg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'webp', label: 'WEBP' }], 'webp'),
  fQuality({ hideIf: v => v.format === 'png' }),
];

const BASE_TOOLS = [
  // ---------------- GAMBAR ----------------
  {
    slug: 'konversi-gambar', title: 'Konversi gambar', short: 'JPG, PNG, WEBP, HEIC ke JPG, PNG, atau WEBP',
    cat: 'gambar', op: 'image-convert', accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'JPG PNG WEBP',
    desc: 'Ubah gambar antar JPG, PNG, WEBP, dan HEIC langsung di browser. File tidak diunggah ke server.',
    opts: IMG_OPTS_FORMAT,
    notes: [
      'Diproses di browser kamu. File tidak diunggah ke server.',
      'Format masuk: JPG, PNG, WEBP, HEIC.',
      'Konversi ke PNG tidak memakai slider kualitas, karena PNG tanpa kehilangan data.',
      'Gambar transparan yang diubah ke JPG diberi latar putih.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau satu gambar harus berganti format: foto HEIC dari iPhone yang tidak terbuka di komputer lama, PNG besar yang mau dijadikan WEBP untuk situs, atau JPG yang butuh latar transparan. Semua diproses di browser, jadi foto pribadi tidak keluar dari perangkatmu.',
      steps: [
        'Tarik gambar ke kotak, atau tempel dengan Ctrl+V. Sampai 10 file sekaligus.',
        'Pilih format tujuan: JPG, PNG, atau WEBP. Geser kualitas kalau ingin file lebih kecil.',
        'Klik Konversi, lalu unduh satu file atau semuanya sebagai ZIP.',
      ],
    },
    faqs: [
      { q: 'Format mana yang sebaiknya saya pilih?', a: 'JPG cocok untuk foto dan dibuka di mana saja. PNG cocok untuk gambar dengan teks atau bagian transparan. WEBP biasanya paling kecil untuk dipakai di situs web.' },
      { q: 'Apakah kualitas gambar turun?', a: 'Ke PNG tidak ada penurunan, karena PNG tanpa kehilangan data. Ke JPG dan WEBP kualitas bergantung pada slider. Makin rendah angkanya, makin kecil file dan makin terlihat penurunannya.' },
    ],
  },
  {
    slug: 'heic-ke-jpg', title: 'HEIC ke JPG', short: 'Foto iPhone jadi JPG',
    cat: 'gambar', op: 'image-convert', accept: '.heic,.heif', maxMB: 20, formats: 'HEIC, HEIF', tag: 'HEIC → JPG',
    desc: 'Ubah foto HEIC dari iPhone jadi JPG yang terbuka di mana saja. Diproses di browser, tanpa diunggah.',
    opts: [fHasil('JPG'), fQuality()],
    notes: [
      'Diproses di browser. Foto tidak diunggah ke server.',
      'Mendukung HEIC dan HEIF, format foto iPhone.',
      'Bagian transparan diberi latar putih di hasil JPG.',
    ],
    guide: {
      intro: 'Foto dari iPhone sering tersimpan sebagai HEIC yang tidak terbuka di komputer atau aplikasi lama. Tool ini mengubahnya jadi JPG yang diterima di mana saja, langsung di browser.',
      steps: [
        'Tarik foto HEIC ke kotak, atau pilih lewat tombol.',
        'Atur kualitas JPG kalau perlu; 80 biasanya sudah bagus.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah kualitas foto turun?', a: 'Kualitas mengikuti slider. Pada 80 dan ke atas, perbedaannya hampir tidak terlihat untuk pemakaian sehari-hari.' },
      { q: 'Kenapa foto saya gagal dibaca?', a: 'Pastikan filenya benar-benar HEIC atau HEIF. Foto yang sudah diubah ke JPG duluan tidak bisa diproses sebagai HEIC.' },
    ],
  },
  {
    slug: 'jpg-ke-png', title: 'JPG ke PNG', short: 'Ubah JPG jadi PNG',
    cat: 'gambar', op: 'image-convert', accept: '.jpg,.jpeg', maxMB: 20, formats: 'JPG', tag: 'JPG → PNG',
    desc: 'Ubah JPG jadi PNG tanpa kehilangan data, langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('PNG')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'PNG tanpa kehilangan data, jadi ukurannya bisa lebih besar dari JPG asal.',
      'Cocok untuk gambar yang akan diedit lagi atau butuh ketajaman penuh.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau JPG harus jadi PNG: untuk kebutuhan edit lanjutan, kompresi tanpa kehilangan data, atau syarat unggah tertentu.',
      steps: [
        'Tarik file JPG ke kotak. Sampai 10 file sekaligus.',
        'Tidak ada slider kualitas, karena PNG menyimpan tanpa kehilangan data.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa hasilnya lebih besar dari JPG asli?', a: 'JPG menyimpan dengan kompresi yang membuang detail; PNG menyimpan semuanya. Ukuran lebih besar adalah harga untuk data yang utuh.' },
    ],
  },
  {
    slug: 'png-ke-jpg', title: 'PNG ke JPG', short: 'Ubah PNG jadi JPG',
    cat: 'gambar', op: 'image-convert', accept: '.png', maxMB: 20, formats: 'PNG', tag: 'PNG → JPG',
    desc: 'Ubah PNG jadi JPG yang lebih kecil. Bagian transparan diberi latar putih. Diproses di browser.',
    opts: [fHasil('JPG'), fQuality()],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Bagian transparan diberi latar putih, karena JPG tidak menyimpan transparansi.',
      'Atur kualitas dengan slider: makin rendah, makin kecil file.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau PNG harus jadi JPG: untuk melampirkan foto ke formulir, memperkecil ukuran, atau kebutuhan unggahan yang tidak menerima PNG.',
      steps: [
        'Tarik file PNG ke kotak. Sampai 10 file sekaligus.',
        'Geser kualitas kalau ingin hasil lebih kecil.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa bagian transparan jadi putih?', a: 'JPG tidak menyimpan transparansi, jadi area transparan diganti latar putih. Kalau butuh tetap transparan, simpan sebagai PNG atau WEBP.' },
    ],
  },
  {
    slug: 'webp-ke-jpg', title: 'WEBP ke JPG', short: 'Ubah WEBP jadi JPG',
    cat: 'gambar', op: 'image-convert', accept: '.webp', maxMB: 20, formats: 'WEBP', tag: 'WEBP → JPG',
    desc: 'Ubah WEBP jadi JPG yang dibuka di mana saja. Diproses di browser, tanpa diunggah.',
    opts: [fHasil('JPG'), fQuality()],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Hasil JPG dibuka oleh hampir semua aplikasi dan perangkat.',
      'Atur kualitas dengan slider kalau perlu.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau aplikasi atau formulir tidak menerima WEBP. JPG hasilnya dibuka di mana saja.',
      steps: [
        'Tarik file WEBP ke kotak. Sampai 10 file sekaligus.',
        'Atur kualitas kalau perlu.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah kualitas turun?', a: 'Dari WEBP ke JPG ada kompresi ulang, tapi pada kualitas 80 dan ke atas perbedaannya nyaris tidak terlihat.' },
    ],
  },
  {
    slug: 'jpg-ke-webp', title: 'JPG ke WEBP', short: 'Ubah JPG jadi WEBP',
    cat: 'gambar', op: 'image-convert', accept: '.jpg,.jpeg', maxMB: 20, formats: 'JPG', tag: 'JPG → WEBP',
    desc: 'Ubah JPG jadi WEBP yang biasanya jauh lebih kecil untuk situs. Diproses di browser.',
    opts: [fHasil('WEBP'), fQuality()],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'WEBP biasanya jauh lebih kecil dari JPG dengan kualitas yang mirip.',
      'Semua browser modern menampilkan WEBP dengan baik.',
    ],
    guide: {
      intro: 'Pakai tool ini sebelum mengunggah gambar ke situs: WEBP memperkecil halaman tanpa kualitas yang terlihat turun.',
      steps: [
        'Tarik file JPG ke kotak. Sampai 10 file sekaligus.',
        'Geser kualitas; 80 biasanya paling seimbang.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa WEBP lebih kecil?', a: 'WEBP memakai kompresi yang lebih modern dari JPG, jadi hasilnya lebih kecil pada kualitas yang setara.' },
    ],
  },
  {
    slug: 'upscale-gambar', title: 'Upscale gambar', short: 'Perbesar gambar 2x atau 4x di browser',
    cat: 'gambar', op: 'image-upscale', accept: '.jpg,.jpeg,.png,.webp,.heic,.heif', maxMB: 20, formats: IMG_FORMATS, tag: 'UPSCALE 2x/4x',
    desc: 'Perbesar resolusi gambar 2x atau 4x dengan model AI langsung di browser. File tidak diunggah ke server.',
    opts: [
      { key: 'scale', type: 'seg', label: 'Skala', values: [{ v: 2, label: '2x' }, { v: 4, label: '4x' }], def: 2, hint: 'Skala 4x membatasi ukuran gambar masukan lebih kecil.' },
      fFormat([{ v: 'png', label: 'PNG' }, { v: 'jpg', label: 'JPG' }, { v: 'webp', label: 'WEBP' }], 'png'),
      fQuality({ hideIf: v => v.format === 'png' }),
    ],
    notes: [
      'Cocok untuk gambar kecil yang mau dibesarkan. Hasilnya lebih halus daripada diperbesar biasa, tetapi tidak menambah detail yang memang tidak ada.',
      'Hasil dibatasi 12 juta piksel. Skala 2x menerima gambar sampai sekitar 3 juta piksel, skala 4x sampai sekitar 0,75 juta piksel.',
      'Mesin dan model sekitar 3 MB diunduh sekali, lalu disimpan browser. Prosesnya memakai kartu grafis lewat WebGL, jadi di perangkat lama bisa lambat.',
      'Bagian transparan PNG dipertahankan. Ke JPG, bagian transparan jadi putih.',
    ],
  },
  {
    slug: 'ubah-ukuran-gambar', title: 'Ubah ukuran gambar', short: 'Resize dengan rasio terkunci',
    cat: 'gambar', op: 'image-resize', accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'JPG PNG WEBP',
    desc: 'Perkecil atau perbesar gambar dengan rasio terkunci. Isi lebar atau tinggi, sisi lain dihitung otomatis.',
    opts: [
      fFormat([{ v: 'jpg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'webp', label: 'WEBP' }], 'jpg'),
      fQuality({ hideIf: v => v.format === 'png' }),
      { key: 'w', type: 'number', label: 'Lebar (px)', min: 1, max: 10000 },
      { key: 'h', type: 'number', label: 'Tinggi (px)', min: 1, max: 10000, hint: 'Rasio terkunci. Isi salah satu.' },
    ],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Rasio terkunci: isi lebar ATAU tinggi, sisi lainnya dihitung otomatis.',
      'Memperbesar jauh di atas ukuran asli membuat hasil buram.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau gambar harus punya ukuran tertentu: foto profil, thumbnail, atau gambar untuk halaman web.',
      steps: [
        'Tarik gambar ke kotak. Sampai 10 file sekaligus.',
        'Isi lebar atau tinggi yang diinginkan; sisi lain dihitung otomatis.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa tidak bisa isi lebar dan tinggi bebas?', a: 'Rasio dikunci supaya gambar tidak gepeng atau melar. Kalau butuh crop, potong dulu di aplikasi lain, lalu ubah ukurannya di sini.' },
    ],
  },
  {
    slug: 'hapus-latar', title: 'Hapus latar belakang', short: 'Potong objek otomatis, ganti latar',
    cat: 'gambar', op: 'remove-bg', accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'AI', preview: true,
    desc: 'Hapus latar foto otomatis dengan AI di browser: hasil transparan, atau ganti latar warna sesuai kebutuhan.',
    opts: [
      fHasil('PNG'),
      { key: 'bg', type: 'select', label: 'Latar hasil', values: [{ v: 'transparan', label: 'Transparan (PNG)' }, { v: 'putih', label: 'Putih' }, { v: 'hitam', label: 'Hitam' }], def: 'transparan' },
      { key: 'warna', type: 'text', label: 'Kode warna khusus (opsional)', placeholder: 'contoh: #ffd166', hint: 'Kosongkan kalau pakai pilihan di atas.' },
    ],
    notes: [
      'Diproses di browser dengan model AI; model dimuat sekali per sesi.',
      'Paket gratis: preview sampai 613 piksel. Basic/Standard: resolusi menengah. Premium/Pro: resolusi tinggi hingga 3008 piksel.',
      'Hasil terbaik pada foto dengan objek utama yang jelas: orang, produk, atau hewan.',
    ],
    guide: {
      intro: 'Pakai tool ini untuk memisahkan objek dari latarnya: foto produk, foto profil, atau komposisi kreatif.',
      steps: [
        'Tarik foto ke kotak.',
        'Pilih latar hasil: transparan, putih, hitam, atau kode warna sendiri.',
        'Klik Konversi, lihat pratinjau, lalu unduh.',
      ],
    },
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Model AI berjalan di browser kamu; foto tidak dikirim ke server.' },
      { q: 'Kenapa hasil paket gratis kecil?', a: 'Paket gratis memakai model ringan dengan resolusi preview. Kualitas tinggi terbuka di paket berbayar.' },
    ],
  },

  // ---------------- AUDIO ----------------
  {
    slug: 'konversi-audio', title: 'Konversi audio', short: 'MP3, WAV, M4A, OGG, FLAC',
    cat: 'audio', op: 'audio-convert', accept: '.mp3,.wav,.m4a,.ogg,.flac', maxMB: 50, formats: 'MP3, WAV, M4A, OGG, FLAC', tag: '5 format',
    desc: 'Ubah audio antar MP3, WAV, M4A, OGG, dan FLAC langsung di browser. Bisa dipotong sekalian.',
    opts: [
      fFormat([{ v: 'mp3', label: 'MP3' }, { v: 'wav', label: 'WAV' }, { v: 'm4a', label: 'M4A' }, { v: 'ogg', label: 'OGG' }, { v: 'flac', label: 'FLAC' }], 'mp3'),
      fBitrate(v => v.format === 'wav' || v.format === 'flac'),
      { key: 'ts', type: 'number', label: 'Potong dari detik (opsional)', min: 0, step: 1, placeholder: '0' },
      { key: 'te', type: 'number', label: 'Sampai detik (opsional)', min: 1, step: 1, placeholder: 'akhir' },
    ],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'Bitrate tidak berlaku untuk WAV dan FLAC, karena keduanya tanpa kehilangan data.',
      'File besar butuh waktu lebih lama; biarkan tab terbuka sampai selesai.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau satu audio harus berganti format: rekaman WAV besar yang mau dijadikan MP3 untuk dikirim, atau musik yang formatnya tidak dibaca pemutar kamu.',
      steps: [
        'Tarik audio ke kotak. Sampai 10 file sekaligus.',
        'Pilih format tujuan dan bitrate kalau perlu. Bisa dipotong sekalian.',
        'Klik Konversi, tunggu prosesnya, lalu unduh.',
      ],
    },
    faqs: [
      { q: 'Kenapa konversi audio mengunduh file besar dulu?', a: 'Mesin konversi audio (sekitar 30 MB) dimuat sekali supaya audio bisa diproses di browser. Setelah itu disimpan oleh browser.' },
      { q: 'Bitrate berapa yang bagus?', a: '192 kbps pas untuk dengar sehari-hari. 320 kbps untuk yang telinganya peka, 128 kbps kalau ukuran file lebih penting.' },
    ],
  },
  {
    slug: 'wav-ke-mp3', title: 'WAV ke MP3', short: 'Kecilkan WAV jadi MP3',
    cat: 'audio', op: 'audio-convert', accept: '.wav', maxMB: 50, formats: 'WAV', tag: 'WAV → MP3',
    desc: 'Kecilkan rekaman WAV jadi MP3 yang ringan dikirim. Diproses di browser.',
    opts: [fHasil('MP3'), fBitrate()],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'WAV 1 menit yang besar bisa jadi MP3 yang jauh lebih kecil.',
      'Pilih bitrate: 128 kecil, 192 seimbang, 320 paling bagus.',
    ],
    guide: {
      intro: 'Rekaman WAV berukuran besar dan tidak nyaman dikirim. Tool ini mengubahnya jadi MP3 yang ringan, langsung di browser.',
      steps: [
        'Tarik file WAV ke kotak.',
        'Pilih bitrate; 192 kbps biasanya pas.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa hasilnya lebih kecil jauh?', a: 'WAV menyimpan audio mentah tanpa kompresi. MP3 menyimpan dengan kompresi yang membuang bagian yang tidak terdengar.' },
    ],
  },
  {
    slug: 'm4a-ke-mp3', title: 'M4A ke MP3', short: 'Ubah M4A jadi MP3',
    cat: 'audio', op: 'audio-convert', accept: '.m4a', maxMB: 50, formats: 'M4A', tag: 'M4A → MP3',
    desc: 'Ubah M4A jadi MP3 yang diterima di mana saja. Diproses di browser.',
    opts: [fHasil('MP3'), fBitrate()],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'Hasil MP3 diterima hampir semua pemutar dan aplikasi.',
      'Pilih bitrate sesuai kebutuhan: 128, 192, atau 320 kbps.',
    ],
    guide: {
      intro: 'M4A enak untuk penyimpanan, tapi tidak semua pemutar menerimanya. Tool ini mengubahnya jadi MP3.',
      steps: [
        'Tarik file M4A ke kotak.',
        'Pilih bitrate; 192 kbps biasanya pas.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah kualitas turun?', a: 'Dari M4A ke MP3 ada konversi ulang, tapi pada 192 kbps ke atas perbedaannya jarang terdengar untuk dengar sehari-hari.' },
    ],
  },
  {
    slug: 'flac-ke-mp3', title: 'FLAC ke MP3', short: 'Ubah FLAC jadi MP3',
    cat: 'audio', op: 'audio-convert', accept: '.flac', maxMB: 50, formats: 'FLAC', tag: 'FLAC → MP3',
    desc: 'Ubah FLAC jadi MP3 yang lebih kecil dan kompatibel. Diproses di browser.',
    opts: [fHasil('MP3'), fBitrate()],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      'FLAC tanpa kehilangan data; MP3 hasilnya jauh lebih kecil tapi bukan duplikat persis.',
      'Simpan FLAC asli kalau masih butuh kualitas arsip.',
    ],
    guide: {
      intro: 'FLAC menyimpan audio tanpa kehilangan data tapi berukuran besar. Tool ini mengubahnya jadi MP3 untuk pemakaian harian.',
      steps: [
        'Tarik file FLAC ke kotak.',
        'Pilih bitrate; 192 kbps biasanya pas.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah detail musik hilang?', a: 'MP3 membuang bagian yang paling tidak terdengar. Pada 192 kbps ke atas, perbedaannya sulit didengar tanpa alat khusus.' },
    ],
  },

  // ---------------- KOMPRES ----------------
  {
    slug: 'kompres-gambar', title: 'Kompres gambar', short: 'Kecilkan JPG, PNG, WEBP',
    cat: 'kompres', op: 'image-compress', accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'JPG PNG WEBP', compare: true,
    desc: 'Kecilkan ukuran JPG, PNG, dan WEBP. Pilih kualitas, atau isi target ukuran yang diinginkan.',
    opts: [
      fQuality(),
      { key: 'target', type: 'number', label: 'Target ukuran (KB, opsional)', min: 10, step: 10, placeholder: 'contoh: 200', hint: 'Kalau diisi, slider kualitas diabaikan. Tidak berlaku untuk PNG.' },
    ],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'PNG tanpa kehilangan data: kompresi lewat kualitas tidak banyak membantu. Ubah ke WEBP atau JPG untuk hemat lebih besar.',
      'Target ukuran dicari dengan mencoba beberapa tingkat kualitas, jadi butuh waktu sedikit lebih lama.',
    ],
    guide: {
      intro: 'Pakai tool ini sebelum mengunggah foto ke formulir atau situs yang membatasi ukuran file. Atur kualitas manual, atau isi target ukuran dan biarkan tool mencarinya.',
      steps: [
        'Tarik gambar ke kotak. Sampai 10 file sekaligus.',
        'Atur kualitas, atau isi target ukuran dalam KB.',
        'Klik Konversi, lalu unduh hasilnya. Hemat ukurannya ditampilkan.',
      ],
    },
    faqs: [
      { q: 'Kenapa kompres PNG hematnya kecil?', a: 'PNG menyimpan gambar tanpa kehilangan data. Untuk hemat lebih besar, ubah ke WEBP atau JPG, atau kecilkan resolusinya.' },
      { q: 'Berapa kualitas yang bagus?', a: '80 biasanya tidak terlihat bedanya dan sudah memperkecil jauh. Turunkan ke 60 kalau ukuran lebih penting dari detail.' },
    ],
  },
  {
    slug: 'kompres-pdf', title: 'Kompres PDF', short: 'Kecilkan PDF di browser',
    cat: 'kompres', op: 'pdf-compress', accept: '.pdf', maxMB: 50, formats: 'PDF', tag: 'PDF', compare: true,
    desc: 'Kecilkan ukuran PDF langsung di browser dengan menyusun ulang struktur file secara efisien. File tidak diunggah ke server.',
    opts: [fHasil('PDF')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Kompresi bekerja pada struktur file; PDF hasil scan dengan gambar besar tidak menyusut jauh.',
      'Konten, halaman, dan kualitas teks PDF tidak berubah.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau PDF harus lebih kecil untuk dikirim via email atau diunggah ke formulir, tanpa mengubah isinya.',
      steps: [
        'Tarik file PDF ke kotak.',
        'Klik Kompres dan tunggu prosesnya selesai.',
        'Bandingkan ukurannya, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah isi PDF berubah?', a: 'Tidak. Semua halaman, teks, dan gambar tetap sama; hanya cara file disimpan yang dibuat lebih efisien.' },
      { q: 'Kenapa PDF saya tidak menyusut?', a: 'PDF yang sudah efisien memang tidak bisa menyusut lagi. Untuk PDF hasil scan, kompres dulu gambar di dalamnya lewat tool kompres gambar.' },
    ],
  },
  {
    slug: 'kompres-word', title: 'Kompres Word', short: 'Kecilkan DOCX di browser',
    cat: 'kompres', op: 'zip-compress', accept: '.docx', maxMB: 50, formats: 'DOCX', tag: 'DOCX', compare: true,
    desc: 'Kecilkan ukuran dokumen Word (DOCX) langsung di browser dengan menyusun ulang arsipnya secara efisien. File tidak diunggah.',
    opts: [fHasil('DOCX')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Isi dokumen tidak berubah sama sekali.',
      'Ukuran terbesar biasanya berasal dari gambar; kompres gambar terpisah untuk hemat lebih besar.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau DOCX melebihi batas unggah email atau formulir dan harus lebih kecil tanpa mengubah isinya.',
      steps: [
        'Tarik file DOCX ke kotak.',
        'Klik Kompres dan tunggu prosesnya.',
        'Unduh hasilnya dan bandingkan ukurannya.',
      ],
    },
    faqs: [
      { q: 'Apakah isi dokumen berubah?', a: 'Tidak. Semua teks, gambar, dan format tetap utuh; hanya penyimpanan arsipnya yang dibuat lebih efisien.' },
      { q: 'Kenapa hasilnya tidak menyusut?', a: 'DOCX sudah berupa arsip terkompresi. Kalau ukurannya didominasi gambar, kompres gambar lewat tool kompres gambar lalu masukkan lagi ke dokumen.' },
    ],
  },
  {
    slug: 'kompres-pptx', title: 'Kompres PowerPoint', short: 'Kecilkan PPTX di browser',
    cat: 'kompres', op: 'zip-compress', accept: '.pptx', maxMB: 50, formats: 'PPTX', tag: 'PPTX', compare: true,
    desc: 'Kecilkan ukuran presentasi PowerPoint (PPTX) langsung di browser dengan menyusun ulang arsipnya. File tidak diunggah.',
    opts: [fHasil('PPTX')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Isi presentasi tidak berubah sama sekali.',
      'Ukuran terbesar biasanya berasal dari gambar slide; kompres gambar terpisah untuk hemat lebih besar.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau PPTX melebihi batas unggah dan harus lebih kecil tanpa mengubah isinya.',
      steps: [
        'Tarik file PPTX ke kotak.',
        'Klik Kompres dan tunggu prosesnya.',
        'Unduh hasilnya dan bandingkan ukurannya.',
      ],
    },
    faqs: [
      { q: 'Apakah isi presentasi berubah?', a: 'Tidak. Semua slide, teks, dan gambar tetap utuh; hanya penyimpanan arsipnya yang dibuat lebih efisien.' },
      { q: 'Kenapa hasilnya tidak menyusut?', a: 'PPTX sudah berupa arsip terkompresi. Kalau ukurannya didominasi gambar, kompres gambar lewat tool kompres gambar lalu masukkan lagi ke slide.' },
    ],
  },

  // ---------------- DOKUMEN ----------------
  {
    slug: 'pdf-ke-word', title: 'PDF ke Word', short: 'PDF jadi DOCX yang bisa diedit',
    cat: 'dokumen', op: 'pdf-ke-word', accept: '.pdf', maxMB: 50, formats: 'PDF', tag: 'PDF → DOCX',
    desc: 'Ambil isi teks PDF jadi dokumen Word (DOCX) langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('DOCX')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Hasilnya paragraf dan judul berurutan; layout, tabel rumit, dan gambar tidak tersalin.',
      'Tidak ada OCR, jadi PDF hasil scan belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau butuh isi teks PDF dalam bentuk yang bisa diedit di Word, misalnya laporan atau artikel.',
      steps: [
        'Tarik file PDF ke kotak.',
        'Klik Konversi untuk mengambil isi teksnya.',
        'Unduh file DOCX hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah layout ikut sama?', a: 'Hasilnya fokus ke isi teks: paragraf dan judul berurutan. Tabel rumit dan gambar tidak tersalin, jadi tata letak bisa berbeda dari PDF asli.' },
      { q: 'PDF hasil scan bisa?', a: 'Belum. Tidak ada OCR, jadi PDF berupa gambar scan belum didukung.' },
    ],
  },
  {
    slug: 'word-ke-pdf', title: 'Word ke PDF', short: 'DOCX jadi PDF',
    cat: 'dokumen', op: 'docx-to-pdf', accept: '.docx', maxMB: 50, formats: 'DOCX', tag: 'DOCX → PDF',
    desc: 'Ubah dokumen Word (DOCX) jadi PDF langsung di browser, satu halaman per paragraf rapi. File tidak diunggah ke server.',
    opts: [fHasil('PDF')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Judul dan paragraf disalin berurutan; tabel dan gambar belum tersalin.',
      'Dokumen terproteksi password belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau dokumen Word harus dikirim sebagai PDF supaya tampilannya tidak berubah di perangkat lain.',
      steps: [
        'Tarik file DOCX ke kotak.',
        'Klik Konversi dan tunggu prosesnya.',
        'Unduh PDF hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah tata letak sama persis?', a: 'Tidak. Hasilnya PDF rapi berisi judul dan paragraf; tabel dan gambar belum tersalin. Untuk layout penuh, ekspor PDF langsung dari Word.' },
      { q: 'Dokumen besar bisa?', a: 'Bisa, asal ukurannya dalam batas per paket. Pemrosesannya tetap di browser.' },
    ],
  },
  {
    slug: 'pptx-ke-pdf', title: 'PPTX ke PDF', short: 'Slide PowerPoint jadi PDF',
    cat: 'presentasi', op: 'pptx-to-pdf', accept: '.pptx', maxMB: 50, formats: 'PPTX', tag: 'PPTX → PDF',
    desc: 'Ambil isi teks tiap slide PowerPoint jadi PDF langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('PDF')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Setiap slide jadi satu halaman berisi teksnya; gambar dan animasi belum tersalin.',
      'File terproteksi password belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau isi presentasi perlu dibagikan sebagai PDF ringan.',
      steps: [
        'Tarik file PPTX ke kotak.',
        'Klik Konversi dan tunggu prosesnya.',
        'Unduh PDF hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah gambar slide ikut?', a: 'Belum. Untuk saat ini yang tersalin teks tiap slide; gambar dan animasi di lewati.' },
      { q: 'Cara lain yang menjaga tampilan?', a: 'Ekspor PDF langsung dari PowerPoint lewat menu File, lalu gunakan tool PDF Konvertin untuk menggabung atau mengompresnya.' },
    ],
  },
  {
    slug: 'excel-ke-pdf', title: 'Excel ke PDF', short: 'XLSX jadi PDF',
    cat: 'spreadsheet', op: 'xlsx-to-pdf', accept: '.xlsx', maxMB: 50, formats: 'XLSX', tag: 'XLSX → PDF',
    desc: 'Ubah tabel Excel (XLSX) jadi PDF langsung di browser, satu halaman per lembar kerja. File tidak diunggah.',
    opts: [fHasil('PDF')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Isi sel jadi baris tabel; rumus dihitung sebagai nilai terakhir yang tersimpan.',
      'File terproteksi password belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau data tabel harus dikirim sebagai PDF, misalnya laporan atau rekap.',
      steps: [
        'Tarik file XLSX ke kotak.',
        'Klik Konversi dan tunggu prosesnya.',
        'Unduh PDF hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah tampilan kolom ikut sama?', a: 'Belum. Hasilnya tabel sederhana berisi nilai sel; format warna, grafik, dan merge sel tidak tersalin.' },
      { q: 'Beberapa sheet bagaimana?', a: 'Tiap lembar kerja jadi satu halaman PDF, sesuai urutan di dokumen aslinya.' },
    ],
  },
  {
    slug: 'pdf-ke-txt', title: 'PDF ke TXT', short: 'Ambil teks dari PDF',
    cat: 'pdf', op: 'pdf-text', accept: '.pdf', maxMB: 50, formats: 'PDF', tag: 'PDF → TXT',
    desc: 'Ambil teks dari PDF jadi file TXT langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('TXT')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Teks halaman ditarik berurutan; tata letak kolom tidak dipertahankan.',
      'Tidak ada OCR, jadi PDF hasil scan belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau butuh isi tulisan PDF untuk diproses ulang, dicari, atau dibaca di aplikasi teks.',
      steps: [
        'Tarik file PDF ke kotak.',
        'Klik Konversi untuk menarik teksnya.',
        'Unduh file TXT hasilnya.',
      ],
    },
    faqs: [
      { q: 'PDF hasil scan bisa?', a: 'Belum. Tidak ada OCR, jadi PDF berupa gambar scan belum didukung.' },
      { q: 'Urutan teks bisa kacau?', a: 'Untuk PDF berkolom atau bertabel, teks mungkin tidak berurutan sempurna karena PDF menyimpan posisi tiap teks, bukan struktur paragraf.' },
    ],
  },
  {
    slug: 'word-ke-txt', title: 'Word ke TXT', short: 'Ambil teks dari DOCX',
    cat: 'teks', op: 'docx-text', accept: '.docx', maxMB: 50, formats: 'DOCX', tag: 'DOCX → TXT',
    desc: 'Ambil teks dari dokumen Word (DOCX) jadi file TXT langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('TXT')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Hasilnya teks polos: judul, paragraf, dan isi tabel dalam urutan dokumen.',
      'Gambar, footer, dan tata letak tidak disalin.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau butuh isi tulisan dokumen Word tanpa formatnya: untuk diproses ulang, diindeks, atau dibaca di mana saja.',
      steps: [
        'Tarik file DOCX ke kotak.',
        'Klik Konversi untuk mengambil teksnya.',
        'Unduh file TXT hasilnya.',
      ],
    },
    faqs: [
      { q: 'Apakah format huruf ikut?', a: 'Tidak. Hasilnya teks polos tanpa format, seperti yang diminta file TXT.' },
      { q: 'Dokumen terproteksi password bisa?', a: 'Belum. Buka dokumennya di Word, lakukan buka proteksi, lalu simpan ulang tanpa password.' },
    ],
  },
  {
    slug: 'word-ke-markdown', title: 'Word ke Markdown', short: 'Ubah DOCX jadi Markdown',
    cat: 'dokumen', op: 'docx-md', accept: '.docx', maxMB: 50, formats: 'DOCX', tag: 'DOCX → MD',
    desc: 'Ubah dokumen Word (DOCX) jadi file Markdown langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('MD')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Judul dan daftar dipertahankan sebagai Markdown. Gambar tidak disalin.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau isi Word mau dipindah ke catatan, blog, atau repo yang pakai Markdown.',
      steps: [
        'Tarik file DOCX ke kotak.',
        'Klik Konversi.',
        'Unduh file MD hasilnya.',
      ],
    },
    faqs: [
      { q: 'Tabel ikut?', a: 'Tabel diubah jadi bentuk tabel Markdown jika bisa. Tabel yang rumit mungkin perlu dirapikan manual.' },
    ],
  },
  {
    slug: 'word-ke-odt', title: 'Word ke ODT', short: 'Ubah DOCX jadi ODT',
    cat: 'dokumen', op: 'docx-odt', accept: '.docx', maxMB: 50, formats: 'DOCX', tag: 'DOCX → ODT',
    desc: 'Ubah dokumen Word (DOCX) jadi file ODT (OpenDocument) langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('ODT')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Teks dan judul disalin. Gambar dan tata letak rumit tidak disalin.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau dokumen harus dibuka di LibreOffice atau aplikasi lain yang pakai format ODT.',
      steps: [
        'Tarik file DOCX ke kotak.',
        'Klik Konversi.',
        'Unduh file ODT hasilnya.',
      ],
    },
    faqs: [
      { q: 'Format asli ikut?', a: 'Tidak penuh. Teks dan judul ikut, gaya huruf kompleks dan gambar tidak.' },
    ],
  },
  {
    slug: 'powerpoint-ke-odp', title: 'PowerPoint ke ODP', short: 'Ubah PPTX jadi ODP',
    cat: 'presentasi', op: 'pptx-odp', accept: '.pptx', maxMB: 50, formats: 'PPTX', tag: 'PPTX → ODP',
    desc: 'Ubah presentasi PowerPoint (PPTX) jadi ODP (OpenDocument) langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('ODP')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Teks tiap slide disalin. Gambar dan animasi tidak disalin.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau presentasi harus dibuka di LibreOffice atau aplikasi lain yang pakai format ODP.',
      steps: [
        'Tarik file PPTX ke kotak.',
        'Klik Konversi.',
        'Unduh file ODP hasilnya.',
      ],
    },
    faqs: [
      { q: 'Desain slide ikut?', a: 'Tidak. Hanya teks tiap slide yang disalin ke slide baru yang polos.' },
    ],
  },
  {
    slug: 'powerpoint-ke-txt', title: 'PowerPoint ke TXT', short: 'Ambil teks dari PPTX',
    cat: 'presentasi', op: 'pptx-to-txt', accept: '.pptx', maxMB: 50, formats: 'PPTX', tag: 'PPTX → TXT',
    desc: 'Ambil teks tiap slide PowerPoint jadi file TXT langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('TXT')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Teks tiap slide disusun berurutan. Gambar tidak disalin.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau butuh isi tulisan slide tanpa tampilannya, misalnya untuk diedit ulang atau dicari.',
      steps: [
        'Tarik file PPTX ke kotak.',
        'Klik Konversi.',
        'Unduh file TXT hasilnya.',
      ],
    },
    faqs: [
      { q: 'Catatan pembicara ikut?', a: 'Belum dijamin. Fokus tool ini pada teks slide.' },
    ],
  },
  {
    slug: 'gabung-pdf', title: 'Gabung PDF', short: 'Satukan beberapa PDF jadi satu',
    cat: 'pdf', op: 'pdf-merge', batch: true, min: 2, accept: '.pdf', maxMB: 50, formats: 'PDF', tag: 'PDF',
    desc: 'Gabungkan beberapa file PDF jadi satu langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('PDF')],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Urutan halaman mengikuti urutan daftar; pakai tombol geser untuk mengatur.',
      'PDF terproteksi password belum didukung.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau beberapa PDF harus jadi satu: lampiran lamaran, laporan per bab, atau kwitansi yang berhamburan.',
      steps: [
        'Tarik dua file PDF atau lebih ke kotak, sampai 10 file.',
        'Atur urutannya dengan tombol geser kalau perlu.',
        'Klik Konversi, lalu unduh PDF gabungannya.',
      ],
    },
    faqs: [
      { q: 'Apakah kualitas halaman berubah?', a: 'Tidak. Halaman disalin apa adanya dari file asli, tanpa diproses ulang.' },
      { q: 'Kenapa PDF saya gagal dibaca?', a: 'Pastikan PDF-nya tidak terproteksi password dan tidak rusak. PDF hasil scan biasanya bisa digabung.' },
    ],
  },
  {
    slug: 'pisah-pdf', title: 'Pisah PDF', short: 'Ambil halaman tertentu atau pecah per halaman',
    cat: 'pdf', op: 'pdf-split', accept: '.pdf', maxMB: 50, formats: 'PDF', tag: 'PDF',
    desc: 'Ambil halaman tertentu dari PDF, atau pecah jadi satu file per halaman, langsung di browser. File tidak diunggah.',
    opts: [
      fHasil('PDF'),
      { key: 'mode', type: 'seg', label: 'Cara pisah', values: [{ v: 'range', label: 'Ambil halaman' }, { v: 'all', label: 'Semua halaman' }], def: 'range' },
      { key: 'pages', type: 'text', label: 'Halaman yang diambil', placeholder: 'contoh: 1-3, 5', hint: 'Angka dan rentang, dipisah koma.', hideIf: v => v.mode === 'all' },
    ],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Ambil halaman: hasilnya satu PDF berisi halaman yang kamu pilih.',
      'Semua halaman: hasilnya satu file per halaman, siap diunduh sebagai ZIP.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau hanya sebagian PDF yang dibutuhkan: menyerahkan halaman tertentu, memisahkan lampiran, atau membagi dokumen besar.',
      steps: [
        'Tarik file PDF ke kotak.',
        'Pilih cara pisah: ambil halaman tertentu, atau pecah semua per halaman.',
        'Klik Konversi, lalu unduh hasilnya.',
      ],
    },
    faqs: [
      { q: 'Kenapa hasilnya lebih dari satu file?', a: 'Mode "Semua halaman" menghasilkan satu file per halaman. Kalau mau satu file berisi beberapa halaman, pakai mode "Ambil halaman".' },
      { q: 'Bagaimana menulis pilihan halaman?', a: 'Pakai angka dan rentang dipisah koma, misalnya "1-3, 5" untuk halaman 1 sampai 3 dan halaman 5.' },
    ],
  },
  {
    slug: 'gambar-ke-pdf', title: 'Gambar ke PDF', short: 'JPG, PNG, WEBP, HEIC jadi satu PDF',
    cat: 'pdf', op: 'image-to-pdf', batch: true, min: 1, accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'PDF',
    desc: 'Satukan beberapa gambar jadi satu PDF, halaman A4 dengan margin atau ukuran asli. Diproses di browser.',
    opts: [
      fHasil('PDF'),
      { key: 'page', type: 'select', label: 'Ukuran halaman', values: [{ v: 'a4', label: 'A4, dengan margin' }, { v: 'asli', label: 'Ukuran asli gambar' }], def: 'a4' },
    ],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      'Urutan halaman mengikuti urutan gambar di daftar; pakai tombol geser untuk mengatur.',
      'WEBP dan HEIC dikonversi ke PNG di dalam PDF agar bisa disematkan.',
    ],
    guide: {
      intro: 'Pakai tool ini kalau gambar harus dikirim sebagai PDF: dokumen pendaftaran, KTP dan KK di satu halaman, atau portofolio singkat.',
      steps: [
        'Tarik gambar ke kotak, urutkan sesuai keinginan.',
        'Pilih ukuran halaman: A4 dengan margin, atau ukuran asli gambar.',
        'Klik Konversi, lalu unduh PDF-nya.',
      ],
    },
    faqs: [
      { q: 'Kenapa gambarnya tidak memenuhi halaman?', a: 'Gambar di-fit ke dalam halaman A4 dengan margin supaya tidak terpotong. Pakai "Ukuran asli gambar" kalau gambar harus penuh tanpa margin.' },
    ],
  },
];

// ---------------- TOOL BROWSER TAMBAHAN (data, kode, web, arsip, dll) ----------------
const TXT_NOTE = 'Diproses di browser. File tidak diunggah ke server.';
const txtTool = (slug, title, short, cat, op, accept, outLabel, maxMB = 20) => ({
  slug, title, short, cat, op, accept, maxMB,
  formats: (accept.startsWith('.md') ? 'MD' : accept.replace(/\./g, '').replace(/,/g, ', ').toUpperCase()),
  tag: `${(accept.split(',')[0] || '').replace('.', '').toUpperCase()} → ${outLabel}`,
  desc: `${short} langsung di browser. File tidak diunggah ke server.`,
  opts: [fHasil(outLabel)],
  notes: [TXT_NOTE],
  faqs: [{ q: 'Apakah file saya diunggah?', a: 'Tidak. Semua diproses di browser kamu, jadi privasi tetap aman.' }],
});

const REAL_TOOLS = [
  // ---- Web ----
  {
    ...txtTool('txt-ke-html', 'TXT ke HTML', 'Teks polos jadi halaman HTML', 'web', 'txt-to-html', '.txt', 'HTML'),
    notes: [TXT_NOTE, 'Setiap baris jadi paragraf HTML; tanda < dan > di-escape agar aman.'],
  },
  {
    ...txtTool('html-ke-txt', 'HTML ke TXT', 'Ambil teks dari halaman HTML', 'web', 'html-to-txt', '.html,.htm', 'TXT'),
    notes: [TXT_NOTE, 'Tanda HTML dibuang; teks paragraf, judul, dan daftar diambil berurutan.'],
  },
  {
    ...txtTool('html-ke-md', 'HTML ke Markdown', 'HTML jadi Markdown sederhana', 'web', 'html-to-md', '.html,.htm', 'MD'),
    notes: [TXT_NOTE, 'Judul, paragraf, daftar, tebal/miring, dan kode dikonversi. Tabel dan gambar belum didukung.'],
  },
  {
    ...txtTool('md-ke-html', 'MD ke HTML', 'Markdown jadi halaman HTML', 'web', 'md-to-html', '.md,.markdown', 'HTML'),
    notes: [TXT_NOTE, 'Judul, tebal/miring, kode, daftar, dan paragraf dikonversi. Tabel dan gambar belum didukung.'],
  },
  {
    ...txtTool('txt-ke-md', 'TXT ke MD', 'Teks jadi Markdown apa adanya', 'web', 'txt-to-md', '.txt', 'MD'),
    notes: [TXT_NOTE, 'Isi tersalin apa adanya; tambahkan # untuk judul atau ** untuk tebal bila perlu.'],
  },
  {
    ...txtTool('txt-ke-pdf', 'TXT ke PDF', 'Teks jadi PDF A4 rapi', 'web', 'txt-to-pdf', '.txt', 'PDF'),
    notes: [TXT_NOTE, 'Tiap baris jadi paragraf; otomatis pindah halaman. Karakter non-Latin belum didukung.'],
  },
  // ---- Data ----
  {
    ...txtTool('csv-ke-html', 'CSV ke HTML', 'Tabel CSV jadi tabel HTML', 'data', 'table-to-html', '.csv', 'HTML'),
    notes: [TXT_NOTE, 'Baris pertama CSV jadi header tabel.'],
  },
  {
    ...txtTool('json-ke-html', 'JSON ke HTML', 'Array JSON jadi tabel HTML', 'data', 'table-to-html', '.json', 'HTML'),
    notes: [TXT_NOTE, 'JSON harus berupa array berisi objek; kunci objek pertama jadi header tabel.'],
  },
  {
    ...txtTool('xlsx-ke-html', 'Excel ke HTML', 'Lembar pertama XLSX jadi tabel HTML', 'data', 'table-to-html', '.xlsx', 'HTML', 50),
    notes: [TXT_NOTE, 'Lembar kerja pertama diekspor jadi tabel HTML.'],
  },
  {
    ...txtTool('xlsx-ke-tsv', 'Excel ke TSV', 'Lembar pertama XLSX jadi TSV', 'data', 'xlsx-to-tsv', '.xlsx', 'TSV', 50),
    notes: [TXT_NOTE, 'Kolom dipisah karakter tab, cocok untuk tempel ke spreadsheet lain.'],
  },
  {
    ...txtTool('csv-ke-tsv', 'CSV ke TSV', 'Ubah pemisah koma jadi tab', 'data', 'csv-to-tsv', '.csv', 'TSV'),
    notes: [TXT_NOTE, 'Nilai yang memuat koma tetap dipisah dengan benar.'],
  },
  {
    ...txtTool('tsv-ke-csv', 'TSV ke CSV', 'Ubah pemisah tab jadi koma', 'data', 'tsv-to-csv', '.tsv,.txt', 'CSV'),
    notes: [TXT_NOTE, 'Nilai yang memuat koma diberi tanda kutip otomatis.'],
  },
  {
    ...txtTool('json-ke-jsonl', 'JSON ke JSONL', 'Array JSON jadi JSON per baris', 'data', 'json-to-jsonl', '.json', 'JSONL'),
    notes: [TXT_NOTE, 'Tiap elemen array jadi satu baris JSON, format umum untuk log dan pipeline data.'],
  },
  {
    ...txtTool('jsonl-ke-json', 'JSONL ke JSON', 'JSON per baris jadi array JSON', 'data', 'jsonl-to-json', '.jsonl,.ndjson', 'JSON'),
    notes: [TXT_NOTE, 'Baris kosong dilewati; baris yang gagal dibaca dilewati dan dihitung.'],
  },
  {
    ...txtTool('json-ke-xml', 'JSON ke XML', 'Array objek JSON jadi XML', 'data', 'json-to-xml', '.json', 'XML'),
    notes: [TXT_NOTE, 'Objek jadi elemen bersarang; array jadi elemen berulang.'],
  },
  {
    ...txtTool('xml-ke-json', 'XML ke JSON', 'Dokumen XML jadi JSON', 'data', 'xml-to-json', '.xml', 'JSON'),
    notes: [TXT_NOTE, 'Elemen bersarang jadi objek; elemen berulang jadi array. Atribut XML tidak disalin.'],
  },
  {
    ...txtTool('tsv-ke-json', 'TSV ke JSON', 'Tabel TSV jadi array JSON', 'data', 'tsv-to-json', '.tsv,.txt', 'JSON'),
    notes: [TXT_NOTE, 'Baris pertama dipakai sebagai kunci objek.'],
  },
  {
    ...txtTool('csv-ke-jsonl', 'CSV ke JSONL', 'Baris CSV jadi JSON per baris', 'data', 'csv-to-jsonl', '.csv', 'JSONL'),
    notes: [TXT_NOTE, 'Tiap baris CSV jadi satu objek JSON, format pipeline data.'],
  },
  {
    ...txtTool('jsonl-ke-csv', 'JSONL ke CSV', 'JSON per baris jadi tabel CSV', 'data', 'jsonl-to-csv', '.jsonl,.ndjson', 'CSV'),
    notes: [TXT_NOTE, 'Kunci objek pertama jadi header CSV.'],
  },
  {
    ...txtTool('csv-ke-pdf', 'CSV ke PDF', 'Tabel CSV jadi PDF', 'data', 'csv-to-pdf', '.csv', 'PDF', 50),
    notes: [TXT_NOTE, 'Baris CSV dicetak sebagai tabel PDF; maksimal 180 baris per lembar.'],
  },
  // ---- Kode ----
  {
    ...txtTool('format-json', 'Format JSON', 'Rapikan JSON (indentasi 2 spasi)', 'kode', 'format-json', '.json', 'JSON'),
    notes: [TXT_NOTE, 'JSON yang berantakan dirapikan dengan indentasi 2 spasi, tanpa mengubah isinya.'],
  },
  {
    ...txtTool('minify-json', 'Minify JSON', 'Ringkaskan JSON tanpa spasi', 'kode', 'minify-json', '.json', 'JSON', 50),
    notes: [TXT_NOTE, 'Spasi dan baris baru dibuang supaya file kecil. Isi JSON tidak berubah.'],
  },
  // ---- Subtitle ----
  {
    ...txtTool('srt-ke-vtt', 'SRT ke VTT', 'Subtitle SRT jadi WebVTT', 'subtitle', 'srt-to-vtt', '.srt', 'VTT'),
    notes: [TXT_NOTE, 'Format waktu SRT (koma) diubah jadi format WebVTT (titik). Cocok untuk pemutar web.'],
  },
  {
    ...txtTool('vtt-ke-srt', 'VTT ke SRT', 'Subtitle WebVTT jadi SRT', 'subtitle', 'vtt-to-srt', '.vtt', 'SRT'),
    notes: [TXT_NOTE, 'Baris pengatur posisi cue dibuang; nomor urut cue dibuat ulang.'],
  },
  {
    ...txtTool('ssa-ke-srt', 'SSA ke SRT', 'Subtitle SSA jadi SRT', 'subtitle', 'ass-to-srt', '.ssa', 'SRT'),
    notes: [TXT_NOTE, 'Baris Dialogue dibaca otomatis; tag gaya {…} dibuang.'],
  },
  {
    ...txtTool('ass-ke-srt', 'ASS ke SRT', 'Subtitle ASS jadi SRT', 'subtitle', 'ass-to-srt', '.ass', 'SRT'),
    notes: [TXT_NOTE, 'Baris Dialogue dibaca otomatis; tag gaya {…} dibuang.'],
  },
  {
    ...txtTool('sbv-ke-srt', 'SBV ke SRT', 'Subtitle YouTube SBV jadi SRT', 'subtitle', 'sbv-to-srt', '.sbv', 'SRT'),
    notes: [TXT_NOTE, 'Format waktu SBV (titik) diubah jadi format SRT (koma).'],
  },
  {
    ...txtTool('ssa-ke-vtt', 'SSA ke VTT', 'Subtitle SSA/ASS jadi WebVTT', 'subtitle', 'ass-to-vtt', '.ssa,.ass', 'VTT'),
    notes: [TXT_NOTE, 'Format waktu diubah jadi WebVTT; cocok untuk pemutar web.'],
  },
  {
    ...txtTool('ass-ke-vtt', 'ASS ke VTT', 'Subtitle ASS jadi WebVTT', 'subtitle', 'ass-to-vtt', '.ass', 'VTT'),
    notes: [TXT_NOTE, 'Format waktu diubah jadi WebVTT; cocok untuk pemutar web.'],
  },
  {
    ...txtTool('sbv-ke-vtt', 'SBV ke VTT', 'Subtitle YouTube SBV jadi WebVTT', 'subtitle', 'sbv-to-vtt', '.sbv', 'VTT'),
    notes: [TXT_NOTE, 'Format waktu SBV diubah jadi WebVTT; cocok untuk pemutar web.'],
  },
  // ---- E-book ----
  {
    ...txtTool('epub-ke-txt', 'EPUB ke TXT', 'Ambil teks dari e-book EPUB', 'ebook', 'epub-to-txt', '.epub', 'TXT', 50),
    notes: [TXT_NOTE, 'Bab diekstrak berurutan dari isi EPUB; gambar dan gaya tidak disalin.'],
  },
  // ---- Presentasi ----
  {
    ...txtTool('pptx-ke-txt', 'PPTX ke TXT', 'Ambil teks tiap slide', 'dokumen', 'pptx-to-txt', '.pptx', 'TXT', 50),
    notes: [TXT_NOTE, 'Teks tiap slide diambil berurutan, dipisah per slide. Gambar dan animasi tidak disalin.'],
  },
  {
    ...txtTool('odp-ke-txt', 'ODP ke TXT', 'Ambil teks dari presentasi ODP', 'presentasi', 'odp-to-txt', '.odp', 'TXT', 50),
    notes: [TXT_NOTE, 'Teks diambil berurutan dari dokumen LibreOffice Impress.'],
  },
  // ---- Arsip ----
  {
    slug: 'buka-zip', title: 'Buka ZIP', short: 'Ekstrak isi file ZIP',
    cat: 'arsip', op: 'unzip', accept: '.zip', maxMB: 100, formats: 'ZIP', tag: 'ZIP',
    desc: 'Ekstrak isi file ZIP langsung di browser, sampai 50 file per arsip. File tidak diunggah ke server.',
    opts: [fHasil('File asli')],
    notes: [
      TXT_NOTE,
      'Sampai 50 file pertama diekstrak; folder dibaca berurutan.',
      'ZIP terpassword dan format arsip lain (7z, RAR) belum didukung.',
    ],
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Arsip dibuka di browser kamu dan hasilnya bisa diunduh satu per satu atau sebagai ZIP.' },
      { q: 'Batas ukurannya?', a: 'Sampai 100 MB per arsip dan 50 file pertama per ekstraksi, agar browser tetap lancar.' },
    ],
  },
  {
    slug: 'gabung-zip', title: 'Gabung jadi ZIP', short: 'Satukan banyak file jadi ZIP',
    cat: 'arsip', op: 'to-zip', batch: true, min: 1, accept: IMG_ACCEPT + ',.pdf,.docx,.pptx,.xlsx,.txt,.csv,.json,.xml,.md,.mp3,.wav,.m4a,.ogg,.flac,.webp,.heic,.heif,.gif,.bmp,.svg,.html,.srt,.vtt', maxMB: 50, formats: 'Banyak format', tag: 'ZIP',
    desc: 'Satukan beberapa file jadi satu arsip ZIP langsung di browser. File tidak diunggah ke server.',
    opts: [fHasil('ZIP')],
    notes: [
      TXT_NOTE,
      'Sampai 10 file per arsip, campur format apa saja dari daftar yang didukung.',
      'Urutan file di ZIP mengikuti urutan daftar.',
    ],
    guide: {
      intro: 'Pakai tool ini untuk mengemas beberapa file jadi satu ZIP sebelum dikirim, tanpa aplikasi tambahan.',
      steps: ['Tarik file ke kotak.', 'Atur urutannya kalau perlu.', 'Klik Konversi, lalu unduh ZIP-nya.'],
    },
    faqs: [{ q: 'Apakah file saya diunggah?', a: 'Tidak. ZIP dibuat di browser kamu.' }],
  },
  // ---- Metadata ----
  {
    ...txtTool('info-gambar', 'Info gambar', 'Lihat ukuran, resolusi, dan jenis gambar', 'metadata', 'image-info', IMG_ACCEPT, 'TXT'),
    notes: [TXT_NOTE, 'Hasilnya laporan teks: dimensi, ukuran file, dan jenis gambar.'],
  },
  {
    ...txtTool('info-pdf', 'Info PDF', 'Lihat jumlah halaman dan info PDF', 'metadata', 'pdf-info', '.pdf', 'TXT', 50),
    notes: [TXT_NOTE, 'Hasilnya laporan teks: jumlah halaman, judul, dan penulis bila tersimpan di PDF.'],
  },
  {
    slug: 'hapus-metadata', title: 'Hapus metadata foto', short: 'Bersihkan EXIF dari gambar',
    cat: 'metadata', op: 'strip-metadata', accept: IMG_ACCEPT, maxMB: 20, formats: IMG_FORMATS, tag: 'EXIF',
    desc: 'Hapus data EXIF seperti lokasi GPS dan info kamera dari foto dengan menyimpan ulang gambar. Diproses di browser.',
    opts: [
      fFormat([{ v: 'jpg', label: 'JPG' }, { v: 'png', label: 'PNG' }, { v: 'webp', label: 'WEBP' }], 'jpg'),
      fQuality({ hideIf: v => v.format === 'png' }),
    ],
    notes: [
      TXT_NOTE,
      'Gambar disimpan ulang tanpa EXIF: lokasi GPS, model kamera, dan waktu jepit ikut hilang.',
      'Kualitas gambar bisa sedikit berubah karena disimpan ulang. Pilih PNG untuk tanpa kehilangan data.',
    ],
    guide: {
      intro: 'Pakai tool ini sebelum membagikan foto: hasilnya bebas dari lokasi dan info kamera yang tersimpan otomatis oleh ponsel.',
      steps: ['Tarik foto ke kotak.', 'Pilih format hasil.', 'Klik Konversi, lalu unduh foto bersihnya.'],
    },
    faqs: [{ q: 'Apakah kualitas turun?', a: 'Ke JPG/WEBP sedikit, tergantung slider kualitas. Ke PNG praktis tidak ada perubahan.' }],
  },
  // ---- Keamanan ----
  {
    slug: 'hash-file', title: 'Hash file', short: 'Sidik jari SHA-256 / SHA-1 file',
    cat: 'keamanan', op: 'file-hash', accept: IMG_ACCEPT + ',.pdf,.docx,.pptx,.xlsx,.txt,.csv,.json,.zip,.mp3,.wav,.m4a,.ogg,.flac', maxMB: 100, formats: 'Banyak format', tag: 'SHA-256',
    desc: 'Hitung hash SHA-256 atau SHA-1 dari file apa pun untuk memeriksa keasliannya. Diproses di browser.',
    opts: [
      { key: 'algo', type: 'select', label: 'Algoritma', values: [{ v: 'SHA-256', label: 'SHA-256' }, { v: 'SHA-1', label: 'SHA-1' }], def: 'SHA-256' },
    ],
    notes: [
      TXT_NOTE,
      'Hash yang sama berarti isi file identik bit demi bit.',
      'Bandingkan hash hasil unduhan dengan hash resmi untuk memastikan file tidak dimodifikasi.',
    ],
    guide: {
      intro: 'Pakai tool ini untuk memverifikasi file: hash yang cocok berarti file utuh dan tidak diubah.',
      steps: ['Tarik file ke kotak.', 'Pilih algoritma SHA-256 atau SHA-1.', 'Klik Konversi, lalu salin hash yang muncul.'],
    },
    faqs: [{ q: 'Apakah file saya diunggah?', a: 'Tidak. Perhitungan hash berjalan sepenuhnya di browser kamu.' }],
  },
  // ---- Model 3D ----
  {
    ...txtTool('stl-ke-obj', 'STL ke OBJ', 'Model STL jadi OBJ', 'tigaD', 'stl-to-obj', '.stl', 'OBJ', 100),
    notes: [TXT_NOTE, 'Verteks digabung dan indeks face dibuat ulang; normal dihitung ulang di aplikasi 3D.'],
  },
  {
    ...txtTool('obj-ke-stl', 'OBJ ke STL', 'Model OBJ jadi STL biner', 'tigaD', 'obj-to-stl', '.obj', 'STL', 100),
    notes: [TXT_NOTE, 'Face poligon dibagi jadi segitiga; STL biner kompatibel dengan slicer.'],
  },
];

// ---------------- FORMAT OTOMATIS ----------------
const IMG_OUT = [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WEBP']];
const AUDIO_OUT = [['mp3', 'MP3'], ['wav', 'WAV'], ['m4a', 'M4A'], ['ogg', 'OGG'], ['flac', 'FLAC'], ['aac', 'AAC'], ['opus', 'OPUS']];
const IMG_SRC = [['bmp', 'BMP'], ['gif', 'GIF'], ['svg', 'SVG'], ['avif', 'AVIF'], ['ico', 'ICO'], ['heic', 'HEIC'], ['png', 'PNG'], ['webp', 'WEBP'], ['jpg', 'JPG']];
const AUDIO_SRC = [['mp3', 'MP3'], ['wav', 'WAV'], ['m4a', 'M4A'], ['ogg', 'OGG'], ['flac', 'FLAC'], ['aac', 'AAC'], ['opus', 'OPUS'], ['webm', 'WEBM']];
const VIDEO_SRC_REAL = [['mp4', 'MP4'], ['mov', 'MOV'], ['webm', 'WEBM'], ['mkv', 'MKV'], ['m4v', 'M4V'], ['avi', 'AVI'], ['wmv', 'WMV'], ['ts', 'TS'], ['mpg', 'MPG'], ['3gp', '3GP'], ['flv', 'FLV'], ['mpeg', 'MPEG'], ['vob', 'VOB']];
const VIDEO_OUT_REAL = [['mp3', 'MP3'], ['wav', 'WAV'], ['m4a', 'M4A'], ['ogg', 'OGG'], ['flac', 'FLAC'], ['aac', 'AAC'], ['opus', 'OPUS']];
const VIDEO_TRANSCODE_OUT = [['mp4', 'MP4'], ['webm', 'WEBM'], ['avi', 'AVI'], ['mkv', 'MKV']];
const SKIP_SLUGS = new Set([
  'heic-ke-jpg', 'jpg-ke-png', 'png-ke-jpg', 'webp-ke-jpg', 'jpg-ke-webp',
  'wav-ke-mp3', 'm4a-ke-mp3', 'flac-ke-mp3',
]);
const EXTRA_SLUGS = new Set(ADDITIONAL_TOOLS.map(t => t.slug));

// Pasangan format yang aktif (di browser)
const GENERATED_TOOLS = [
  ...IMG_SRC.flatMap(s => IMG_OUT.map(t => imagePair(s, t))),
  ...AUDIO_SRC.flatMap(s => AUDIO_OUT.map(t => audioPair(s, t))),
  ...VIDEO_SRC_REAL.flatMap(s => VIDEO_OUT_REAL.map(t => videoAudioPair(s, t))),
  ...VIDEO_SRC_REAL.flatMap(s => VIDEO_TRANSCODE_OUT.map(t => videoVideoPair(s, t))),
].filter(Boolean);

// Pasangan format yang masih "Segera"
const PLANNED_PAIRS = [];
const P = (slug, fl, tl, cat) => {
  PLANNED_PAIRS.push({
    slug, title: `${fl} ke ${tl}`, short: `Ubah ${fl} jadi ${tl}`,
    cat, server: true, maxMB: 50, formats: fl.toUpperCase(), tag: `${fl.toUpperCase()} → ${tl.toUpperCase()}`,
    desc: `Ubah ${fl} menjadi ${tl}. Pemroses untuk tool ini sedang disiapkan dan akan diaktifkan pada pembaruan berikutnya.`,
    opts: [fHasil(tl.toUpperCase())],
    notes: ['Pemroses belum terhubung pada versi ini. Tool diaktifkan bertahap; tool sejenis lainnya sudah bisa dipakai sekarang.'],
    faqs: [{ q: 'Kapan aktif?', a: 'Sedang disiapkan. Sementara, gunakan tool sejenis yang sudah aktif atau simpan manual dari aplikasi sumber.' }],
  });
};
const PLANNED = (srcs, outs, cat) => srcs.flatMap(s => outs.map(t => (s[0] === t[0] ? null : P(`${s[0]}-ke-${t[0]}`, s[1], t[1], cat)))).filter(Boolean);

// Video: pasangan yang belum didukung mesin browser tetap "Segera"
PLANNED(
  [['mpeg', 'MPEG'], ['vob', 'VOB'], ['mob', 'MOB']],
  [['mp3', 'MP3'], ['wav', 'WAV'], ['m4a', 'M4A'], ['ogg', 'OGG'], ['flac', 'FLAC'], ['aac', 'AAC'], ['opus', 'OPUS']],
  'video',
);

// Gambar: RAW & fotografi (segera)
PLANNED(
  [['dng', 'DNG'], ['cr2', 'CR2'], ['cr3', 'CR3'], ['nef', 'NEF'], ['arw', 'ARW'], ['raf', 'RAF'], ['orf', 'ORF'], ['rw2', 'RW2'], ['erf', 'ERF'], ['srw', 'SRW'], ['x3f', 'X3F'], ['kdc', 'KDC']],
  [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WEBP'], ['tiff', 'TIFF']],
  'gambar',
);

// Desain & cetak (segera)
PLANNED(
  [['psd', 'PSD'], ['eps', 'EPS'], ['ai', 'AI'], ['skp', 'SKP'], ['dxf', 'DXF'], ['dwg', 'DWG'], ['indd', 'INDD'], ['pub', 'PUB']],
  [['jpg', 'JPG'], ['png', 'PNG'], ['pdf', 'PDF'], ['svg', 'SVG']],
  'desain',
);

// Model 3D (segera)
const TIGAD = [['stl', 'STL'], ['obj', 'OBJ'], ['fbx', 'FBX'], ['glb', 'GLB'], ['gltf', 'GLTF'], ['3ds', '3DS'], ['blend', 'BLEND'], ['usdz', 'USDZ']];
PLANNED(TIGAD, [['stl', 'STL'], ['obj', 'OBJ'], ['glb', 'GLB'], ['gltf', 'GLTF'], ['fbx', 'FBX'], ['step', 'STEP']], 'tigaD');

// Font (segera)
const FONT_F = [['ttf', 'TTF'], ['otf', 'OTF'], ['woff', 'WOFF'], ['woff2', 'WOFF2']];
PLANNED(FONT_F, FONT_F, 'font');

// Subtitle (segera)
const SUBS = [['srt', 'SRT'], ['vtt', 'VTT'], ['ssa', 'SSA'], ['ass', 'ASS'], ['sbv', 'SBV'], ['sub', 'SUB']];
PLANNED(SUBS, SUBS, 'subtitle');

// E-book (segera)
PLANNED(
  [['mobi', 'MOBI'], ['azw3', 'AZW3'], ['fb2', 'FB2'], ['epub', 'EPUB']],
  [['pdf', 'PDF'], ['txt', 'TXT'], ['docx', 'DOCX'], ['html', 'HTML']],
  'ebook',
);
PLANNED([['pdf', 'PDF']], [['epub', 'EPUB'], ['mobi', 'MOBI'], ['azw3', 'AZW3']], 'ebook');

// Peta & GPS (segera)
PLANNED([['gpx', 'GPX'], ['kml', 'KML'], ['geojson', 'GEOJSON']], [['gpx', 'GPX'], ['kml', 'KML'], ['geojson', 'GEOJSON'], ['csv', 'CSV']], 'geo');
PLANNED([['csv', 'CSV'], ['shp', 'SHP (ZIP)']], [['geojson', 'GEOJSON'], ['gpx', 'GPX']], 'geo');

// Database (segera)
[
  ['sql-ke-csv', 'SQL', 'CSV'], ['sql-ke-json', 'SQL', 'JSON'], ['sqlite-ke-sql', 'SQLITE', 'SQL'],
  ['sqlite-ke-csv', 'SQLITE', 'CSV'], ['dbf-ke-csv', 'DBF', 'CSV'], ['mdb-ke-csv', 'MDB', 'CSV'],
  ['sql-ke-xlsx', 'SQL', 'XLSX'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'database'));

// Konfigurasi (segera)
[
  ['yaml-ke-json', 'YAML', 'JSON'], ['json-ke-yaml', 'JSON', 'YAML'], ['toml-ke-json', 'TOML', 'JSON'],
  ['json-ke-toml', 'JSON', 'TOML'], ['ini-ke-json', 'INI', 'JSON'], ['env-ke-json', 'ENV', 'JSON'],
  ['xml-ke-yaml', 'XML', 'YAML'], ['csv-ke-yaml', 'CSV', 'YAML'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'kode'));

// Arsip (segera)
[
  'buka-7z', 'buka-rar', 'buka-tar', 'buka-gz', 'buka-bz2', 'buka-xz',
].forEach(slug => P(slug, slug.replace('buka-', '').toUpperCase(), 'ZIP diekstrak', 'arsip'));
[
  ['bikin-7z', 'File apa saja', '7Z'], ['bikin-rar', 'File apa saja', 'RAR'], ['bikin-tar', 'File apa saja', 'TAR'],
  ['kompres-gz', 'File apa saja', 'GZ'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'arsip'));

// Web & publikasi (segera)
[
  ['rtf-ke-html', 'RTF', 'HTML'], ['odt-ke-html', 'ODT', 'HTML'], ['docx-ke-html', 'DOCX', 'HTML'],
  ['doc-ke-html', 'DOC', 'HTML'], ['html-ke-docx', 'HTML', 'DOCX'], ['pdf-ke-md', 'PDF', 'MD'],
  ['epub-ke-html', 'EPUB', 'HTML'], ['html-ke-epub', 'HTML', 'EPUB'], ['md-ke-epub', 'MD', 'EPUB'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'web'));

// Data teknis (segera)
[
  ['csv-ke-parquet', 'CSV', 'PARQUET'], ['json-ke-parquet', 'JSON', 'PARQUET'], ['xlsx-ke-parquet', 'XLSX', 'PARQUET'],
  ['csv-ke-avro', 'CSV', 'AVRO'], ['json-ke-avro', 'JSON', 'AVRO'], ['json-ke-orc', 'JSON', 'ORC'],
  ['json-ke-geojson', 'JSON', 'GEOJSON'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'data'));

// Dokumen tambahan (segera)
[
  ['doc-ke-txt', 'DOC', 'TXT'], ['pages-ke-docx', 'PAGES', 'DOCX'], ['pages-ke-txt', 'PAGES', 'TXT'],
  ['pages-ke-doc', 'PAGES', 'DOC'], ['txt-ke-rtf', 'TXT', 'RTF'], ['md-ke-rtf', 'MD', 'RTF'],
  ['md-ke-odt', 'MD', 'ODT'], ['txt-ke-odt', 'TXT', 'ODT'], ['rtf-ke-txt', 'RTF', 'TXT'],
  ['mp3-ke-midi', 'MP3', 'MIDI'], ['midi-ke-mp3', 'MIDI', 'MP3'], ['mid-ke-mp3', 'MID', 'MP3'],
  ['amr-ke-mp3', 'AMR', 'MP3'], ['m4r-ke-mp3', 'M4R', 'MP3'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'dokumen'));

// Presentasi tambahan (segera)
[
  ['odp-ke-pdf', 'ODP', 'PDF'], ['ppt-ke-pdf', 'PPT', 'PDF'], ['pptx-ke-mp3', 'PPTX', 'MP3'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'presentasi'));

// Keamanan dokumen (segera)
[
  ['proteksi-pdf', 'PDF', 'PDF terproteksi'], ['buka-proteksi-pdf', 'PDF', 'PDF bebas proteksi'],
  ['kunci-zip', 'File apa saja', 'ZIP terpassword'], ['tanda-tangan-pdf', 'PDF', 'PDF bertanda tangan'],
].forEach(([slug, fl, tl]) => P(slug, fl, tl, 'keamanan'));

// Susun katalog setelah semua entri selesai diinisialisasi.
// Duplikat slug dibuang: definisi yang muncul lebih dulu (yang aktif) yang menang.
const seen = new Set();
const activated = new Map(BROWSER_ACTIVATIONS.map(tool => [tool.slug, tool]));
export const TOOLS = [...BASE_TOOLS, ...REAL_TOOLS, ...GENERATED_TOOLS, ...ADDITIONAL_TOOLS, ...PLANNED_PAIRS]
  .filter(t => (seen.has(t.slug) ? false : (seen.add(t.slug), true)))
  .map(tool => tool.server && activated.has(tool.slug) ? activated.get(tool.slug) : tool.server ? { maxMB: 50, formats: tool.title.split(' ke ')[0], tag: tool.title.replace(' ke ', ' → '), ...tool, accept: tool.accept || `.${tool.slug.split('-ke-')[0]}` } : tool);
export const TOOL_BY_SLUG = Object.fromEntries(TOOLS.map(t => [t.slug, t]));

function imagePair([from, fl], [to, tl]) {
  const slug = `${from}-ke-${to}`;
  if (from === to || SKIP_SLUGS.has(slug)) return null;
  return {
    slug, title: `${fl} ke ${tl}`, short: `Ubah ${fl} jadi ${tl}`,
    cat: 'gambar', op: 'image-convert', accept: `.${from}`, maxMB: 20, formats: fl.toUpperCase(), tag: `${fl.toUpperCase()} → ${tl.toUpperCase()}`,
    desc: `Ubah ${fl} jadi ${tl} langsung di browser. File tidak diunggah ke server.`,
    opts: [fHasil(tl.toUpperCase()), ...(to === 'png' ? [] : [fQuality()])],
    notes: [
      'Diproses di browser. File tidak diunggah ke server.',
      to === 'png' ? 'PNG tanpa kehilangan data; ukurannya bisa lebih besar dari sumber.' : 'Geser kualitas untuk menyeimbangkan ukuran file dan ketajaman.',
      from === 'svg' ? 'SVG dirender pada ukuran aslinya, lalu disimpan sebagai gambar bitmap.' : (from === 'gif' ? 'GIF animasi memakai frame pertamanya.' : 'Bagian transparan diberi latar putih saat tujuannya JPG.'),
    ],
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Semua diproses di browser kamu, jadi privasi tetap aman.' },
      { q: 'Berapa banyak file sekaligus?', a: 'Sampai 10 file sekaligus, lalu unduh satu per satu atau semuanya sebagai ZIP.' },
    ],
  };
}

function audioPair([from, fl], [to, tl]) {
  const slug = `${from}-ke-${to}`;
  if (from === to || SKIP_SLUGS.has(slug)) return null;
  const lossless = to === 'wav' || to === 'flac';
  return {
    slug, title: `${fl} ke ${tl}`, short: `Ubah ${fl} jadi ${tl}`,
    cat: 'audio', op: 'audio-convert', accept: `.${from}`, maxMB: 50, formats: fl.toUpperCase(), tag: `${fl.toUpperCase()} → ${tl.toUpperCase()}`,
    desc: `Ubah ${fl} jadi ${tl} langsung di browser. Bisa dipotong sekalian. File tidak diunggah ke server.`,
    opts: [
      fHasil(tl.toUpperCase()),
      fBitrate(lossless ? () => true : undefined),
      { key: 'ts', type: 'number', label: 'Potong dari detik (opsional)', min: 0, step: 1, placeholder: '0' },
      { key: 'te', type: 'number', label: 'Sampai detik (opsional)', min: 1, step: 1, placeholder: 'akhir' },
    ],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      lossless ? `${tl.toUpperCase()} tanpa kehilangan data, jadi bitrate tidak dipakai.` : 'Pilih bitrate: 128 kecil, 192 seimbang, 320 paling bagus.',
      'File besar butuh waktu lebih lama; biarkan tab terbuka sampai selesai.',
    ],
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Audio diproses di browser kamu setelah mesin konversinya dimuat.' },
      { q: 'Apakah kualitas turun?', a: lossless ? 'Tidak. WAV dan FLAC menyimpan tanpa kehilangan data.' : 'Ada konversi ulang, tapi pada 192 kbps ke atas perbedaannya jarang terdengar untuk dengar sehari-hari.' },
    ],
  };
}

function videoAudioPair([from, fl], [to, tl]) {
  const slug = `${from}-ke-${to}`;
  if (from === to) return null;
  const lossless = to === 'wav';
  return {
    slug, title: `${fl} ke ${tl}`, short: `Ambil audio dari video ${fl}`,
    cat: 'video', op: 'video-audio', accept: `.${from}`, maxMB: 100, formats: fl.toUpperCase(), tag: `${fl.toUpperCase()} → ${tl.toUpperCase()}`,
    desc: `Ambil jalur audio dari video ${fl} dan simpan sebagai ${tl} langsung di browser. File tidak diunggah ke server.`,
    opts: [
      fHasil(tl.toUpperCase()),
      ...(to === 'mp3' ? [] : [fFormat([{ v: to, label: tl }], to)]),
      fBitrate(lossless ? () => true : undefined),
    ],
    notes: [
      'Diproses di browser setelah mesin audio (sekitar 30 MB) dimuat sekali.',
      lossless ? 'WAV tanpa kehilangan data, jadi bitrate tidak dipakai.' : 'Pilih bitrate: 128 kecil, 192 seimbang, 320 paling bagus.',
      'Video besar butuh waktu lebih lama; biarkan tab terbuka sampai selesai.',
    ],
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Video diproses di browser kamu setelah mesin konversinya dimuat.' },
      { q: 'Video tanpa audio bagaimana?', a: 'Tidak bisa dikonversi. Tool ini menyalin jalur audionya saja, bukan gambarnya.' },
    ],
  };
}

function videoVideoPair([from, fl], [to, tl]) {
  const slug = `${from}-ke-${to}`;
  if (from === to) return null;
  return {
    slug, title: `${fl} ke ${tl}`, short: `Ubah video ${fl} jadi ${tl}`,
    cat: 'video', op: 'video-convert', accept: `.${from}`, maxMB: 100, formats: fl.toUpperCase(), tag: `${fl.toUpperCase()} → ${tl.toUpperCase()}`,
    desc: `Ubah video ${fl} jadi ${tl} langsung di browser, tanpa diunggah ke server.`,
    opts: [
      fHasil(tl.toUpperCase()),
      fFormat([{ v: to, label: tl }], to),
      fBitrate(),
    ],
    notes: [
      'Diproses di browser setelah mesin media (sekitar 30 MB) dimuat sekali.',
      'Resolusi asli dipertahankan; hasil dioptimalkan agar kompatibel dengan pemutar umum.',
      'Meng-encode ulang video butuh waktu; file besar bisa beberapa menit. Biarkan tab terbuka.',
    ],
    faqs: [
      { q: 'Apakah file saya diunggah?', a: 'Tidak. Video diproses di browser kamu setelah mesin konversinya dimuat.' },
      { q: 'Kenapa prosesnya lama?', a: 'Meng-encode ulang video adalah kerja berat. Tab yang terbuka akan menampilkan progresnya.' },
    ],
  };
}