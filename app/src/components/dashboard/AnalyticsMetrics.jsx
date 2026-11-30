import { Activity, CheckCheck, HardDrive, TrendingUp } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import { formatBytes } from '@/lib/account';

export default function AnalyticsMetrics({ data }) {
  const { t, language } = usePreferences();
  const number = value => Number(value).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 });
  const metrics = [
    [Activity, t('Total konversi', 'Total conversions'), number(data.total), data.growth === null ? t('Belum ada aktivitas pada periode pembanding.', 'No activity in the previous period.') : `${data.growth >= 0 ? '+' : ''}${number(data.growth)}% ${t('dibanding periode sebelumnya', 'vs. previous period')}`],
    [CheckCheck, t('Tingkat keberhasilan', 'Success rate'), data.rate === null ? '—' : `${number(data.rate)}%`, t(`${data.status.success || 0} berhasil · ${data.status.failed || 0} gagal`, `${data.status.success || 0} successful · ${data.status.failed || 0} failed`)],
    [HardDrive, t('Volume file masuk', 'Input file volume'), formatBytes(data.input), t('Total ukuran masukan yang tercatat, bukan pemakaian storage.', 'Recorded input size, not storage usage.')],
    [TrendingUp, t('Rata-rata harian', 'Daily average'), number(data.total / data.days), t(`Konversi per hari dalam periode ${data.days} hari.`, `Conversions per day over the ${data.days}-day period.`)],
  ];
  return <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">{metrics.map(([Icon, label, value, detail]) => <article key={label} className="bg-card border-2 border-ink p-5 min-w-0"><div className="flex items-center justify-between gap-3 mb-5"><span className="text-xs font-bold text-muted-foreground">{label}</span><Icon size={17} className="text-primary shrink-0" aria-hidden="true" /></div><strong className="block text-3xl font-extrabold tracking-tight mb-3 break-words">{value}</strong><p className="text-xs text-muted-foreground m-0 leading-relaxed">{detail}</p></article>)}</div>;
}