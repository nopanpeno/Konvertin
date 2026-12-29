# Konvertin

Konverter file serbaguna. Sebagian besar tool jalan di browser, jadi file tidak dikirim ke server.

Status: **355 tool** terdaftar. Semua 355 jalan di browser, tidak ada yang memakai server. Daftar lengkapnya ada di `scripts/tools.json`.

| Kategori | Total | Di browser | Server |
|----------|------:|-----------:|-------:|
| Audio | 134 | 134 | 0 |
| Video | 48 | 48 | 0 |
| Gambar | 27 | 27 | 0 |
| Dokumen | 38 | 38 | 0 |
| Spreadsheet | 13 | 13 | 0 |
| Data | 21 | 21 | 0 |
| Subtitle | 20 | 20 | 0 |
| Geo | 11 | 11 | 0 |
| E-book | 11 | 11 | 0 |
| Kompres | 5 | 5 | 0 |
| Presentasi | 5 | 5 | 0 |
| Arsip | 6 | 6 | 0 |
| Metadata | 3 | 3 | 0 |
| 3D | 12 | 12 | 0 |
| Keamanan | 1 | 1 | 0 |
| **Total** | **355** | **355** | **0** |

## Browser atau server
- **Browser (355 tool):** file dibaca dan diproses di perangkatmu. File tidak diunggah ke server Konvertin. Mesin audio dan video (ffmpeg.wasm), dan pemroses model 3D STL, OBJ, GLB, GLTF di browser dan upscaler gambar dimuat dari situs ini sendiri (`vendor/`).
- Tidak ada tool yang memakai server. Akun dan riwayat (opsional) memakai Supabase, bukan file.
- Jika `FFMPEG_CORE_BASE` diisi saat build, mesin audio diambil dari host itu, dan halaman privasi menyebutnya.

## Struktur
- `frontend/`: situs statis (HTML/CSS/JS polos). Halaman HTML dibuat dari `scripts/tools.json` dan `scripts/guides.json` oleh `scripts/build.mjs`. Logika konversi browser ada di `frontend/js/app.js`, gaya di `frontend/css/style.css`.
- `frontend/vendor/`: library yang disalin ke repo dan dimuat dari situs ini (tanpa CDN secara default), termasuk ffmpeg (audio/video), pemroses 3D, Supabase JS, heic2any, JSZip, pdf.js/pdf-lib, SheetJS, js-yaml, smol-toml, dan upscaler. Lisensi tersedia untuk library di file `*.LICENSE*`.
- `scripts/`: `tools.json` (daftar tool; `side` menentukan browser atau server), `guides.json` (panduan), `build.mjs` (pembangun halaman).
- `supabase/`: skema database, RLS, job retensi, dan Edge Functions untuk pembayaran Midtrans.

## Ubah atau tambah tool
Edit `scripts/tools.json`, lalu build ulang dan commit hasilnya di `frontend/`:
```bash
npm run build:static  # situs statis; akun Supabase aktif jika SUPABASE_URL dan SUPABASE_KEY diisi
# env lain: ADS=1  SITE_URL=https://domain-asli  EMAIL=kontak@domain  GTM_ID=GTM-XXXX
```

Tool browser baru: tambah entri di `scripts/tools.json` dengan `"side": "browser"`, lalu tulis operasinya di `frontend/js/app.js` dengan nama `op` yang sama.

Sebelum membuka PR, jalankan `npm run check` (memeriksa daftar tool dan angka di README) dan `npm test` (tes logika Midtrans). Keduanya juga jalan di `pr-check.yml`.

Jangan menjalankan build di dalam folder repo untuk eksperimen. Salin repo dulu ke folder sementara, karena build menulis ulang seluruh `frontend/`.

Workflow `.github/workflows/pages.yml` membangun situs statis dari `main` dan memublikasikannya ke GitHub Pages. Akun opsional lewat Supabase dijelaskan di bagian **Akun di GitHub Pages (Supabase)**.

## Kompres DOCX/PPTX: apa yang berubah
Kompres DOCX dan PPTX jalan di browser (`kompres-word`, `kompres-pptx`). Hanya gambar JPG dan PNG di `word/media/` dan `ppt/media/` yang diperkecil. Format dan nama file tetap, jadi relasi dokumen tidak putus. PNG tetap transparan, tetapi metadata EXIF pada JPG ikut hilang karena gambar ditulis ulang lewat canvas. Sisi terpanjang dibatasi 2400 / 1600 / 1024 px untuk level ringan / sedang / maksimal, dengan kualitas JPEG 80 / 60 / 40. Gambar yang hasilnya tidak lebih kecil dibiarkan. Teks, tabel, video, audio, dan file lain di dalam paket tidak disentuh, jadi dokumen tanpa gambar atau PPTX yang besar karena video hampir tidak berkurang. XLSX belum didukung.

