import { usePreferences } from '@/components/preferences/PreferencesProvider';
import useToolReviews from '@/components/tool/useToolReviews';
import ReviewForm from '@/components/tool/ReviewForm';
import ReviewList from '@/components/tool/ReviewList';
import RatingSummary from '@/components/tool/RatingSummary';

export default function ToolRating({ tool }) {
  const { t } = usePreferences();
  const { summary, list, mine, submission } = useToolReviews(tool);
  return (
    <section className="mt-16 pt-8 border-t-[3px] border-ink" aria-labelledby="tool-reviews-title">
      <header className="mb-7"><p className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground mb-3">{t('PENGALAMAN PENGGUNA', 'USER EXPERIENCES')}</p><h2 id="tool-reviews-title" className="text-2xl mb-3 scroll-mt-28">{t('Rating & ulasan', 'Ratings & reviews')}</h2><p className="text-muted-foreground text-sm m-0">{t('Bagaimana hasil konversinya? Penilaianmu membantu pengguna lain memilih tool yang tepat.', 'How did your conversion turn out? Your review helps others choose the right tool.')}</p></header>
      <RatingSummary summary={summary} />
      <div className="grid md:grid-cols-[minmax(0,1fr)_340px] gap-7 items-start"><ReviewList list={list} /><ReviewForm tool={tool} mine={mine} submission={submission} /></div>
    </section>
  );
}