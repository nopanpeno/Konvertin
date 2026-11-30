import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import { Stars } from '@/components/tool/Stars';

export default function ReviewForm({ tool, mine, submission }) {
  const { user } = useAuth();
  const { t } = usePreferences();
  const [form, setForm] = useState({ rating: 0, comment: '' });
  useEffect(() => { setForm({ rating: mine.data?.rating || 0, comment: mine.data?.comment || '' }); }, [tool.slug, user?.id, mine.data?.id, mine.data?.rating, mine.data?.comment]);
  const login = `/login?returnTo=${encodeURIComponent(`/tool/${tool.slug}`)}`;
  return (
    <form className="panel p-5 border-2" onSubmit={e => { e.preventDefault(); submission.mutate(form); }}>
      <h3 className="text-lg mb-2">{t('Nilai hasil konversi', 'Rate your conversion')}</h3>
      {!user ? <p className="text-sm m-0">{t('Sudah mencoba tool ini?', 'Tried this tool?')} <Link to={login} className="font-bold underline">{t('Masuk untuk memberi ulasan.', 'Sign in to leave a review.')}</Link></p> : <>
        <p className="text-sm text-muted-foreground mb-4">{t('Bagikan penilaian, pengalaman, atau saranmu.', 'Share your rating, experience or suggestions.')}</p>
        <Stars value={form.rating} disabled={submission.isPending || mine.isPending} onSelect={rating => { submission.reset(); setForm(previous => ({ ...previous, rating })); }} />
        <label className="block font-bold text-sm mt-5" htmlFor="tool-review-comment">{t('Komentar atau saran', 'Comment or suggestion')}</label>
        <textarea id="tool-review-comment" className="neu-input mt-2 border-2" rows={4} maxLength={500} value={form.comment} disabled={submission.isPending || mine.isPending}
          placeholder={t('Bagaimana hasil konversinya? (opsional)', 'How was your conversion? (optional)')}
          onChange={e => { submission.reset(); setForm(previous => ({ ...previous, comment: e.target.value })); }} />
        <p className="text-xs text-muted-foreground text-right mt-2">{form.comment.length}/500</p>
        <button type="submit" className="btn-neu w-full mt-3" disabled={submission.isPending || mine.isPending || !!mine.error || !form.rating}>{submission.isPending ? t('Menyimpan…', 'Saving…') : mine.data ? t('Perbarui ulasan', 'Update review') : t('Kirim ulasan', 'Post review')}</button>
        {submission.isSuccess && <p role="status" className="text-ok text-sm font-bold mt-3">{t('Ulasan tersimpan dan daftar telah diperbarui.', 'Review saved and the list has been updated.')}</p>}
        {(submission.error || mine.error) && <p role="alert" className="text-destructive text-sm mt-3">{(submission.error || mine.error).message}</p>}
        <p className="text-xs text-muted-foreground mt-4 mb-0">{t('Nama dan ulasanmu terlihat publik. Satu ulasan per akun untuk setiap tool; bisa diperbarui kapan saja. Jangan sertakan data pribadi atau isi file rahasia.', 'Your name and review are public. One review per account per tool; you can update it anytime. Do not include personal information or confidential file content.')}</p>
      </>}
    </form>
  );
}