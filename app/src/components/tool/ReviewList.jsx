import { LoaderCircle, Star } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import { formatDateTime } from '@/lib/account';

export default function ReviewList({ list }) {
  const { t } = usePreferences();
  const items = list.data?.pages.flatMap(page => page.items) || [];
  if (list.isPending) return <p role="status" className="flex items-center gap-2 text-muted-foreground text-sm"><LoaderCircle size={18} className="animate-spin" />{t('Memuat ulasan…', 'Loading reviews…')}</p>;
  if (list.error && !items.length) return <p role="alert" className="notice">{[401, 403].includes(list.error.status) ? t('Masuk untuk melihat ulasan pengguna.', 'Sign in to view user reviews.') : list.error.message}</p>;
  if (!items.length) return <p className="border-2 border-dashed border-border bg-card p-6 text-muted-foreground text-sm" role="status">{t('Belum ada ulasan. Jadilah yang pertama membagikan pengalamanmu.', 'No reviews yet. Be the first to share your experience.')}</p>;
  return (
    <div className="space-y-4">
      {items.map(review => (
        <article key={review.id} className="bg-card border-2 border-ink shadow-neu-sm p-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <strong className="text-sm break-words">{review.user_name || t('Pengguna', 'User')}</strong>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold" aria-label={`${review.rating} / 5`}><Star size={15} className="text-primary fill-current" aria-hidden="true" />{review.rating}/5</span>
          </div>
          {review.comment && <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words mt-3 mb-2">{review.comment}</p>}
          <time className="text-xs text-muted-foreground" dateTime={review.created_date}>{formatDateTime(review.created_date)}</time>
        </article>
      ))}
      {list.hasNextPage && <button type="button" className="btn-neu ghost sm" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? t('Memuat…', 'Loading…') : t('Muat ulasan lainnya', 'Load more reviews')}</button>}
      {list.error && <p role="alert" className="text-destructive text-sm">{list.error.message}</p>}
    </div>
  );
}