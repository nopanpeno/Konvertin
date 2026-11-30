import { LoaderCircle, Star } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function RatingSummary({ summary }) {
  const { t } = usePreferences();
  if (summary.isPending) return <p className="text-sm text-muted-foreground flex gap-2 items-center" role="status"><LoaderCircle size={18} className="animate-spin" />{t('Memuat rating…', 'Loading ratings…')}</p>;
  if (summary.error) return <p className="text-sm text-muted-foreground">{t('Ringkasan rating belum dapat dimuat.', 'The rating summary is unavailable.')}</p>;
  const count = summary.data?.count || 0, average = Number(summary.data?.avg_rating || 0);
  return (
    <div className="grid sm:grid-cols-[auto_minmax(0,1fr)] gap-6 border-[3px] border-ink bg-card p-6 shadow-neu-sm mb-7">
      <div className="sm:pr-8 sm:border-r-2 border-border"><strong className="block text-5xl font-extrabold tracking-tight mb-3">{count ? average.toFixed(1) : '—'}<span className="text-base font-medium text-muted-foreground ml-2">/ 5</span></strong><div className="inline-flex gap-1 text-primary mb-2" aria-label={count ? `${average.toFixed(1)} / 5` : t('Belum ada rating', 'No ratings yet')}>{[1, 2, 3, 4, 5].map(value => <Star key={value} size={17} fill={value <= Math.round(average) ? 'currentColor' : 'none'} aria-hidden="true" />)}</div><p className="text-xs text-muted-foreground m-0">{count} {t('penilaian pengguna', 'user ratings')}</p></div>
      <div className="grid gap-2 max-w-lg">{[5, 4, 3, 2, 1].map(rating => { const value = summary.data?.distribution?.[rating] || 0; return <div key={rating} className="flex items-center gap-3 text-xs" aria-label={`${rating} ${t('bintang', 'stars')}: ${value}`}><span className="font-bold w-8 shrink-0 inline-flex items-center gap-1">{rating}<Star size={11} aria-hidden="true" /></span><div className="h-2.5 bg-muted flex-1"><span className="block h-full bg-primary" style={{ width: `${count ? value / count * 100 : 0}%` }} /></div><span className="text-muted-foreground w-8 text-right">{value}</span></div>; })}</div>
    </div>
  );
}