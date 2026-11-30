import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { chartGrid, chartTick, dayLabel } from '@/components/dashboard/analyticsData';

export default function RevenueTrend({ data }) {
  return <AnalyticsCard title="Tren pendapatan harian" subtitle="Pembayaran lunas dalam IDR, berdasarkan tanggal pencatatan pembayaran.">
    {!data.count ? <p className="text-sm text-muted-foreground py-20 text-center">Belum ada pembayaran lunas pada periode ini.</p> : <ResponsiveContainer width="100%" height={260}><AreaChart data={data.series} margin={{ top: 12, right: 12, bottom: 8, left: 0 }} accessibilityLayer>
      <CartesianGrid stroke={chartGrid} strokeDasharray="3 5" vertical={false} /><XAxis dataKey="date" tickFormatter={date => dayLabel(date)} minTickGap={30} axisLine={false} tickLine={false} tick={chartTick} /><YAxis tickFormatter={value => Intl.NumberFormat('id-ID', { notation: 'compact' }).format(value)} axisLine={false} tickLine={false} tick={chartTick} /><Tooltip contentStyle={chartTooltip} labelFormatter={date => dayLabel(date)} formatter={value => [`Rp ${Number(value).toLocaleString('id-ID')}`, 'Pendapatan']} /><Area type="monotone" dataKey="amount" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.15} strokeWidth={2.5} strokeLinecap="round" dot={data.series.length === 1 ? { r: 5 } : false} isAnimationActive={false} />
    </AreaChart></ResponsiveContainer>}
  </AnalyticsCard>;
}