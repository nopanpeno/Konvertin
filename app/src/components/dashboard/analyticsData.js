import { TOOL_BY_SLUG, CAT_LABEL } from '@/data/tools';

export const CHART_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];
export const STATUS_COLORS = { success: 'hsl(var(--ok))', failed: 'hsl(var(--err))', processing: 'hsl(var(--sky))' };
export const chartTick = { fill: 'hsl(var(--muted-foreground))', fontSize: 11 };
export const chartGrid = 'hsl(var(--border) / .35)';
export const dayLabel = (date, language = 'id') => new Date(`${date}T00:00:00Z`).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function reportRange(days) {
  const start = new Date(); start.setUTCHours(0, 0, 0, 0); start.setUTCDate(start.getUTCDate() - days + 1);
  const previous = new Date(start); previous.setUTCDate(previous.getUTCDate() - days);
  return { start: start.toISOString(), end: new Date().toISOString(), previous: previous.toISOString() };
}

export function emptyDays(start, days) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start); date.setUTCDate(date.getUTCDate() + index);
    return { date: date.toISOString().slice(0, 10), count: 0, success: 0, failed: 0, processing: 0, inputMB: 0, outputMB: 0, amount: 0 };
  });
}

export function conversionReport({ daily, summary, tools, formats, previous }, range, days) {
  const series = emptyDays(range.start, days), byDate = Object.fromEntries(series.map(row => [row.date, row]));
  daily.rows.forEach(row => {
    const day = byDate[String(row.created_date).slice(0, 10)];
    if (!day) return;
    day.count += row.count; day[row.status] = (day[row.status] || 0) + row.count;
    if (row.status === 'success') { day.inputMB += (row.sum_input_size || 0) / 1048576; day.outputMB += (row.sum_output_size || 0) / 1048576; }
  });
  const status = Object.fromEntries(summary.rows.map(row => [row.status, row.count]));
  const total = summary.rows.reduce((sum, row) => sum + row.count, 0), completed = (status.success || 0) + (status.failed || 0);
  const input = summary.rows.reduce((sum, row) => sum + (row.sum_input_size || 0), 0);
  const categories = {};
  tools.rows.forEach(row => { const name = CAT_LABEL[TOOL_BY_SLUG[row.tool_slug]?.cat] || 'Lainnya'; categories[name] = (categories[name] || 0) + row.count; });
  return { days, range, series, status, total, input, previous, rate: completed ? (status.success || 0) / completed * 100 : null,
    growth: previous ? (total - previous) / previous * 100 : null,
    categories: Object.entries(categories).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    top: tools.rows.slice(0, 8).map(row => ({ slug: row.tool_slug, name: TOOL_BY_SLUG[row.tool_slug]?.title || row.tool_slug, count: row.count, input: row.sum_input_size || 0, output: row.sum_output_size || 0 })),
    formats: formats.rows.map(row => ({ name: row.to_format || 'Tidak tercatat', count: row.count })),
  };
}