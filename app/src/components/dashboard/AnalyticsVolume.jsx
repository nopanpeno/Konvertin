import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { chartGrid, chartTick, dayLabel } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsVolume({ data }) {
  const { t, language } = usePreferences();
  return <AnalyticsCard title={t('Ukuran file masuk & hasil', 'Input & output file sizes')} subtitle={t('Volume harian dalam MB, hanya untuk konversi berhasil. Bukan ukuran storage.', 'Daily volume in MB, successful conversions only. Not storage usage.')}>
    {!data.status.success ? <p className="text-sm text-muted-foreground py-20 text-center">{t('Belum ada konversi berhasil pada periode ini.', 'No successful conversions in this period yet.')}</p> : <ResponsiveContainer width="100%" height={260}><BarChart data={data.series} margin={{ top: 12, right: 6, bottom: 8, left: -20 }} accessibilityLayer>
      <CartesianGrid stroke={chartGrid} strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={date => dayLabel(date, language)} minTickGap={30} axisLine={false} tickLine={false} tick={chartTick} /><YAxis axisLine={false} tickLine={false} tick={chartTick} />
      <Tooltip contentStyle={chartTooltip} labelFormatter={date => dayLabel(date, language)} formatter={(value, name) => [`${Number(value).toLocaleString(language === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 2 })} MB`, name]} /><Legend wrapperStyle={{ fontSize: 11, paddingTop: 16 }} />
      <Bar dataKey="inputMB" name={t('Masukan', 'Input')} fill="hsl(var(--chart-1))" maxBarSize={14} isAnimationActive={false} /><Bar dataKey="outputMB" name={t('Hasil', 'Output')} fill="hsl(var(--chart-2))" maxBarSize={14} isAnimationActive={false} />
    </BarChart></ResponsiveContainer>}
  </AnalyticsCard>;
}