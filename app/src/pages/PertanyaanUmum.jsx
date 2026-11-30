import { Link } from 'react-router-dom';
import InfoFrame from '@/components/info/InfoFrame';
import { HELP_FAQS } from '@/data/helpContent';

export default function PertanyaanUmum() {
  return (
    <InfoFrame eyebrow="Pertanyaan umum" title="Jawaban jelas, sebelum kamu mulai." intro="Tentang format, batas file, pemrosesan, dan akun. Buka pertanyaannya untuk membaca penjelasan lengkap." aside="Sedikit tanya. Lebih paham.">
      <div className="info-two-column">
        <div className="info-faqs">{HELP_FAQS.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
        <aside className="info-side"><h2>Butuh panduan lain?</h2><ul><li><Link to="/cara-kerja" className="font-bold underline underline-offset-4">Cara kerja konversi</Link></li><li><Link to="/privasi-file" className="font-bold underline underline-offset-4">Pemrosesan & privasi file</Link></li><li><Link to="/#batas" className="font-bold underline underline-offset-4">Batas penggunaan per jenis file</Link></li></ul></aside>
      </div>
      <section className="info-callout"><div><h2>Pertanyaanmu belum terjawab?</h2><p>Pusat bantuan menyediakan pintasan panduan dan akses untuk mengirim laporan.</p></div><Link to="/bantuan" className="btn-neu ghost sm">Buka pusat bantuan</Link></section>
    </InfoFrame>
  );
}