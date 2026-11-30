import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function useToolReviews(tool) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ['tool-reviews', tool.slug];
  const query = { tool_slug: tool.slug };
  const summary = useQuery({ queryKey: [...key, 'summary'], retry: false,
    queryFn: async () => {
      const [result, ratings] = await Promise.all([
        base44.entities.Review.aggregate({ query, avg: ['rating'] }),
        base44.entities.Review.aggregate({ query, groupBy: 'rating' }),
      ]);
      return { ...(result.rows?.[0] || { count: 0, avg_rating: 0 }), distribution: Object.fromEntries(ratings.rows.map(row => [row.rating, row.count])) };
    },
  });
  const list = useInfiniteQuery({ queryKey: [...key, 'list'], initialPageParam: null, retry: false,
    queryFn: ({ pageParam }) => base44.entities.Review.filter(query, { sort: '-created_date', limit: 6, ...(pageParam ? { cursor: pageParam } : {}) }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
  const mine = useQuery({ queryKey: [...key, 'mine', user?.id], enabled: !!user, retry: false,
    queryFn: async () => (await base44.entities.Review.filter({ ...query, created_by_id: user.id }, { limit: 1 })).items[0] || null,
  });
  const submission = useMutation({
    mutationFn: async form => {
      if (!user) throw new Error('Masuk terlebih dahulu untuk mengirim ulasan.');
      if (!Number.isInteger(form.rating) || form.rating < 1 || form.rating > 5) throw new Error('Pilih rating 1 sampai 5.');
      const payload = { ...query, tool_title: tool.title, rating: form.rating, comment: form.comment.trim().slice(0, 500),
        user_email: user.email, user_name: user.display_name || user.full_name || 'Pengguna' };
      const { items } = await base44.entities.Review.filter({ ...query, created_by_id: user.id }, { limit: 1 });
      return items[0] ? base44.entities.Review.update(items[0].id, payload) : base44.entities.Review.create(payload);
    },
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: key }), client.invalidateQueries({ queryKey: ['home-testimonials'] })]),
  });
  return { summary, list, mine, submission };
}