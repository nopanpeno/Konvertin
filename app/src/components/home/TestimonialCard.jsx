import { Link } from 'react-router-dom';
import { Quote, Star } from 'lucide-react';

export default function TestimonialCard({ review }) {
  return (
    <figure className="m-0 flex h-full flex-col border-[3px] border-ink bg-card p-6 shadow-neu">
      <div className="flex items-center justify-between gap-3 mb-5"><span className="inline-flex gap-1 text-primary" aria-label={`${review.rating} dari 5 bintang`}>{[1, 2, 3, 4, 5].map(value => <Star key={value} size={17} fill={value <= review.rating ? 'currentColor' : 'none'} aria-hidden="true" />)}</span><Quote className="text-muted-foreground" size={26} aria-hidden="true" /></div>
      <blockquote className="m-0 mb-6 text-base leading-relaxed break-words whitespace-pre-wrap">{review.comment}</blockquote>
      <figcaption className="mt-auto border-t-2 border-ink pt-4"><strong className="block text-sm">{review.user_name || 'Pengguna Konvertin'}</strong><Link to={`/tool/${review.tool_slug}#tool-reviews-title`} className="text-xs font-bold text-primary underline underline-offset-4">{review.tool_title || 'Lihat ulasan tool'}</Link></figcaption>
    </figure>
  );
}