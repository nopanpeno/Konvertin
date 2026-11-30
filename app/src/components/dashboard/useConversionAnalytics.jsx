import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { conversionReport, reportRange } from '@/components/dashboard/analyticsData';

export default function useConversionAnalytics(user, days = 30, admin = false) {
  const client = useQueryClient();
  useEffect(() => base44.entities.Conversion.subscribe(() => client.invalidateQueries({ queryKey: ['conversion-analytics'] })), [client]);
  return useQuery({ queryKey: ['conversion-analytics', admin ? 'admin' : user?.id, days], enabled: admin || !!user?.id, retry: false,
    queryFn: async () => {
      const range = reportRange(days), owner = admin ? {} : { created_by_id: user.id };
      const query = { ...owner, created_date: { $gte: range.start, $lte: range.end } };
      const [daily, summary, tools, formats, previous] = await Promise.all([
        base44.entities.Conversion.aggregate({ query, groupBy: 'status', dateBucket: { field: 'created_date', unit: 'day' }, sum: ['input_size', 'output_size'] }),
        base44.entities.Conversion.aggregate({ query, groupBy: 'status', sum: ['input_size', 'output_size'] }),
        base44.entities.Conversion.aggregate({ query, groupBy: 'tool_slug', sum: ['input_size', 'output_size'], sort: '-count', limit: 1000 }),
        base44.entities.Conversion.aggregate({ query: { ...query, status: 'success' }, groupBy: 'to_format', sort: '-count', limit: 8 }),
        base44.entities.Conversion.count({ ...owner, created_date: { $gte: range.previous, $lt: range.start } }),
      ]);
      return conversionReport({ daily, summary, tools, formats, previous }, range, days);
    },
  });
}