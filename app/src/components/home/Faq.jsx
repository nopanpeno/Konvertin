import { Link } from 'react-router-dom';
import SectionHeading from '@/components/home/SectionHeading';

const FAQS = [
  ['Apakah file saya diunggah ke server?', 'Tidak. Semua tool Konvertin diproses di browser kamu: gambar, audio, PDF (gabung, pisah, kompres, gambar ke PDF), dan dokumen (PDF ke Word/TXT, Word ke PDF, PowerPoint ke PDF/TXT). File pribadimu tidak pernah dikirim ke mana pun.'],
  ['Format apa saja yang didukung?', 'Gambar: JPG, PNG, WEBP, HEIC/HEIF, BMP, GIF, SVG, ICO, AVIF. Audio: MP3, WAV, M4A, OGG/OPUS, FLAC, AAC. Dokumen: PDF, DOCX, PPTX, XLSX. Daftar lengkap dan selalu terbaru ada di katalog tool di beranda.'],
  ['Apakah ada batas jumlah konversi?', 'Pengguna gratis mendapat kuota harian (bisa dilihat di dashboard akun), batas ukuran file per paket, dan maksimal 10 file per proses. Paket Premium dan Pro memberi kuota jauh lebih besar, file lebih besar, dan batch lebih banyak. Kuota terisi ulang setiap hari.'],
  ['Apakah kualitas hasil konversi bagus?', 'Untuk gambar, kamu mengatur sendiri kualitasnya lewat slider; pada kualitas 80 ke atas perbedaannya hampir tidak terlihat. PNG dan FLAC/WAV diproses tanpa kehilangan data. Untuk PDF, halaman disalin apa adanya tanpa diproses ulang.'],
  ['Bagaimana dengan privasi data akun saya?', 'Kami hanya menyimpan data yang kamu isi sendiri: nama, email, dan preferensi notifikasi. Riwayat konversi hanya mencatat metadata (nama file, format, ukuran) untuk kebutuhan riwayat dan kuota, bukan isi filenya. Kamu bisa menghapus riwayat kapan saja dari dashboard, dan admin hanya bisa melihat data ini untuk keperluan dukungan.'],
  ['Kenapa konversi audio perlu memuat mesin dulu?', 'Mesin konversi audio berukuran sekitar 30 MB dan dimuat sekali, lalu disimpan oleh browser. Setelah itu semua konversi audio berjalan cepat dan tanpa unduhan ulang.'],
  ['Kenapa kompres PNG hasilnya kecil hematnya?', 'PNG menyimpan gambar tanpa kehilangan data, jadi kompresi lewat kualitas tidak banyak membantu. Untuk hemat lebih besar, ubah ke WEBP atau JPG, atau kecilkan resolusinya lewat tool ubah ukuran.'],
  ['Bagaimana dengan tool PDF ke Word dan sejenisnya?', 'Sudah aktif dan berjalan di browser. Hasilnya fokus ke isi teks: paragraf dan judul berurutan, siap diedit di Word. Tabel rumit, gambar, dan tata letak persis tidak tersalin, dan PDF hasil scan (belum ada OCR) belum didukung.'],
  ['Bagaimana cara berlangganan paket Premium atau Pro?', 'Masuk ke dashboard akun, buka bagian Paket & tagihan, lalu pilih langganan bulanan atau tahunan. Pembayaran diproses aman lewat Stripe Checkout dan diperpanjang otomatis; paketmu aktif beberapa detik setelah pembayaran berhasil, dan bukti pembayaran bisa diunduh dari dashboard.'],
  ['Saya menemukan masalah, ke mana melapor?', 'Buka dashboard akun, bagian Bantuan & feedback, lalu kirim laporanmu. Tim Konvertin menindaklanjuti lewat dashboard yang sama, dan kamu akan mendapat notifikasi saat laporanmu dibalas.'],
];

export default function Faq() {
  return (
    <section className="block" id="faq">
      <div className="wrap home-section-wrap faq-layout">
        <SectionHeading number="05" kicker="PUSAT BANTUAN" title="Pertanyaan umum" intro="Jawaban singkat untuk membantu kamu mulai menggunakan Konvertin.">
          <Link className="faq-contact" to="/kontak">Butuh bantuan? <span aria-hidden="true">↗</span></Link>
        </SectionHeading>
        <div className="faq-list">{FAQS.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </div>
    </section>
  );
}