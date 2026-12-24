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
- Tidak ada tool yang memakai server lagi. File diproses di browser. Backend FastAPI masih ada di repo, tetapi tidak dipakai tool mana pun.
- Jika `FFMPEG_CORE_BASE` diisi saat build, mesin audio diambil dari host itu, dan halaman privasi menyebutnya.

## Struktur
- `frontend/`: situs statis (HTML/CSS/JS polos). Halaman HTML dibuat dari `scripts/tools.json` dan `scripts/guides.json` oleh `scripts/build.mjs`. Logika konversi browser ada di `frontend/js/app.js`, gaya di `frontend/css/style.css`.
- `frontend/vendor/`: library yang disalin ke repo dan dimuat dari situs ini (tanpa CDN secara default), termasuk ffmpeg (audio/video), pemroses 3D, Supabase JS, heic2any, JSZip, pdf.js/pdf-lib, SheetJS, js-yaml, smol-toml, dan upscaler. Lisensi tersedia untuk library di file `*.LICENSE*`.
- `scripts/`: `tools.json` (daftar tool; `side` menentukan browser atau server), `guides.json` (panduan), `build.mjs` (pembangun halaman).
- `backend/app/`: FastAPI. `validation.py` (magic bytes, anti zip-bomb), `converters.py` (proses terpisah, timeout 120 dtk; kompres DOCX/PPTX memakai Pillow), `jobs.py` (SQLite + thread pool, hapus otomatis 1 jam), `ratelimit.py`.
- `docker-compose.yml`: satu wadah API yang juga menyajikan `frontend/`.

## Ubah atau tambah tool
Edit `scripts/tools.json`, lalu build ulang dan commit hasilnya di `frontend/`:
```bash
npm run build         # tool server aktif, API satu origin (dipakai backend)
npm run build:static  # situs statis; tool server aktif jika API_BASE diisi
# env lain: API_BASE=https://api.contoh.id  ADS=1  SITE_URL=https://domain-asli  EMAIL=kontak@domain
```

Tool browser baru: tambah entri di `scripts/tools.json` dengan `"side": "browser"`, lalu tulis operasinya di `frontend/js/app.js` dengan nama `op` yang sama.

Build di atas mendukung Windows dan macOS/Linux. Untuk memakai URL backend lokal yang berbeda, jalankan `API_BASE=http://localhost:8000 npm run build:static` di macOS/Linux atau `$env:API_BASE='http://localhost:8000'; npm.cmd run build:static` di PowerShell.

## Aktifkan semua konversi di komputer lokal
API backend punya 17 jenis konversi dokumen dan Office (`GET /api/conversions`): PDF ke Word/TXT, DOCX ke PDF/ODT/Markdown/TXT, TXT ke DOCX, PPTX ke PDF/ODP/TXT, XLSX ke PDF/ODS/CSV, CSV ke XLSX, dan kompres PDF/DOCX/PPTX. Di UI, hanya tool bertanda server di `scripts/tools.json` yang memanggil API; tool browser tidak mengirim file ke backend. LibreOffice (`soffice`) diperlukan untuk konversi PDF dan OpenDocument; ekstraksi teks dan CSV/XLSX menggunakan kode serta paket Python di `backend/requirements.txt`.

Cara yang paling konsisten jika Docker tersedia:
```bash
docker compose up --build
# Buka http://localhost:8000
```

Tanpa Docker, pasang Python dan LibreOffice, lalu jalankan dari PowerShell:
```bash
winget install --id TheDocumentFoundation.LibreOffice -e
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
# Buka http://localhost:8000
```
`npm run build` membuat halaman dengan API satu origin (`/`); FastAPI lokal menyajikan frontend sekaligus API. Backend mencari LibreOffice di PATH atau lokasi instalasi Windows standar. `pdftotext` opsional karena ekstraksi teks PDF punya fallback Python. `python -m pytest -q backend/tests` menjalankan tes backend, termasuk format tambahan DOCX, XLSX/CSV, PPTX, dan PDF.

Batas lokal default adalah 25 MB per dokumen, 200 halaman PDF, dan waktu proses yang dibatasi. Jika mesinmu mampu memproses file lebih besar, naikkan `KONVERTIN_MAX_DOC_MB`, `KONVERTIN_MAX_PDF_PAGES`, atau `KONVERTIN_JOB_TIMEOUT_SEC` di environment sebelum menyalakan backend. Memproses file tanpa batas tidak aman atau realistis: kebutuhan RAM/waktu bergantung pada isi file dan kapasitas komputer.

