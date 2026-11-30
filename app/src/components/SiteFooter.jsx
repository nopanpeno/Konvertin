import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

const GROUPS = [
  ['Produk', 'Product', [['Semua tool', 'All tools', '/#tool'], ['Pricing', 'Pricing', '/pricing'], ['Blog', 'Blog', '/blog']]],
  ['Panduan', 'Guides', [['Cara kerja', 'How it works', '/cara-kerja'], ['Privasi file', 'File privacy', '/privasi-file'], ['Pertanyaan umum', 'FAQ', '/faq'], ['Pusat bantuan', 'Help center', '/bantuan']]],
  ['Konvertin', 'Konvertin', [['Tentang kami', 'About us', '/tentang'], ['Hubungi kami', 'Contact us', '/kontak']]],
];

export default function SiteFooter() {
  const { t } = usePreferences();
  return (
    <footer className="site-footer footer-refined">
      <div className="footer-grid">
        <div className="footer-brand"><Link className="footer-logo" to="/" aria-label="Konvertin"><Logo lockup /></Link><p>{t('Ruang kerja file yang simpel. Konversi di browser, dengan kendali atas hasilmu.', 'A simple file workspace. Convert in your browser and stay in control of your results.')}</p></div>
        {GROUPS.map(([id, en, links]) => <nav key={id} aria-label={t(id, en)}><span className="footer-label">{t(id, en).toUpperCase()}</span><ul>{links.map(([label, english, path]) => <li key={path}><Link to={path}>{t(label, english)}</Link></li>)}</ul></nav>)}
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Konvertin. {t('Semua hak dilindungi.', 'All rights reserved.')}</span><div><Link to="/privasi">{t('Kebijakan privasi', 'Privacy policy')}</Link><Link to="/syarat">{t('Syarat penggunaan', 'Terms of use')}</Link></div></div>
    </footer>
  );
}