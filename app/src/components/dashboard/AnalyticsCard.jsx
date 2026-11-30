export const chartTooltip = {
  background: 'hsl(var(--card))', color: 'hsl(var(--foreground))',
  border: '1px solid hsl(var(--border))', borderRadius: 0,
  fontSize: 12, boxShadow: '3px 3px 0 hsl(var(--ink))',
};

export default function AnalyticsCard({ title, subtitle, children }) {
  return (
    <article className="min-w-0 h-full border-2 border-ink bg-card shadow-neu-sm p-5 sm:p-6">
      <h3 className="text-base mb-2 leading-snug">{title}</h3>
      <p className="text-xs text-muted-foreground mb-6 leading-relaxed min-h-8">{subtitle}</p>
      {children}
    </article>
  );
}