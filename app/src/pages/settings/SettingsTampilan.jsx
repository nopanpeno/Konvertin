import AppearanceControls from '@/components/preferences/AppearanceControls';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function SettingsTampilan() {
  const { t } = usePreferences();
  return (
    <div className="account-card">
      <h2>{t('Tampilan & bahasa', 'Appearance & language')}</h2>
      <p className="hint">{t('Personalisasi ruang kerjamu. Pilihan di sini dan di navbar selalu menggunakan pengaturan yang sama.', 'Personalize your workspace. These controls and the navbar share the same preferences.')}</p>
      <h3>{t('Bahasa antarmuka & tema', 'Interface language & theme')}</h3>
      <AppearanceControls />
      <div className="notice">
        <b>{t('Tersimpan otomatis', 'Saved automatically')}</b>
        <span>{t('Pilihan disimpan pada akun dan browser ini, lalu tetap digunakan saat berpindah halaman atau membuka kembali Konvertin.', 'Your choices are saved to your account and this browser, and remain active when you switch pages or return to Konvertin.')}</span>
      </div>
      <p className="hint">{t('Bahasa Inggris diterapkan pada navigasi, tombol utama, dan informasi inti. Panduan detail serta nama tool belum seluruhnya diterjemahkan.', 'English applies to navigation, key actions and essential information. Detailed guides and tool names are not fully translated.')}</p>
    </div>
  );
}