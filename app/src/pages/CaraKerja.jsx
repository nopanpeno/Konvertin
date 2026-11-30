import { Link } from 'react-router-dom';
import InfoFrame from '@/components/info/InfoFrame';
import { HOW_STEPS } from '@/data/helpContent';

export default function CaraKerja() {
  return (
    <InfoFrame eyebrow="Cara kerja" title="Dari file awal, sampai hasil siap pakai." intro="Alur sederhana, tanpa antrean pemrosesan server. Setiap tool browser bekerja di perangkatmu dengan opsi sesuai kebutuhan." aside="Pilih. Proses. Unduh.">
      <div className="info-two-column">
        <ol className="info-step-list">{HOW_STEPS.map(([number, title, text]) => <li key={number} className="info-card"><span className="info-index">{number}</span><div><h2>{title}</h2><p>{text}</p></div></li>)}</ol>
        <aside className="info-side"><h2>Sebelum mulai</h2><ul><li>Pastikan format file sesuai daftar yang diterima tool.</li><li>Mesin audio, video, atau AI perlu dimuat pada pemakaian pertama.</li><li>Biarkan tab terbuka sampai pemrosesan selesai.</li><li>Periksa hasil, terutama tata letak konversi dokumen.</li></ul></aside>
      </div>
      <section className="info-callout"><div><h2>Sudah siap mengubah file?</h2><p>Periksa batas ukuran di beranda atau langsung pilih tool yang dibutuhkan.</p></div><div className="flex flex-wrap gap-3"><Link to="/#batas" className="btn-neu ghost sm">Batas penggunaan</Link><Link to="/#tool" className="btn-neu sm">Pilih tool</Link></div></section>
    </InfoFrame>
  );
}