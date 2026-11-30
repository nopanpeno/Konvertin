import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { chartGrid, chartTick, dayLabel, STATUS_COLORS } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsTrend({ data }) {
  const { t, language } = usePreferences();
  const labels = { success: t('Berhasil', 'Successful'), failed: t('Gagal', 'Failed'), processing: t('Diproses', 'Processing') };
  return (
    <AnalyticsCard title={t('Tren konversi harian', 'Daily conversion trend')} subtitle={t(`${data.total} konversi dalam ${data.days} hari, dirinci menurut hasil proses.`, `${data.total} conversions over ${data.days} days, broken down by outcome.`)}>
      {!data.total ? <p className="text-sm text-muted-foreground py-20 text-center">{t('Belum ada aktivitas dalam periode ini. Grafik terisi dari konversi yang tercatat.', 'No activity in this period. Charts use recorded conversions.')}</p> : <ResponsiveContainer width="100%" height={285}>
        <AreaChart data={data.series} margin={{ top: 12, right: 8, bottom: 8, left: -25 }} accessibilityLayer>
          <CartesianGrid stroke={chartGrid} strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="date" tickFormatter={date => dayLabel(date, language)} axisLine={false} tickLine={false} minTickGap={30} tickMargin={12} tick={chartTick} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={chartTick} />
          <Tooltip contentStyle={chartTooltip} labelFormatter={date => dayLabel(date, language)} formatter={(value, key) => [value, labels[key]]} />
          <Legend formatter={key => labels[key]} wrapperStyle={{ fontSize: 11, paddingTop: 16 }} />
          {['success', 'failed', 'processing'].map(key => <Area key={key} type="monotone" dataKey={key} stackId="outcome" stroke={STATUS_COLORS[key]} fill={STATUS_COLORS[key]} fillOpacity={0.15} strokeWidth={2} strokeLinecap="round" dot={data.days === 1 ? { r: 5 } : false} activeDot={{ r: 4 }} isAnimationActive={false} />)}
        </AreaChart>
      </ResponsiveContainer>}
    </AnalyticsCard>
  );
}