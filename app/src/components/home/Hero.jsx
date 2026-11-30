import { Link } from 'react-router-dom';
import FormatSwap from '@/components/home/FormatSwap';
import HeroVisual from '@/components/home/HeroVisual';
// Preserve the approved hero with the rotating Konvertin mark during feature work.
import { TOOLS } from '@/data/tools';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function Hero() {
  const { t } = usePreferences();
  const activeCount = TOOLS.filter(tool => !tool.server).length;
  return (
    <section className="hero">
      <div className="wrap hero-layout">
        <div className="hero-copy">
          <p className="hero-eyebrow"><span aria-hidden="true" /> {t('Ruang konversi file · diproses di browser', 'File conversion workspace · processed in your browser')}</p>
          <h1>{t('Ubah file.', 'Convert files.')}<br /><span>{t('Lebih mudah.', 'Made easier.')}</span></h1>
          <FormatSwap />
          <p className="lead">{t('Satu ruang untuk gambar, audio, PDF, dan dokumen. Tool browser memproses file di perangkatmu. Pakai tanpa akun, atau masuk untuk mengatur riwayat dan penyimpanan hasil.', 'One workspace for images, audio, PDFs and documents. Browser tools process files on your device. Start without an account, or sign in to manage history and result storage.')}</p>
          <div className="hero-go">
            <a className="btn-neu" href="#tool">{t('Jelajahi semua tool', 'Explore all tools')} <span aria-hidden="true">→</span></a>
            <Link className="btn-neu ghost" to="/cara-kerja">{t('Lihat cara kerja', 'See how it works')}</Link>
          </div>
          <ul className="hero-highlights" aria-label={t('Keunggulan Konvertin', 'Konvertin benefits')}>
            <li><span aria-hidden="true">✓</span> {t('Tanpa instalasi', 'No installation')}</li>
            <li><span aria-hidden="true">✓</span> {t('Kendali penyimpanan hasil', 'Control your result storage')}</li>
            <li><span aria-hidden="true">✓</span> {activeCount} {t('tool browser aktif', 'active browser tools')}</li>
            <li><span aria-hidden="true">✓</span> {t('Mulai tanpa akun', 'Start without an account')}</li>
          </ul>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}