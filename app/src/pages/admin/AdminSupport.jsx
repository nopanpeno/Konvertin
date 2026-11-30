import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatDateTime } from '@/lib/account';
import { logAdmin } from '@/lib/account';

export default function AdminSupport() {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState(null);
  const [replyForm, setReplyForm] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Feedback.filter({}, { sort: '-created_date', limit: 50 });
      setFeedbacks(items || []);
    } catch (e) { setErr('Gagal memuat laporan: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const saveReply = async (fb) => {
    await base44.entities.Feedback.update(fb.id, { status: 'resolved', reply: replyForm[fb.id] ?? fb.reply ?? '' });
    setMsg('Laporan ditandai selesai dan balasan terkirim ke dashboard pengguna.');
    logAdmin(user.email, 'balas_laporan', fb.subject);
    load();
  };

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Layanan pelanggan</p><h2>Laporan dan permintaan bantuan</h2></div></div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {!feedbacks ? <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /> : feedbacks.length === 0 ? (
        <p className="muted">Belum ada laporan atau permintaan bantuan.</p>
      ) : (
        <div className="support-admin-list">
          {feedbacks.map(f => (
            <div key={f.id} className="account-card" style={{ margin: 0 }}>
              <strong>{f.subject}</strong> <span className={`status-pill ${f.status}`}>{f.status === 'open' ? 'Terbuka' : f.status === 'in_progress' ? 'Ditangani' : 'Selesai'}</span>
              <p className="muted" style={{ margin: '4px 0' }}>{f.user_name ? `${f.user_name} · ` : ''}{f.user_email} · {formatDateTime(f.created_date)}</p>
              <p style={{ margin: '0 0 10px' }}>{f.message}</p>
              {f.status !== 'resolved' ? (
                <form onSubmit={e => { e.preventDefault(); saveReply(f); }}>
                  <label>Balasan + tandai selesai<input value={replyForm[f.id] ?? ''} onChange={e => setReplyForm({ ...replyForm, [f.id]: e.target.value })} /></label>
                  <button className="btn-neu sm" type="submit">Kirim balasan</button>
                </form>
              ) : f.reply ? (
                <p style={{ margin: 0 }}><b>Balasan terkirim:</b> {f.reply}</p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}