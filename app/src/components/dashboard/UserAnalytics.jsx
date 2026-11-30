import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import useConversionAnalytics from '@/components/dashboard/useConversionAnalytics';
import AnalyticsToolbar from '@/components/dashboard/AnalyticsToolbar';
import ConversionReport from '@/components/dashboard/ConversionReport';

export default function UserAnalytics({ user, compact = false }) {
  const { t } = usePreferences();
  const [days, setDays] = useState(30);
  const query = useConversionAnalytics(user, days);
  return (
    <section className="dashboard-section" aria-labelledby="conversion-analytics-title">
      <div className="flex items-start justify-between flex-wrap gap-5 mb-7">
        <div><p className="eyebrow">{t('RINGKASAN AKTIVITAS', 'ACTIVITY OVERVIEW')}</p><h2 id="conversion-analytics-title" className="text-2xl mb-3">{t('Riwayat yang lebih mudah dipahami.', 'A clearer view of your history.')}</h2><p className="text-sm text-muted-foreground m-0 max-w-lg">{t('Lihat kapan kamu paling aktif, hasil prosesnya, dan tool yang sering membantu.', 'See your activity trends, processing outcomes, and most-used tools.')}</p></div>
        <AnalyticsToolbar days={days} setDays={setDays} refreshing={query.isFetching} refresh={() => query.refetch()} />
      </div>
      <ConversionReport query={query} compact={compact} />
      {!compact && <Link className="inline-flex items-center gap-2 text-sm font-bold text-primary mt-5 underline underline-offset-4" to="/profil/riwayat">{t('Buka semua riwayat konversi', 'View all conversion history')}<ArrowUpRight size={15} /></Link>}
    </section>
  );
}