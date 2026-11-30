import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { chartGrid, chartTick } from '@/components/dashboard/analyticsData';

export default function RevenuePlans({ data }) {
  return <AnalyticsCard title="Pendapatan per paket" subtitle="Perbandingan nilai pembayaran lunas tiap paket, dalam rupiah.">
    {!data.plans.length ? <p className="text-sm text-muted-foreground py-20 text-center">Belum ada pendapatan paket pada periode ini.</p> : <ResponsiveContainer width="100%" height={260}><BarChart data={data.plans} layout="vertical" margin={{ top: 12, right: 12, bottom: 8, left: 0 }} accessibilityLayer>
      <CartesianGrid stroke={chartGrid} strokeDasharray="3 5" horizontal={false} /><XAxis type="number" tickFormatter={value => Intl.NumberFormat('id-ID', { notation: 'compact' }).format(value)} axisLine={false} tickLine={false} tick={chartTick} /><YAxis dataKey="name" type="category" width={80} axisLine={false} tickLine={false} tick={chartTick} /><Tooltip contentStyle={chartTooltip} formatter={value => [`Rp ${Number(value).toLocaleString('id-ID')}`, 'Pendapatan']} cursor={{ fill: 'hsl(var(--muted))' }} /><Bar dataKey="amount" fill="hsl(var(--chart-2))" maxBarSize={22} isAnimationActive={false} />
    </BarChart></ResponsiveContainer>}
  </AnalyticsCard>;
}