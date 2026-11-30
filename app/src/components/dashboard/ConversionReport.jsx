import { LoaderCircle } from 'lucide-react';
import AnalyticsMetrics from '@/components/dashboard/AnalyticsMetrics';
import AnalyticsTrend from '@/components/dashboard/AnalyticsTrend';
import AnalyticsCategories from '@/components/dashboard/AnalyticsCategories';
import AnalyticsToolUsage from '@/components/dashboard/AnalyticsToolUsage';
import AnalyticsStatus from '@/components/dashboard/AnalyticsStatus';
import AnalyticsFormats from '@/components/dashboard/AnalyticsFormats';
import AnalyticsVolume from '@/components/dashboard/AnalyticsVolume';
import AnalyticsToolTable from '@/components/dashboard/AnalyticsToolTable';
import { dayLabel } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function ConversionReport({ query, admin = false, compact = false }) {
  const { t, language } = usePreferences();
  if (query.isPending) return <div role="status" className="border-2 border-ink bg-card p-10 flex items-center gap-3 text-muted-foreground text-sm"><LoaderCircle size={20} className="animate-spin" />{t('Memuat laporan aktivitas…', 'Loading activity report…')}</div>;
  if (query.error) return <p className="notice err" role="alert">{t('Laporan belum dapat dimuat.', 'The report could not be loaded.')} {query.error.message}</p>;
  const data = query.data;
  return (
    <div aria-busy={query.isFetching}>
      <AnalyticsMetrics data={data} />
      <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 mb-5"><AnalyticsTrend data={data} />{compact ? <AnalyticsStatus data={data} /> : <AnalyticsCategories data={data} />}</div>
      {!compact && <><div className="grid xl:grid-cols-2 gap-5 mb-5"><AnalyticsToolUsage data={data} /><AnalyticsStatus data={data} /></div><div className="grid xl:grid-cols-2 gap-5 mb-5"><AnalyticsVolume data={data} /><AnalyticsFormats data={data} /></div></>}
      {admin && <AnalyticsToolTable data={data} />}
      <div className="flex justify-between gap-3 flex-wrap mt-5 text-xs text-muted-foreground leading-relaxed"><span>{dayLabel(data.range.start.slice(0, 10), language)} – {dayLabel(data.range.end.slice(0, 10), language)} · {t('hari berdasarkan UTC', 'days use UTC')}</span><span>{t('Diperbarui', 'Updated')} {new Date(query.dataUpdatedAt).toLocaleTimeString(language === 'en' ? 'en-US' : 'id-ID', { hour: '2-digit', minute: '2-digit' })}</span></div>
      <p className="text-xs text-muted-foreground leading-relaxed mt-3 mb-0">{t('Laporan hanya mencakup konversi yang tersimpan sebagai riwayat. Aktivitas tanpa akun dan riwayat yang dihapus tidak termasuk.', 'Reports include saved conversion records only. Guest activity and deleted history are excluded.')}</p>
    </div>
  );
}