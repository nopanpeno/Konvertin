import { Link } from 'react-router-dom';

const PAGES = {
  tentang: {
    title: 'Tentang Konvertin',
    sections: [
      { h: null, p: ['Konvertin adalah konverter file berbahasa Indonesia untuk pekerjaan sehari-hari: mengubah format gambar dan audio, memperkecil ukuran gambar, serta mengubah dokumen PDF, Word, PowerPoint, dan Excel. Semua diproses langsung di browser, tanpa mengunggah file ke server.'] },
      {
        h: 'Kenapa dibuat',
        p: ['Banyak situs konverter meminta kita mengunggah file ke server yang tidak jelas, memasang iklan di sekitar tombol unduh, atau mewajibkan akun. Konvertin dibuat dengan arah sebaliknya: tanpa akun, dan sebisa mungkin file tidak meninggalkan perangkatmu.'],
      },
      {
        h: 'Cara kerjanya',
        list: [
          'Gambar, audio, PDF, dan dokumen semuanya diproses di browser. File tidak diunggah ke server.',
          'Riwayat konversi hanya menyimpan metadata (nama file, format, ukuran), bukan isi filenya.',
        ],
        after: 'Rincian lengkap ada di kebijakan privasi.',
      },
      {
        h: 'Pembuat',
        p: [
          'Konvertin dibuat oleh seorang mahasiswa sebagai proyek kuliah, dan dikembangkan terbuka di GitHub.',
          'Masukan dan laporan masalah bisa dikirim lewat halaman kontak.',
        ],
      },
      {
        h: 'Batasan yang jujur',
        p: ['Hasil konversi bisa berbeda dari file asli, terutama PDF ke Word. Periksa hasilnya sebelum dipakai untuk hal penting. Tidak ada OCR, jadi PDF hasil scan belum didukung.'],
      },
    ],
  },
  privasi: {
    title: 'Kebijakan privasi',
    note: 'Terakhir diubah 9 Oktober 2026.',
    sections: [
      {
        h: 'Yang diproses di browser',
        p: [
          'Semua tool Konvertin berjalan sepenuhnya di browser kamu: konversi gambar, kompres gambar, ubah ukuran, konversi audio, gabung PDF, pisah PDF, kompres PDF dan dokumen, gambar ke PDF, serta ekstrak teks PDF, Word, PowerPoint. File tidak dikirim ke server kami. Untuk konversi audio, browser memuat mesin pemroses (ffmpeg.wasm) sekali, lalu menyimpannya di browser.',
        ],
      },
      {
        h: 'Yang tersimpan',
        p: [
          'Riwayat mencatat metadata konversi: nama file, format, ukuran, status, dan waktu. File sumber diproses di browser.',
          'Jika kamu masuk dan mengaktifkan penyimpanan hasil, file hasil diunggah ke penyimpanan privat untuk unduhan ulang. Pengaturan ini bisa dimatikan. Menghapus riwayat menghapus catatan dan tautannya, bukan otomatis menghapus file fisik di penyimpanan.',
        ],
      },
      { h: 'Akun', p: ['Tool publik dapat digunakan tanpa akun. Jika mendaftar, data akun seperti nama, email, preferensi, langganan, dan riwayat digunakan untuk menyediakan fitur akun.'] },
      { h: 'Kontak', p: ['Pertanyaan soal privasi: novankaresa@students.amikom.ac.id.'] },
    ],
  },
  syarat: {
    title: 'Syarat penggunaan',
    note: 'Terakhir diubah 9 Oktober 2026.',
    sections: [
      {
        h: 'Pemakaian',
        p: ['Konvertin bisa dipakai gratis dengan batas ukuran dan jumlah yang tertera di beranda. Paket Premium dan Pro tersedia untuk kuota dan ukuran file yang lebih besar. Kamu bertanggung jawab atas file yang kamu proses dan hak atas isinya. Jangan unggah file yang melanggar hukum atau hak orang lain.'],
      },
      {
        h: 'Tanpa jaminan hasil',
        p: ['Hasil konversi, terutama PDF ke Word, bisa berbeda dari file asli. Periksa hasilnya sebelum dipakai untuk hal penting. Layanan diberikan apa adanya, tanpa jaminan ketersediaan atau kecocokan untuk tujuan tertentu.'],
      },
      {
        h: 'Pembatasan',
        p: ['Kami membatasi jumlah proses per alamat IP dan boleh menolak file yang mencurigakan atau berukuran tidak wajar untuk menjaga layanan tetap stabil.'],
      },
      { h: 'Perubahan', p: ['Syarat ini bisa berubah. Tanggal perubahan terakhir ada di atas halaman.'] },
    ],
  },
  kontak: {
    title: 'Kontak',
    sections: [
      { h: null, p: ['Kirim laporan masalah, saran tool baru, atau pertanyaan ke novankaresa@students.amikom.ac.id.'] },
      {
        h: 'Supaya laporan cepat ditangani',
        list: [
          'Sebutkan tool yang dipakai, misalnya "JPG ke WEBP".',
          'Sebutkan jenis dan ukuran file, serta browser dan perangkat yang dipakai.',
          'Jelaskan pesan yang muncul, atau apa yang kamu harapkan dan apa yang terjadi.',
          'Jangan melampirkan file yang berisi data pribadi atau rahasia.',
        ],
      },
      {
        h: null,
        p: [
          'Kami membalas sebisanya. Konvertin dikelola sendirian sebagai proyek kuliah, jadi balasan bisa butuh beberapa hari.',
          'Kode sumber dan daftar masalah ada di GitHub.',
        ],
      },
    ],
  },
};

export default function InfoPage({ kind }) {
  const page = PAGES[kind];
  if (!page) {
    return (
      <>
        <div className="wrap py-24 text-center">
          <h1 className="text-[2.4rem] mb-3">Halaman tidak ditemukan</h1>
          <Link to="/" className="btn-neu">Kembali ke beranda</Link>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="wrap">
        <div className="prose max-w-[68ch] pt-12 pb-[88px]">
          <h1 className="text-[clamp(2rem,4.6vw,3.2rem)] mb-3">{page.title}</h1>
          {page.note && <p className="text-muted-foreground text-[0.92rem]">{page.note}</p>}
          {page.sections.map((s, i) => (
            <div key={i}>
              {s.h && <h2 className="text-[1.5rem] mt-[2em] mb-3">{s.h}</h2>}
              {(s.p || []).map((t, j) => (
                <p key={j}>
                  {t.includes('novankaresa@students.amikom.ac.id') ? (
                    <>
                      {t.split('novankaresa@students.amikom.ac.id')[0]}
                      <a href="mailto:novankaresa@students.amikom.ac.id" className="font-semibold underline">novankaresa@students.amikom.ac.id</a>
                      {t.split('novankaresa@students.amikom.ac.id')[1]}
                    </>
                  ) : (
                    t
                  )}
                </p>
              ))}
              {s.list && (
                <ul className="pl-[1.1em]">
                  {s.list.map((li, j) => <li key={j} className="mb-2">{li}</li>)}
                </ul>
              )}
              {s.after && (
                <p>
                  {s.after.split('kebijakan privasi')[0]}
                  <Link to="/privasi" className="font-semibold underline">kebijakan privasi</Link>
                  {s.after.split('kebijakan privasi')[1]}
                </p>
              )}
              {kind === 'kontak' && s.h === null && i === 2 && (
                <p>
                  Kode sumber dan daftar masalah ada di{' '}
                  <a href="https://github.com/nopanpeno/konvertin" target="_blank" rel="noreferrer" className="font-semibold underline">GitHub</a>.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}