import { useState } from 'react';
import { Languages, Moon, Sun, LoaderCircle } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import '@/components/preferences/appearance.css';

export default function AppearanceControls({ compact = false }) {
  const { language, theme, change, t } = usePreferences();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const save = async patch => {
    setSaving(true); setError('');
    try { await change(patch); }
    catch (e) { setError(e.message || t('Pilihan belum tersimpan. Coba lagi.', 'Could not save your choice. Please retry.')); }
    finally { setSaving(false); }
  };
  const themeLabel = theme === 'dark' ? t('Mode gelap', 'Dark mode') : t('Mode terang', 'Light mode');
  return (
    <div className={`appearance-controls ${compact ? 'is-compact' : 'is-settings'}`} aria-busy={saving}>
      <label className="appearance-language">
        <Languages size={17} aria-hidden="true" />
        <span className="sr-only">{t('Bahasa inti website', 'Website interface language')}</span>
        <select value={language} disabled={saving} onChange={e => save({ ui_language: e.target.value })}>
          <option value="id">{compact ? 'ID' : 'Bahasa Indonesia'}</option>
          <option value="en">{compact ? 'EN' : 'English'}</option>
        </select>
      </label>
      <button type="button" className="appearance-toggle" disabled={saving} aria-pressed={theme === 'dark'}
        title={theme === 'dark' ? t('Beralih ke mode terang', 'Switch to light mode') : t('Beralih ke mode gelap', 'Switch to dark mode')}
        onClick={() => save({ ui_theme: theme === 'dark' ? 'light' : 'dark' })}>
        {saving ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : theme === 'dark' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
        <span className={compact ? 'sr-only' : ''}>{themeLabel}</span>
      </button>
      {error && <span className="appearance-error" role="alert">{error}</span>}
    </div>
  );
}