Workflow `.github/workflows/pages.yml` membangun situs statis dari `main`. GitHub Pages juga dapat mengaktifkan akun opsional lewat Supabase; lihat bagian **Akun di GitHub Pages (Supabase)**. UI akun FastAPI lama hanya untuk mode akun backend dan berbeda dari mode Supabase.

## Aktifkan tool server di GitHub Pages
GitHub Pages hanya menyajikan file statis; ia tidak bisa menjalankan API Python. Repo ini menyediakan [Render Blueprint](./render.yaml) untuk menjalankan backend terpisah, sementara frontend tetap dipublikasikan melalui GitHub Pages:

1. Buat layanan dari repo ini di Render dengan **New + → Blueprint**. Blueprint memakai paket gratis, Docker, dan mengatur CORS untuk `https://nopanpeno.github.io`.
2. Setelah layanan `konvertin-api` selesai dibuat, salin URL HTTPS-nya, misalnya `https://konvertin-api.onrender.com`.
3. Di GitHub, buka **Settings → Secrets and variables → Actions → Variables**, lalu buat variable `KONVERTIN_API_BASE` dengan URL backend itu (tanpa garis miring di akhir).
4. Jalankan ulang workflow **Pages** di tab **Actions**. Workflow membangun halaman dengan URL API tersebut dan memublikasikannya ke GitHub Pages.
5. Buka `https://nopanpeno.github.io/Konvertin/` dan coba tool dokumen. Status kesehatan backend dapat dicek di `<URL-backend>/api/health`.

Kalau memakai domain GitHub Pages kustom, ubah `KONVERTIN_CORS_ORIGINS` di Render agar cocok persis dengan origin domain situs, lalu deploy ulang. Jika variable URL API belum diatur, workflow sengaja menampilkan tool server sebagai **Segera**, bukan berpura-pura konversi aktif.

**Batas layanan publik:** hosting gratis Render dapat tidur saat tidak digunakan, memulai ulang layanan, dan memakai penyimpanan sementara; konversi yang sedang berjalan atau file hasil dapat hilang saat layanan dimulai ulang. Batas default backend adalah 25 MB per dokumen, 200 halaman PDF, 20 job per alamat IP per jam, dan penghapusan file paling lama satu jam. Ini dapat diubah lewat variabel konfigurasi `KONVERTIN_*`, tetapi jangan menghapus batas ukuran, waktu, antrean, atau laju pada layanan publik—pemakaian “tanpa batas” memungkinkan penyalahgunaan dan membuat layanan tidak stabil. Untuk pemakaian kelompok yang lebih andal, gunakan hosting berbayar dengan disk persisten dan batasi akses sesuai kebutuhan.

## Kompres DOCX/PPTX: apa yang berubah
Kompres DOCX dan PPTX jalan di browser (`kompres-word`, `kompres-pptx`). Hanya gambar JPG dan PNG di `word/media/` dan `ppt/media/` yang diperkecil. Format dan nama file tetap, jadi relasi dokumen tidak putus. PNG tetap transparan, tetapi metadata EXIF pada JPG ikut hilang karena gambar ditulis ulang lewat canvas. Sisi terpanjang dibatasi 2400 / 1600 / 1024 px untuk level ringan / sedang / maksimal, dengan kualitas JPEG 80 / 60 / 40. Gambar yang hasilnya tidak lebih kecil dibiarkan. Teks, tabel, video, audio, dan file lain di dalam paket tidak disentuh, jadi dokumen tanpa gambar atau PPTX yang besar karena video hampir tidak berkurang. XLSX belum didukung.

## Kompres PDF: apa yang berubah
Kompres PDF jalan di browser (`kompres-pdf`). Gambar di dalam PDF yang berformat JPEG, Flate (RGB atau abu-abu), dan PNG tanpa transparansi diturunkan ke dpi target (150 / 120 / 90 untuk level ringan / sedang / maksimal), lalu ditulis ulang sebagai JPEG dengan kualitas 80 / 60 / 40. Gambar dengan transparansi (SMask), CMYK, atau Indexed dibiarkan. Teks dan tautan tidak diubah, jadi tetap bisa dipilih. Gambar hanya diganti kalau hasilnya lebih kecil. Kalau total hasil tidak lebih kecil, file asli dikembalikan. Backend masih punya `compress_pdf` lewat API, tetapi UI tidak memakainya lagi.

