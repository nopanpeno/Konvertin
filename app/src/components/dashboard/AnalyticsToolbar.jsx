import { RefreshCw } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsToolbar({ days, setDays, refreshing, refresh }) {
  const { t } = usePreferences();
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="inline-flex border-2 border-ink bg-card" role="group" aria-label={t('Periode laporan', 'Report period')}>
        {[1, 7, 30, 90].map(value => <button key={value} type="button" onClick={() => setDays(value)} aria-pressed={days === value} className={`px-3 py-2.5 text-xs font-bold border-r border-ink last:border-r-0 focus-visible:outline focus-visible:outline-ring ${days === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>{value === 1 ? t('Hari ini (UTC)', 'Today (UTC)') : `${value} ${t('hari', 'days')}`}</button>)}
      </div>
      <button type="button" className="inline-flex items-center gap-2 border-2 border-ink bg-card text-foreground p-2.5 text-xs font-bold disabled:opacity-50" disabled={refreshing} onClick={refresh} aria-label={t('Perbarui laporan', 'Refresh report')}><RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /><span className="sr-only sm:not-sr-only">{t('Perbarui', 'Refresh')}</span></button>
    </div>
  );
}