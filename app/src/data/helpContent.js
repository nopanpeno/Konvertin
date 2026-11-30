export const HOW_STEPS = [
  ['01', 'Pilih tool yang sesuai', 'Cari berdasarkan format atau buka kategori di katalog. Pilih tool yang aktif dan periksa format masuk yang diterima.'],
  ['02', 'Masukkan file', 'Tarik file, pilih dari perangkat, atau tempel dengan Ctrl+V. Maksimal 10 file per proses, sesuai batas tool dan paket akun.'],
  ['03', 'Atur dan konversi', 'Pilih format tujuan, kualitas, atau halaman yang dibutuhkan. Klik Konversi dan biarkan tab terbuka selama proses berjalan.'],
  ['04', 'Periksa dan unduh', 'Periksa hasilnya, lalu unduh satu per satu atau sebagai ZIP jika ada beberapa hasil. Akun dapat menyimpan hasil privat sesuai preferensi.'],
];

export const FILE_PRIVACY = [
  ['01 / PEMROSESAN', 'File sumber tetap di perangkat', 'Tool browser memproses file sumber secara lokal. Mesin media dan model AI dapat diunduh saat pertama digunakan, bukan mengunggah file sumber untuk diproses.'],
  ['02 / RIWAYAT', 'Metadata untuk akun', 'Saat masuk, riwayat mencatat nama file, tool, format, ukuran, waktu, dan status. Catatan ini digunakan untuk riwayat, kuota, dan analitik, bukan membaca isi dokumen.'],
  ['03 / HASIL', 'Penyimpanan hasil itu opsional', 'Jika penyimpanan hasil diaktifkan, hasil konversi diunggah ke penyimpanan privat agar bisa diunduh ulang. Unduhan memakai tautan sementara, bukan tautan publik permanen.'],
  ['04 / KENDALI', 'Atur dari pengaturan privasi', 'Matikan penyimpanan hasil jika hanya ingin mengunduh ke perangkat. Menghapus riwayat menghapus catatan dan tautannya; tindakan itu tidak otomatis menghapus file fisik di penyimpanan.'],
];

export const HELP_FAQS = [
  ['Apakah harus membuat akun?', 'Tidak untuk menggunakan tool publik. Masuk diperlukan untuk riwayat pribadi, preferensi penyimpanan, langganan, dan mengirim ulasan.'],
  ['Apakah file saya dikirim ke server?', 'File sumber diproses di browser. Jika kamu masuk dan mengaktifkan penyimpanan hasil, file hasil dapat disimpan secara privat untuk unduhan ulang. Preferensi ini dapat dimatikan di pengaturan privasi.'],
  ['Format apa yang didukung?', 'Format berbeda untuk setiap tool. Katalog menampilkan kategori gambar, audio, video, PDF, dokumen, spreadsheet, teks, data, dan lainnya. Periksa daftar format masuk di halaman tool; label Segera berarti pemrosesnya belum tersedia.'],
  ['Berapa batas file dan jumlah prosesnya?', 'Maksimal 10 file dalam satu proses. Ukuran dibatasi oleh tool dan, saat masuk, paket akun. Batas yang lebih kecil berlaku. Rincian jenis file tersedia pada tabel Batas penggunaan di beranda.'],
  ['Mengapa mesin audio atau video dimuat lebih dulu?', 'Browser perlu memuat mesin media sebelum pemrosesan pertama. Besarnya unduhan dan waktu pemrosesan bergantung pada mesin, jaringan, ukuran file, dan kemampuan perangkat.'],
  ['Apakah PDF hasil scan bisa menjadi teks?', 'Belum. Tool ekstraksi PDF membaca teks yang sudah ada di dokumen, bukan gambar scan. Layout rumit, tabel, dan gambar juga tidak selalu dipertahankan pada konversi dokumen.'],
  ['Mengapa hasil kompresi tidak lebih kecil?', 'File yang sudah efisien mungkin tidak menyusut. PNG bersifat lossless dan kompres PDF saat ini mengoptimalkan struktur file, bukan mengecilkan semua gambar di dalamnya.'],
  ['Bagaimana mengunduh ulang hasil?', 'Buka Riwayat konversi pada dashboard. Tombol Unduh ulang tersedia jika hasil berhasil disimpan secara privat dan file masih tersedia. Tanpa penyimpanan hasil, unduh sebelum menutup halaman tool.'],
  ['Bagaimana cara memberikan rating?', 'Buka halaman tool, lalu bagian Rating & ulasan. Masuk, pilih 1–5 bintang, isi komentar jika ingin, lalu kirim. Satu akun dapat memperbarui satu ulasan untuk setiap tool.'],
  ['Ke mana melaporkan konversi yang gagal?', 'Buka dashboard, bagian Bantuan & feedback. Sebutkan nama tool, format, ukuran file, browser, dan pesan kesalahan. Jangan sertakan dokumen pribadi atau rahasia.'],
];