## Word ke PDF: apa yang berubah
Word ke PDF jalan di browser (`word-ke-pdf`). Renderer membaca paragraf, gaya dasar (tebal, miring, judul Heading dan Title), daftar, tabel dengan lebar kolom dari dokumen, dan gambar JPG atau PNG. Font yang dipakai Helvetica atau Times, jadi tampilan bisa sedikit berbeda dari Word. Header, footer, catatan kaki, bagan, dan teks kotak tidak ikut. Karakter di luar huruf Latin diganti `?`.

## PPTX ke PDF: apa yang berubah
PPTX ke PDF jalan di browser (`pptx-ke-pdf`). Setiap slide jadi satu halaman dengan ukuran yang sama seperti slide asli. Renderer membaca bentuk persegi dan elips, teks dengan gaya dan perataan, daftar bullet dan bernomor, gambar PNG, JPG, GIF, atau BMP, tabel, dan grup bentuk. Warna tema, latar slide, dan layout serta master ikut dibaca. Animasi, transisi, video, audio, dan catatan presenter tidak ikut. Bagan dan SmartArt diganti label `[bagan]` atau `[diagram]`. Font diganti Helvetica atau Times, jadi tampilan bisa sedikit berbeda dari PowerPoint.

## API
`POST /api/jobs` (file + type) -> 202 `{job_id}` · `GET /api/jobs/{id}` · `GET /api/jobs/{id}/download` · `DELETE /api/jobs/{id}` (batal) · `POST /api/detect` · `GET /api/conversions`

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
6. Login email/password dan Google (jika diaktifkan), profil dasar, serta riwayat konversi browser tersedia dalam mode ini. Mode Supabase ini tidak menyediakan dashboard admin atau akun FastAPI. Paket dan pembayaran Midtrans tersedia setelah bagian **Langganan Midtrans** di bawah diikuti.

### Langganan Midtrans (mode Supabase)

Pembayaran berjalan lewat Supabase Edge Functions, tanpa server sendiri. Tabel `plans`, `subscriptions`, dan `payments` memakai RLS. Browser hanya membaca datanya sendiri dan tidak bisa menulis ke tabel billing. Status paket saat ini belum membatasi kuota atau fitur tool.

1. Jalankan `supabase/billing.sql` di SQL Editor setelah `schema.sql`. Harga awal di file itu adalah **placeholder**. Ganti sebelum dipakai, atau ubah lewat tabel `plans`.
2. Di GitHub, buka **Settings → Secrets and variables → Actions**:
   - Secrets: `SUPABASE_ACCESS_TOKEN` (token akun Supabase), `SUPABASE_PROJECT_REF` (bagian `xxxx` dari URL project), dan `MIDTRANS_SERVER_KEY` (server key Sandbox, bukan client key).
   - Variables: `KONVERTIN_SITE_URL` (alamat situs Pages, dipakai untuk kembali setelah bayar), dan `KONVERTIN_MIDTRANS_IS_PRODUCTION` (isi `0` untuk Sandbox).
3. Jalankan workflow **Deploy Supabase functions** lewat **Actions → Run workflow**. Workflow ini mengatur secrets fungsi lalu men-deploy `create-checkout` dan `midtrans-webhook`.
4. Di dashboard Midtrans Sandbox, isi **Payment Notification URL** dengan `https://<project-ref>.supabase.co/functions/v1/midtrans-webhook`.
5. Coba bayar lewat simulator Sandbox. Status di tabel `payments` berubah ke `paid`, dan `subscriptions` menjadi `active`.

Webhook menolak notifikasi dengan signature atau nominal yang tidak cocok. Notifikasi yang datang dua kali tidak memperpanjang langganan dua kali.

Riwayat hanya berisi nama tool dan waktu konversi; job retensi menghapus data setelah 365 hari. Supabase key yang dipublikasikan harus berupa publishable/anon key, dan keamanan akses baris bergantung pada RLS.

## Akun backend FastAPI (mode satu origin atau lintas domain)

