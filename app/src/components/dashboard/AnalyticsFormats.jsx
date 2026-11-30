import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { chartTick, chartGrid } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsFormats({ data }) {
  const { t } = usePreferences();
  return <AnalyticsCard title={t('Format hasil terpopuler', 'Most popular output formats')} subtitle={t('Delapan format yang paling banyak dihasilkan dari konversi berhasil.', 'Top eight output formats from successful conversions.')}>
    {!data.formats.length ? <p className="text-sm text-muted-foreground py-20 text-center">{t('Belum ada format hasil yang tercatat.', 'No output formats recorded yet.')}</p> : <ResponsiveContainer width="100%" height={Math.max(200, data.formats.length * 35)}><BarChart data={data.formats} layout="vertical" margin={{ top: 0, right: 18, left: 0, bottom: 0 }} accessibilityLayer>
      <CartesianGrid stroke={chartGrid} strokeDasharray="3 5" horizontal={false} /><XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={chartTick} /><YAxis dataKey="name" type="category" width={70} axisLine={false} tickLine={false} tick={chartTick} /><Tooltip contentStyle={chartTooltip} formatter={value => [value, t('Konversi', 'Conversions')]} cursor={{ fill: 'hsl(var(--muted))' }} /><Bar dataKey="count" fill="hsl(var(--chart-2))" maxBarSize={16} isAnimationActive={false} />
    </BarChart></ResponsiveContainer>}
  </AnalyticsCard>;
}