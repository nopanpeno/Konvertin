import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { reportRange, emptyDays } from '@/components/dashboard/analyticsData';

export default function useRevenueReport(days) {
  return useQuery({ queryKey: ['revenue-report', days], retry: false, queryFn: async () => {
    const range = reportRange(days), query = { currency: 'IDR', created_date: { $gte: range.start, $lte: range.end } };
    const paid = { ...query, status: 'paid' };
    const [trend, plans, statuses] = await Promise.all([
      base44.entities.Payment.aggregate({ query: paid, dateBucket: { field: 'created_date', unit: 'day' }, sum: ['amount'] }),
      base44.entities.Payment.aggregate({ query: paid, groupBy: 'plan', sum: ['amount'], sort: '-sum_amount' }),
      base44.entities.Payment.aggregate({ query, groupBy: 'status' }),
    ]);
    const series = emptyDays(range.start, days), byDate = Object.fromEntries(trend.rows.map(row => [String(row.created_date).slice(0, 10), row.sum_amount || 0]));
    series.forEach(row => { row.amount = byDate[row.date] || 0; });
    return { series, plans: plans.rows.map(row => ({ name: (row.plan || 'Tidak tercatat').toUpperCase(), amount: row.sum_amount || 0, count: row.count })), statuses: Object.fromEntries(statuses.rows.map(row => [row.status, row.count])), total: plans.rows.reduce((sum, row) => sum + (row.sum_amount || 0), 0), count: plans.rows.reduce((sum, row) => sum + row.count, 0) };
  } });
}