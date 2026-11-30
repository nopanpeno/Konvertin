import { Link } from 'react-router-dom';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import StoragePreference from '@/components/settings/StoragePreference';
import HistoryCleanup from '@/components/settings/HistoryCleanup';

export default function SettingsPrivasi() {
  const { t } = usePreferences();
  return (
    <div className="account-card">
      <h2>{t('Privasi & riwayat', 'Privacy & history')}</h2>
      <p className="hint">{t('Kendalikan penyimpanan hasil dan catatan konversimu.', 'Control how your results and conversion records are saved.')}</p>
      <div className="actions">
        <Link className="btn-neu ghost sm" to="/privasi">{t('Kebijakan privasi', 'Privacy policy')}</Link>
        <Link className="btn-neu ghost sm" to="/profil/riwayat">{t('Kelola riwayat & hasil', 'Manage history & results')}</Link>
      </div>
      <div className="notice"><b>{t('Konversi di perangkatmu', 'Conversion on your device')}</b><span>{t('Tool browser memproses file asli di perangkatmu. Untuk akun yang mengaktifkan penyimpanan, salinan hasil diunggah ke penyimpanan privat agar dapat diunduh ulang.', 'Browser tools process original files on your device. If result storage is enabled on your account, a copy of the output is uploaded privately for downloading again.')}</span></div>
      <StoragePreference />
      <HistoryCleanup />
    </div>
  );
}