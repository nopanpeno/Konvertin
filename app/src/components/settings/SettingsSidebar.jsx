import { NavLink, Link } from 'react-router-dom';
import { ArrowLeft, CircleUserRound, UserRound, Bell, ShieldCheck, HardDrive, SlidersHorizontal, CreditCard, Palette } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

const MENU = [
  ['', 'Akun', 'Account', CircleUserRound],
  ['/profil', 'Profil', 'Profile', UserRound],
  ['/tampilan', 'Tampilan & bahasa', 'Appearance & language', Palette],
  ['/notifikasi', 'Notifikasi', 'Notifications', Bell],
  ['/keamanan', 'Keamanan', 'Security', ShieldCheck],
  ['/privasi', 'Privasi & riwayat', 'Privacy & history', HardDrive],
  ['/preferensi', 'Preferensi konversi', 'Conversion preferences', SlidersHorizontal],
  ['/paket', 'Paket & kuota', 'Plan & usage', CreditCard],
];

export default function SettingsSidebar() {
  const { t } = usePreferences();
  return (
    <aside className="settings-side">
      <p className="settings-side-label">{t('RUANG AKUN', 'ACCOUNT WORKSPACE')}</p>
      <nav aria-label={t('Menu pengaturan', 'Settings navigation')}>
        {MENU.map(([path, id, en, Icon]) => (
          <NavLink key={path} to={`/profil/pengaturan${path}`} end={!path} className={({ isActive }) => isActive ? 'current' : ''}>
            <Icon size={18} aria-hidden="true" /><span>{t(id, en)}</span>
          </NavLink>
        ))}
      </nav>
      <div className="settings-side-foot"><Link to="/profil"><ArrowLeft size={16} aria-hidden="true" />{t('Kembali ke dashboard', 'Back to dashboard')}</Link></div>
    </aside>
  );
}