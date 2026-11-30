import SectionHeading from '@/components/home/SectionHeading';

const CARDS = [
  ['A / LOKAL', 'Di browser', 'Semua tool diproses langsung di perangkat: gambar, audio, PDF, dan dokumen. File tidak diunggah ke server.', 'Tetap di perangkat'],
  ['B / METADATA', 'Tanpa isi file', 'Riwayat hanya mencatat nama file, format, ukuran, dan status. Isi file tidak pernah dikirim ke mana pun.', 'Metadata saja'],
  ['C / KONTROL', 'Kamu yang pegang', 'Hasil konversi tersimpan di riwayat akunmu, bisa diunduh ulang, dan dihapus kapan saja dari dashboard.', 'Hapus kapan saja'],
];

export default function Privacy() {
  return (
    <section className="block" id="privasi">
      <div className="wrap home-section-wrap">
        <SectionHeading number="03" kicker="KONTROL FILE" title="File kamu, jelas ke mana" intro="Kami jelaskan lokasi pemrosesan dan masa simpan supaya kamu tahu apa yang terjadi." />
        <div className="cols privacy-cards">
          {CARDS.map(([index, title, text, status]) => <div key={index}>
            <span className="privacy-index">{index}</span><h3>{title}</h3><p>{text}</p>
            <span className="privacy-status"><i /> {status}</span>
          </div>)}
        </div>
      </div>
    </section>
  );
}