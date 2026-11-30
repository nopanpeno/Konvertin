import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function StoragePreference() {
  const { user, updateUser } = useAuth();
  const { t } = usePreferences();
  const [enabled, setEnabled] = useState(user?.pref_store_results !== false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { setEnabled(user?.pref_store_results !== false); }, [user?.id, user?.pref_store_results]);
  const save = async event => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      await updateUser({ pref_store_results: enabled });
      setMessage(t('Pengaturan penyimpanan tersimpan.', 'Storage preference saved.'));
    } catch (e) { setError(e.message || t('Gagal menyimpan.', 'Could not save.')); }
    finally { setSaving(false); }
  };
  return (
    <form className="settings-subsection" onSubmit={save}>
      <h3>{t('Penyimpanan hasil', 'Result storage')}</h3>
      <label className="check-label"><input type="checkbox" checked={enabled} disabled={saving} onChange={e => { setEnabled(e.target.checked); setMessage(''); }} />{t('Simpan hasil untuk diunduh ulang dari riwayat', 'Save results for downloading again from history')}</label>
      <p className="hint">{t('Jika aktif, hasil konversi berikutnya disimpan secara privat. Jika dimatikan, hasil hanya tersedia di tab konversi; catatan aktivitas tetap tersimpan. File lama tidak terhapus.', 'When enabled, future conversion results are stored privately. When disabled, results remain only in the conversion tab; activity records are still saved. Existing files are not deleted.')}</p>
      <button type="submit" className="btn-neu sm" disabled={saving}>{saving ? t('Menyimpan…', 'Saving…') : t('Simpan pengaturan', 'Save settings')}</button>
      {message && <p className="hint text-ok" role="status">{message}</p>}
      {error && <p className="notice err" role="alert">{error}</p>}
    </form>
  );
}