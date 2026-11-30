import { Link } from 'react-router-dom';
import InfoFrame from '@/components/info/InfoFrame';
import { FILE_PRIVACY } from '@/data/helpContent';

export default function PrivasiFile() {
  return (
    <InfoFrame eyebrow="Privasi file" title="File kamu, jelas ke mana." intro="Pemrosesan lokal tidak sama dengan penyimpanan hasil. Berikut yang terjadi pada file sumber, riwayat, dan hasil unduhanmu." aside="Kendali tetap milikmu.">
      <div className="info-grid">{FILE_PRIVACY.map(([number, title, text]) => <article key={number} className="info-card"><span className="info-index">{number}</span><h2>{title}</h2><p>{text}</p></article>)}</div>
      <section className="info-callout"><div><h2>Pilih cara menyimpan hasilmu</h2><p>Atur penyimpanan pada akunmu. Untuk informasi data akun dan ketentuan lainnya, baca kebijakan privasi.</p></div><div className="flex gap-3 flex-wrap"><Link to="/privasi" className="btn-neu ghost sm">Kebijakan privasi</Link><Link to="/profil/pengaturan/privasi" className="btn-neu sm">Pengaturan privasi</Link></div></section>
    </InfoFrame>
  );
}