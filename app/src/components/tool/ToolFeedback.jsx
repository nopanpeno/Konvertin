import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, Send } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function ToolFeedback({ tool }) {
  const { user, isAuthenticated } = useAuth();
  const { t } = usePreferences();
  const [form, setForm] = useState({ category: 'feedback', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await base44.entities.Feedback.create({
        category: form.category,
        subject: form.subject.trim() || t(`Masukan tool ${tool.title}`, `Feedback for ${tool.title}`),
        message: `[tool: ${tool.slug}] ${form.message.trim()}`,
        user_email: user.email,
        user_name: user.display_name || user.full_name || user.email,
        status: 'open',
      });
      setForm({ category: 'feedback', subject: '', message: '' });
      setDone(true);
    } catch (e2) {
      setErr(e2.message || t('Gagal mengirim. Coba lagi.', 'Could not send. Please retry.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-[72px] max-w-[68ch]" aria-labelledby="tool-feedback-title">
      <h2 id="tool-feedback-title" className="chip-h2">{t('Ada masukan atau bug?', 'Feedback or a bug?')}</h2>
      <div className="border-[3px] border-ink bg-card shadow-neu-sm p-6">
        <p className="m-0 mb-5 text-[0.97rem]">
          {t(
            'Proses konversi tidak berjalan mulus, atau ada ide perbaikan? Tulis di sini — laporanmu langsung tersimpan dan ditinjau tim Konvertin di dashboard admin.',
            'Conversion not smooth, or an idea to improve this tool? Write it here — your report is saved and reviewed by the Konvertin team in the admin dashboard.',
          )}
        </p>
        {done && (
          <p className="notice" role="status"><b>{t('Terima kasih!', 'Thanks!')}</b>
            <span>{t('Masukanmu sudah terkirim dan bisa dipantau tim kami. Balasan akan muncul di dashboard akunmu.', 'Your feedback was sent and is being monitored. Replies appear in your account dashboard.')}</span>
          </p>
        )}
        {err && <p className="notice err mb-5" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
        {!isAuthenticated ? (
          <p className="m-0">
            {t('Masuk dulu untuk mengirim masukan.', 'Sign in first to send feedback.')}{' '}
            <Link className="font-bold underline" to="/login">{t('Masuk / Daftar', 'Sign in / Sign up')}</Link>
          </p>
        ) : (
          <form onSubmit={submit}>
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <label className="grid gap-1.5 font-bold text-[0.9rem]">{t('Jenis', 'Kind')}
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="feedback">{t('Masukan / saran', 'Feedback / suggestion')}</option>
                  <option value="bug">{t('Laporkan bug', 'Report a bug')}</option>
                </select>
              </label>
              <label className="grid gap-1.5 font-bold text-[0.9rem]">{t('Judul (opsional)', 'Title (optional)')}
                <input value={form.subject} maxLength={120} placeholder={t(`Masukan tool ${tool.title}`, `Feedback for ${tool.title}`)} onChange={e => setForm({ ...form, subject: e.target.value })} />
              </label>
            </div>
            <label className="grid gap-1.5 font-bold text-[0.9rem] mb-5">{t('Pesan', 'Message')}
              <textarea rows={4} required maxLength={5000} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} />
            </label>
            <button type="submit" className="btn-neu sm" disabled={busy}>
              {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
              {busy ? t('Mengirim…', 'Sending…') : t('Kirim masukan', 'Send feedback')}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}