import { useEffect, useRef } from 'react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function ToolSearch({ value, onChange }) {
  const input = useRef(null);
  const { t } = usePreferences();
  useEffect(() => {
    const focusSearch = event => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') || (event.key === '/' && !typing)) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);
  return (
    <div className="tool-browser">
      <div className="search">
        <label className="sr-only" htmlFor="q">{t('Cari tool', 'Search tools')}</label>
        <input ref={input} id="q" type="search" placeholder={t('Cari format atau tool...', 'Search formats or tools...')} autoComplete="off" value={value} onChange={event => onChange(event.target.value)} />
        <kbd aria-hidden="true">Ctrl K</kbd>
      </div>
      <span className="search-hint">{t('Pilih kategori untuk mulai menjelajah', 'Choose a category to explore')}</span>
    </div>
  );
}