## Kompres PDF: apa yang berubah
Kompres PDF jalan di browser (`kompres-pdf`). Gambar di dalam PDF yang berformat JPEG, Flate (RGB atau abu-abu), dan PNG tanpa transparansi diturunkan ke dpi target (150 / 120 / 90 untuk level ringan / sedang / maksimal), lalu ditulis ulang sebagai JPEG dengan kualitas 80 / 60 / 40. Gambar dengan transparansi (SMask), CMYK, atau Indexed dibiarkan. Teks dan tautan tidak diubah, jadi tetap bisa dipilih. Gambar hanya diganti kalau hasilnya lebih kecil. Kalau total hasil tidak lebih kecil, file asli dikembalikan.

## Word ke PDF: apa yang berubah
Word ke PDF jalan di browser (`word-ke-pdf`). Renderer membaca paragraf, gaya dasar (tebal, miring, judul Heading dan Title), daftar, tabel dengan lebar kolom dari dokumen, dan gambar JPG atau PNG. Font yang dipakai Helvetica atau Times, jadi tampilan bisa sedikit berbeda dari Word. Header, footer, catatan kaki, bagan, dan teks kotak tidak ikut. Karakter di luar huruf Latin diganti `?`.

## PPTX ke PDF: apa yang berubah
PPTX ke PDF jalan di browser (`pptx-ke-pdf`). Setiap slide jadi satu halaman dengan ukuran yang sama seperti slide asli. Renderer membaca bentuk persegi dan elips, teks dengan gaya dan perataan, daftar bullet dan bernomor, gambar PNG, JPG, GIF, atau BMP, tabel, dan grup bentuk. Warna tema, latar slide, dan layout serta master ikut dibaca. Animasi, transisi, video, audio, dan catatan presenter tidak ikut. Bagan dan SmartArt diganti label `[bagan]` atau `[diagram]`. Font diganti Helvetica atau Times, jadi tampilan bisa sedikit berbeda dari PowerPoint.

## Akun di GitHub Pages (Supabase)

Mode ini menyediakan akun opsional untuk login dan menyimpan riwayat tool browser. File yang diproses tetap berada di browser; Supabase menyimpan data akun dan metadata riwayat, bukan file.

1. Jalankan isi `supabase/schema.sql` di SQL Editor project Supabase. Tabel `riwayat` mengaktifkan Row Level Security (RLS), membatasi baca, tambah, serta hapus ke baris milik pengguna yang sedang login, membatasi panjang nama tool, dan menetapkan waktu pencatatan dari database.
2. Aktifkan **Cron** (`pg_cron`) di Supabase, lalu jalankan `supabase/retention.sql` di SQL Editor. Script ini menjadwalkan penghapusan riwayat yang lebih lama dari 365 hari setiap hari. Periksa job dan hasil eksekusinya di dashboard Supabase.
3. Di GitHub, buka **Settings → Secrets and variables → Actions → Variables**, lalu atur:
   - `KONVERTIN_SUPABASE_URL`: URL project Supabase, misalnya `https://xxxx.supabase.co`.
   - `KONVERTIN_SUPABASE_KEY`: publishable key atau anon key project. Key ini memang dipakai di frontend; jangan gunakan `service_role` atau secret key.
   - `KONVERTIN_SUPABASE_GOOGLE`: opsional, isi `1` untuk menampilkan tombol Google. Konfigurasikan provider Google dan URL redirect di Supabase Auth.
4. Pastikan **Site URL** dan daftar **Redirect URLs** di Supabase Auth mengizinkan alamat situs GitHub Pages, termasuk halaman `akun.html`.
5. Jalankan workflow **Pages** di tab **Actions**. Workflow membangun halaman akun, profil, dan riwayat jika URL serta key Supabase tersedia. Jika variabelnya kosong, halaman tetap tanpa UI akun.
6. Login email/password dan Google (jika diaktifkan), profil dasar, serta riwayat konversi browser tersedia dalam mode ini. Mode ini tidak menyediakan dashboard admin. Paket dan pembayaran Midtrans tersedia setelah bagian **Langganan Midtrans** di bawah diikuti.

