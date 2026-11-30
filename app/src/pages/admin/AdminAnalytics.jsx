import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import AnalyticsToolbar from '@/components/dashboard/AnalyticsToolbar';
import ConversionReport from '@/components/dashboard/ConversionReport';
import RevenueReport from '@/components/dashboard/RevenueReport';
import useConversionAnalytics from '@/components/dashboard/useConversionAnalytics';
import useRevenueReport from '@/components/dashboard/useRevenueReport';

export default function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const conversions = useConversionAnalytics(null, days, true);
  const revenue = useRevenueReport(days);
  const refresh = () => Promise.all([conversions.refetch(), revenue.refetch()]);
  return (
    <section className="pt-8" aria-labelledby="admin-analytics-title">
      <header className="flex justify-between items-start gap-5 flex-wrap mb-8"><div><p className="eyebrow flex items-center gap-2"><BarChart3 size={15} aria-hidden="true" />CONTROL CENTER / LAPORAN</p><h2 id="admin-analytics-title" className="text-3xl mb-3">Analitik & laporan</h2><p className="text-sm text-muted-foreground max-w-xl m-0 leading-relaxed">Satu tampilan untuk tren konversi, hasil proses, tool populer, format, volume file, dan pendapatan. Seluruh angka berasal dari aktivitas yang tercatat.</p></div><AnalyticsToolbar days={days} setDays={setDays} refreshing={conversions.isFetching || revenue.isFetching} refresh={refresh} /></header>
      <ConversionReport query={conversions} admin />
      <RevenueReport query={revenue} />
    </section>
  );
}