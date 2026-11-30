import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { STATUS_COLORS } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsStatus({ data }) {
  const { t } = usePreferences();
  const names = { success: t('Berhasil', 'Successful'), failed: t('Gagal', 'Failed'), processing: t('Diproses', 'Processing') };
  const rows = ['success', 'failed', 'processing'].map(key => ({ key, name: names[key], value: data.status[key] || 0 }));
  return <AnalyticsCard title={t('Hasil pemrosesan', 'Processing outcomes')} subtitle={t('Rasio keberhasilan dihitung dari proses selesai; proses berjalan tidak termasuk.', 'Success rate uses completed attempts; in-progress items are excluded.')}>
    {!data.total ? <p className="text-sm text-muted-foreground py-20 text-center">{t('Belum ada hasil pemrosesan.', 'No processing outcomes yet.')}</p> : <>
      <ResponsiveContainer width="100%" height={180}><PieChart accessibilityLayer><Pie data={rows.filter(row => row.value)} dataKey="value" nameKey="name" innerRadius={52} outerRadius={76} stroke="hsl(var(--card))" strokeWidth={3} isAnimationActive={false}>{rows.filter(row => row.value).map(row => <Cell key={row.key} fill={STATUS_COLORS[row.key]} />)}</Pie><Tooltip contentStyle={chartTooltip} /></PieChart></ResponsiveContainer>
      <ul className="m-0 p-0 list-none space-y-3">{rows.map(row => <li key={row.key} className="flex justify-between gap-3 text-xs"><span className="flex items-center gap-2"><svg width="9" height="9" aria-hidden="true"><rect width="9" height="9" fill={STATUS_COLORS[row.key]} /></svg>{row.name}</span><span><strong>{row.value}</strong><span className="ml-3 text-muted-foreground">{(row.value / data.total * 100).toFixed(1)}%</span></span></li>)}</ul>
    </>}
  </AnalyticsCard>;
}