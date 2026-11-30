import { Outlet } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import SettingsSidebar from '@/components/settings/SettingsSidebar';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import '@/components/dashboard/dashboards.css';
import '@/pages/settings/settings.css';

export default function SettingsLayout() {
  const { t } = usePreferences();
  return (
    <section className="settings-page" aria-labelledby="settings-title">
      <header className="settings-page-header">
        <div>
          <p className="eyebrow">{t('KONVERTIN / RUANG AKUN', 'KONVERTIN / ACCOUNT WORKSPACE')}</p>
          <h1 id="settings-title">{t('Pengaturan', 'Settings')}</h1>
          <p>{t('Atur akun, tampilan, dan cara kerja konversimu dalam satu ruang yang tertata.', 'Manage your account, appearance and conversion preferences in one organized workspace.')}</p>
        </div>
        <span className="settings-header-mark" aria-hidden="true"><SlidersHorizontal size={24} /></span>
      </header>
      <div className="settings-shell">
        <SettingsSidebar />
        <div className="settings-body"><Outlet /></div>
      </div>
    </section>
  );
}