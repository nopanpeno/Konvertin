import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageSquareQuote, LoaderCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import SectionHeading from '@/components/home/SectionHeading';
import TestimonialCard from '@/components/home/TestimonialCard';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function Testimonials() {
  const { t } = usePreferences();
  const { data, error, isPending } = useQuery({ queryKey: ['home-testimonials'], retry: false,
    queryFn: () => base44.entities.Review.filter({ rating: { $gte: 4 }, comment: { $regex: '\\S' } }, { sort: '-created_date', limit: 3 }),
  });
  return (
    <section className="block bg-home-tint" id="testimoni" aria-label={t('Testimoni pengguna', 'User testimonials')}>
      <div className="wrap home-section-wrap">
        <SectionHeading number="02" kicker={t('SUARA PENGGUNA', 'USER VOICES')} title={t('Pengalaman mereka, apa adanya.', 'Real experiences, in their own words.')} intro={t('Ulasan dari pengguna tool Konvertin. Tanpa testimoni buatan.', 'Reviews from Konvertin tool users. No fabricated testimonials.')} />
        {isPending ? <p role="status" className="flex items-center gap-3 p-6 border-[3px] border-ink bg-card"><LoaderCircle className="animate-spin" size={20} />{t('Memuat ulasan pengguna…', 'Loading user reviews…')}</p> : data?.items.length ? <div className="grid md:grid-cols-3 gap-6">{data.items.map(review => <TestimonialCard key={review.id} review={review} />)}</div> : <div className="border-[3px] border-ink bg-card shadow-neu p-7 sm:p-9 flex items-start gap-5 flex-wrap"><MessageSquareQuote size={36} className="text-primary shrink-0" aria-hidden="true" /><div className="flex-1 min-w-0"><h3 id="testimonials-title">{error ? t('Ulasan belum dapat ditampilkan.', 'Reviews are currently unavailable.') : t('Pengalaman pertamamu berarti.', 'Your first experience matters.')}</h3><p className="text-sm text-muted-foreground max-w-xl">{t('Belum ada testimoni yang dapat ditampilkan. Coba salah satu tool, lalu bagikan rating dan ulasanmu di halaman tool tersebut.', 'There are no testimonials to display yet. Try a tool, then share your rating and review on its page.')}</p><Link className="btn-neu ghost sm" to="/tool/konversi-gambar#tool-reviews-title">{t('Tulis ulasan pertama', 'Write the first review')}</Link></div></div>}
      </div>
    </section>
  );
}