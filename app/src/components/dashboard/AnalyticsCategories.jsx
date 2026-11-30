import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { CHART_COLORS } from '@/components/dashboard/analyticsData';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsCategories({ data }) {
  const { t } = usePreferences();
  const leading = data.categories.slice(0, 4), rest = data.categories.slice(4).reduce((sum, row) => sum + row.value, 0);
  const rows = rest ? [...leading, { name: t('Lainnya', 'Others'), value: rest }] : leading;
  return (
    <AnalyticsCard title={t('Komposisi kategori', 'Category breakdown')} subtitle={t('Kategori teratas dan porsinya terhadap seluruh konversi dalam periode.', 'Top categories and their share of conversions in this period.')}>
      {!data.total ? <p className="text-sm text-muted-foreground py-20 text-center">{t('Belum ada aktivitas kategori.', 'No category activity yet.')}</p> : <>
        <div className="relative"><ResponsiveContainer width="100%" height={190}><PieChart accessibilityLayer><Pie data={rows} dataKey="value" nameKey="name" innerRadius={57} outerRadius={82} paddingAngle={3} stroke="hsl(var(--card))" strokeWidth={3} isAnimationActive={false}>{rows.map((row, index) => <Cell key={row.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}</Pie><Tooltip contentStyle={chartTooltip} formatter={value => [value, t('Konversi', 'Conversions')]} /></PieChart></ResponsiveContainer><div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><strong className="text-2xl font-extrabold">{data.categories.length}</strong><span className="text-xs text-muted-foreground">{t('kategori', 'categories')}</span></div></div>
        <ul className="m-0 p-0 list-none space-y-2.5">{rows.map((row, index) => <li key={row.name} className="flex justify-between items-center gap-3 text-xs"><span className="inline-flex items-center gap-2"><svg width="9" height="9" aria-hidden="true"><rect width="9" height="9" fill={CHART_COLORS[index % CHART_COLORS.length]} /></svg>{row.name}</span><span><strong>{row.value}</strong><span className="ml-3 text-muted-foreground">{(row.value / data.total * 100).toFixed(1)}%</span></span></li>)}</ul>
      </>}
    </AnalyticsCard>
  );
}