### Langganan Midtrans (mode Supabase)

Pembayaran berjalan lewat Supabase Edge Functions, tanpa server sendiri. Tabel `plans`, `subscriptions`, dan `payments` memakai RLS. Browser hanya membaca datanya sendiri dan tidak bisa menulis ke tabel billing. Langganan aktif membuka batas konversi, lihat **Batas paket gratis**.

1. Jalankan `supabase/billing.sql` di SQL Editor setelah `schema.sql`. Harga awal di file itu adalah **placeholder**. Ganti sebelum dipakai, atau ubah lewat tabel `plans`.
2. Di GitHub, buka **Settings → Secrets and variables → Actions**:
   - Secrets: `SUPABASE_ACCESS_TOKEN` (token akun Supabase), `SUPABASE_PROJECT_REF` (bagian `xxxx` dari URL project), dan `MIDTRANS_SERVER_KEY` (server key Sandbox, bukan client key).
   - Variables: `KONVERTIN_SITE_URL` (alamat situs Pages, dipakai untuk kembali setelah bayar), dan `KONVERTIN_MIDTRANS_IS_PRODUCTION` (isi `0` untuk Sandbox).
3. Jalankan workflow **Deploy Supabase functions** lewat **Actions → Run workflow**. Workflow ini mengatur secrets fungsi lalu men-deploy `create-checkout` dan `midtrans-webhook`.
4. Di dashboard Midtrans Sandbox, isi **Payment Notification URL** dengan `https://<project-ref>.supabase.co/functions/v1/midtrans-webhook`.
5. Coba bayar lewat simulator Sandbox. Status di tabel `payments` berubah ke `paid`, dan `subscriptions` menjadi `active`.

Webhook menolak notifikasi dengan signature atau nominal yang tidak cocok. Notifikasi yang datang dua kali tidak memperpanjang langganan dua kali.

Setiap akun hanya boleh punya 3 pesanan yang belum dibayar dalam 1 jam. Lebih dari itu, `create-checkout` menolak dengan status 429.

Riwayat hanya berisi nama tool dan waktu konversi; job retensi menghapus data setelah 365 hari. Supabase key yang dipublikasikan harus berupa publishable/anon key, dan keamanan akses baris bergantung pada RLS.

## Batas paket gratis

Batas ini ditegakkan oleh aplikasi di browser, bukan oleh server. File diproses di perangkat, jadi server tidak melihat konversinya, dan siapa pun yang mengubah kode di browser bisa melewatinya. Batas ini mencegah pemakaian biasa, bukan penyalahgunaan yang disengaja.

| Batas | Gratis | Langganan aktif |
|---|---|---|
| Konversi per hari | 20 | Tanpa batas |
| Ukuran per file | 10 sampai 100 MB, sesuai tool (lihat `maxMB` di `scripts/tools.json`) | Tanpa batas |
| Durasi audio dan video | 10 menit | Tanpa batas |
| File per sekali proses | 10 | 10 |

- Konversi harian dihitung per klik Konversi. Tamu dihitung di `localStorage` browser, jadi hitungannya hilang kalau data situs dihapus. Pengguna yang login dihitung dari tabel `riwayat`.
- Kalau pengecekan batas gagal karena koneksi, konversi tetap diizinkan supaya pengguna tidak terkunci. Artinya batas bisa terlewat saat koneksi bermasalah.

## Sebelum rilis (TODO)
- Kontak: email di halaman privasi dan kontak diambil dari env `EMAIL`. Kalau kosong, dipakai `novankaresa@students.amikom.ac.id`. Isi `SITE_URL` untuk sitemap, lalu build ulang.
- Tes otomatis: `npm run check` dan `npm test` jalan di setiap PR. Keduanya hanya memeriksa daftar tool, angka README, dan logika Midtrans. Tes konversi tool browser belum ada; pengujian sejauh ini manual dengan Playwright (Chromium). Prioritas: audio (D) dan HEIC (B2).
- SheetJS di `frontend/vendor/` masih 0.18.5, yang punya celah keamanan yang sudah diperbaiki di versi lebih baru. Upgrade, lalu tes ulang tool xlsx dan csv.
- Uji beban, Sentry, wireframe/warna aksen final.
- Iklan hanya di Fase 4 (slot `ad-slot` sudah ada di template, aktif dengan `ADS=1`).
