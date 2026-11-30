import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AnalyticsCard, { chartTooltip } from '@/components/dashboard/AnalyticsCard';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function AnalyticsToolUsage({ data }) {
  const { t } = usePreferences();
  return (
    <AnalyticsCard title={t('Tool paling populer', 'Most popular tools')} subtitle={t(`Delapan tool teratas dari konversi yang tercatat selama ${data.days} hari.`, `Top eight tools from recorded conversions over ${data.days} days.`)}>
      {!data.top.length ? <p className="text-sm text-muted-foreground py-10 text-center">{t('Belum ada konversi untuk ditampilkan.', 'No conversions to display yet.')}</p> : <ResponsiveContainer width="100%" height={Math.max(170, data.top.length * 44)}>
        <BarChart data={data.top} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }} accessibilityLayer>
          <CartesianGrid stroke="hsl(var(--border) / .45)" strokeDasharray="3 5" horizontal={false} />
          <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
          <YAxis type="category" dataKey="name" width={130} axisLine={false} tickLine={false} tickFormatter={name => name.length > 21 ? `${name.slice(0, 20)}…` : name} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
          <Tooltip contentStyle={chartTooltip} formatter={value => [value, t('Konversi', 'Conversions')]} cursor={{ fill: 'hsl(var(--muted) / .5)' }} />
          <Bar dataKey="count" fill="hsl(var(--primary))" maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>}
    </AnalyticsCard>
  );
}