- Pendaftaran/login memakai email dan password (hash PBKDF2); sesi ada di cookie HttpOnly, SameSite=Lax. HTTPS wajib di produksi.
- `/akun.html` menyediakan login email/password serta login/daftar Google. Akun Google terverifikasi otomatis dibuat sebagai user dan diarahkan ke `/profil.html`; akun Google `admin@konvertin.com` mendapat role admin hanya jika secret admin diaktifkan. Dua email Google pemilik diarahkan ke pusat admin `/admin.html` sebagai superadmin.
- Dashboard pengguna menampilkan profil, status verifikasi, paket dan sisa kuota, aktivitas konversi, riwayat unduh, pembayaran/invoice Midtrans, notifikasi, preferensi, pengaturan password, serta tiket bantuan. Tampilan paket dan tagihan disederhanakan agar status dan tindakan pembayaran jelas.
- Dashboard admin memakai analitik dari database aktivitas Konvertin (bukan data eksternal): grafik tren harian, komposisi tool, tingkat keberhasilan, kondisi antrean, storage, dan tiket. Admin bawahan mendapat akses operasional terbatas; konfigurasi paket, batas, akun, subscription, transaksi, pengumuman, dan audit hanya dapat diakses superadmin.
- Superadmin hanya diberikan setelah Google mengembalikan email terverifikasi untuk `setara.sea@gmail.com` atau `kartikafajar13@gmail.com`. Admin bawahan `admin@konvertin.com` hanya aktif saat password disetel sebagai secret environment `KONVERTIN_ADMIN_PASSWORD`; batas sistem adalah 7 admin bawahan. Jangan menggunakan password yang pernah dibagikan lewat chat; buat secret baru, simpan hanya di pengelola secret, dan jangan mengirimkannya kembali.
- Riwayat menyimpan metadata aktivitas, bukan isi file. File hasil server tetap mengikuti TTL satu jam; data riwayat dan agregat penggunaan dihapus setelah 365 hari.
- Salin `.env.example` menjadi `.env`. Isi `KONVERTIN_ADMIN_PASSWORD` dengan secret acak 10–256 karakter jika ingin mengaktifkan `admin@konvertin.com`; email admin ini tidak dapat diganti. Simpan password hanya di `.env` yang diabaikan Git atau secret manager deployment. Jika secret tidak diatur, akun tersebut tidak dapat login sebagai admin.
- Untuk Google OAuth, buat OAuth Client ID bertipe Web di Google Cloud. Atur `KONVERTIN_GOOGLE_CLIENT_ID` dan `KONVERTIN_GOOGLE_CLIENT_SECRET`; tambahkan redirect URI tepat `${KONVERTIN_PUBLIC_BASE_URL}/api/auth/google/callback` ke Authorized redirect URIs, dengan URL publik HTTPS. Setiap alamat Google terverifikasi dapat menjadi user; hanya dua alamat Gmail pemilik di atas yang diberi role superadmin. Google memverifikasi email melalui proses login, tanpa verifikasi SMTP terpisah.
- Jika Google menampilkan `Error 401: invalid_client` / `The OAuth client was not found`, Google tidak mengenali Client ID yang dikirim aplikasi. Buat atau pilih OAuth Client ID bertipe Web yang masih aktif di project Google Cloud yang benar, perbarui `KONVERTIN_GOOGLE_CLIENT_ID` dan secret pasangannya di `.env` root (bukan `frontend/.env` atau `.env.example`), pastikan Authorized redirect URI sama persis dengan `${KONVERTIN_PUBLIC_BASE_URL}/api/auth/google/callback`, lalu mulai ulang backend. Ini berbeda dari `redirect_uri_mismatch`, yang berarti URI callback belum cocok. Jangan pernah memasukkan credential asli ke `.env.example` atau commit file `.env`.
- Salin `.env.example` ke `.env` pada root repository. Backend yang dijalankan langsung dengan `python -m uvicorn app.main:app ...` otomatis membaca file tersebut saat startup; environment variable yang sudah diatur oleh shell/deployment tetap memiliki prioritas. Setelah mengubah `.env`, mulai ulang backend.
- Registrasi user wajib memverifikasi alamat email. Atur `KONVERTIN_PUBLIC_BASE_URL` ke origin HTTPS aplikasi, `KONVERTIN_SMTP_HOST`, `KONVERTIN_SMTP_PORT`, `KONVERTIN_SMTP_FROM_EMAIL`, serta username/password SMTP jika diperlukan. SMTP memakai STARTTLS secara default; untuk SMTP implicit TLS port 465, set `KONVERTIN_SMTP_USE_SSL=1` dan `KONVERTIN_SMTP_STARTTLS=0`. Tanpa konfigurasi SMTP yang benar, pendaftaran user baru dinonaktifkan dan email verifikasi/peringatan tidak dapat dikirim.
- Di Render, isi variabel SMTP dan URL publik di **Dashboard → Environment** setelah layanan dibuat. Jaringan `internal` pada `docker-compose.yml` memblokir koneksi keluar untuk isolasi, jadi tes kirim email lokal perlu menjalankan backend langsung dari PowerShell (bukan melalui konfigurasi Docker lokal tersebut) atau memakai deployment yang mengizinkan koneksi SMTP.
- Admin menyimpan nama, email, serta nomor telepon/WhatsApp opsional yang diberikan pengguna; aplikasi tidak meminta NIK, foto KTP, alamat rumah, atau data identitas sensitif lainnya. Jika akun dihapus, identitas, riwayat, tiket bantuan, notifikasi, sesi, dan file akun dihapus; catatan transaksi dipertahankan tanpa identitas personal. Tindakan ini permanen.
- Checkout baru menggunakan Midtrans Snap. Atur `KONVERTIN_MIDTRANS_SERVER_KEY`, `KONVERTIN_MIDTRANS_CLIENT_KEY`, dan `KONVERTIN_MIDTRANS_IS_PRODUCTION` (`0` sandbox, `1` produksi). Atur URL notifikasi Midtrans ke `${KONVERTIN_PUBLIC_BASE_URL}/api/billing/midtrans/webhook`. Server memvalidasi signature notifikasi, nomor pesanan, dan nominal sebelum mengaktifkan atau memperpanjang langganan; kiriman ulang webhook tidak memperpanjang dua kali. Ketika masa aktif habis, akun kembali ke paket Free dan mendapat notifikasi dashboard saat akun berikutnya mengakses layanan. Preferensi notifikasi email tidak diubah otomatis.
- Transaksi dan langganan Xendit lama tetap menjadi riwayat; endpoint webhook lama hanya dipertahankan untuk rekonsiliasi transaksi tersebut dengan `KONVERTIN_XENDIT_WEBHOOK_TOKEN`. Checkout baru tidak lagi memanggil Xendit. Jaringan `internal` Docker lokal sengaja tanpa akses keluar, sehingga OAuth server-side, SMTP, dan Midtrans memerlukan deployment yang mengizinkan akses keluar atau menjalankan backend lokal di luar Docker.
- Untuk HTTP lokal saja, set `KONVERTIN_SESSION_COOKIE_SECURE=0`. Di VPS, biarkan `1` dan pasang HTTPS pada reverse proxy.
- Frontend di domain lain (mis. GitHub Pages): isi `KONVERTIN_APP_BASE_URL` dengan origin frontend di backend, lalu isi `KONVERTIN_CORS_ORIGINS` dengan origin yang sama. Cookie sesi otomatis `SameSite=None; Secure`. Build frontend dengan `API_BASE=<URL backend> ACCOUNT_UI=1`. Build Pages standar tetap tanpa UI akun.

Endpoint akun utama: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `PATCH /api/auth/password`, dan `GET/DELETE /api/history`. Endpoint dashboard dan kontrol admin berada di `/api/account`, `/api/billing/*`, `/api/support`, dan `/api/admin/*`; akses admin divalidasi di backend, bukan hanya disembunyikan di UI.

## Beda dari PRD (sengaja, untuk tahap awal)
- Antrean: thread pool + SQLite, bukan Redis/RQ; storage disk lokal, bukan S3/R2 + presigned URL. `jobs.py` sengaja kecil supaya mudah diganti.
- Upload langsung ke API, polling status (belum SSE).

## Sebelum rilis (TODO)
- Kontak: set env `EMAIL` saat build ke alamat resmi. Tanpa `EMAIL`, halaman privasi memakai teks umum tanpa alamat. Isi `SITE_URL` untuk sitemap, lalu build ulang.
- Tes otomatis: tool browser belum punya tes di repo. Pengujian sejauh ini manual dengan Playwright (Chromium). Prioritas: audio (D) dan HEIC (B2). Tes backend ada di `backend/tests/`.
- SheetJS di `frontend/vendor/` masih 0.18.5, yang punya celah keamanan yang sudah diperbaiki di versi lebih baru. Upgrade, lalu tes ulang tool xlsx dan csv.
- HTTPS lewat reverse proxy, uji beban, Sentry, wireframe/warna aksen final.
- Iklan hanya di Fase 4 (slot `ad-slot` sudah ada di template, aktif dengan `ADS=1`).
