import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, ROLE_LABEL, getAccountState, formatIDR, formatDateTime } from '@/lib/account';
import '@/components/dashboard/dashboards.css';
import UserAnalytics from '@/components/dashboard/UserAnalytics';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

const PLAN_NAME = { basic: 'Basic', standard: 'Standard', premium: 'Premium', pro: 'Pro' };

function Stat({ label, value, small, children }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      {small && <small>{small}</small>}
      {children}
    </article>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { t } = usePreferences();
  const [acct, setAcct] = useState(null);
  const [payments, setPayments] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fbForm, setFbForm] = useState({ category: 'help', subject: '', message: '' });
  const [invoice, setInvoice] = useState(null);
  const invRef = useRef(null);

  const load = async () => {
    const [state, p, f, a, n] = await Promise.all([
      getAccountState(user),
      base44.entities.Payment.filter({ user_email: user.email }, { sort: '-created_date', limit: 20 }),
      base44.entities.Feedback.filter({}, { sort: '-created_date', limit: 20 }),
      base44.entities.Announcement.filter({ published: true }, { limit: 5 }),
      base44.entities.Notification.filter({ user_email: user.email }, { sort: '-created_date', limit: 10 }),
    ]);
    setAcct(state);
    setPayments(p.items || []);
    setFeedbacks(f.items || []);
    setAnnouncements(a.items || []);
    setNotifs(n.items || []);
  };

  useEffect(() => { load().catch(e => setErr('Gagal memuat data: ' + (e.message || ''))); }, []);

  // Verifikasi pembayaran setelah kembali dari Stripe Checkout
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const pay = urlParams.get('payment');
    const sessionId = urlParams.get('session_id');
    if (pay === 'success' && sessionId) {
      base44.functions.invoke('verifyCheckout', { session_id: sessionId })
        .then(() => {
          setMsg('Pembayaran berhasil! Paket Premium kamu sudah aktif.');
          window.history.replaceState({}, '', '/profil');
          load().catch(() => {});
        })
        .catch(() => setErr('Pembayaran tercatat, tapi verifikasi otomatis gagal. Admin bisa memastikannya di Pusat Admin.'));
    } else if (pay === 'cancelled') {
      setMsg('Pembayaran dibatalkan. Paket kamu tidak berubah.');
      window.history.replaceState({}, '', '/profil');
    }
  }, []);

  const startCheckout = async (period, plan = 'premium') => {
    setErr('');
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open('', '_blank') : null;
    if (isFramed && !tab) { setErr('Izinkan popup untuk melanjutkan ke halaman pembayaran.'); return; }
    if (tab) tab.opener = null;
    try {
      const res = await base44.functions.invoke('checkout', { period, plan });
      const url = res.data && res.data.url;
      if (!url) throw new Error('Checkout tidak tersedia');
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (e) {
      if (tab) tab.close();
      setErr('Pembayaran belum bisa diproses: ' + (e.message || 'coba lagi.'));
    }
  };

  const sendFeedback = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(''); setMsg('');
    try {
      await base44.entities.Feedback.create({
        user_email: user.email,
        user_name: user.display_name || user.full_name || user.email,
        ...fbForm,
        status: 'open',
      });
      setFbForm({ category: 'help', subject: '', message: '' });
      setMsg('Laporan terkirim. Tim Konvertin akan menindaklanjuti lewat dashboard ini.');
      const f = await base44.entities.Feedback.filter({}, { sort: '-created_date', limit: 20 });
      setFeedbacks(f.items || []);
    } catch (e2) {
      setErr('Gagal mengirim laporan: ' + (e2.message || ''));
    }
    setBusy(false);
  };

  const markNotifRead = async (n) => {
    await base44.entities.Notification.update(n.id, { read: true });
    setNotifs(prev => prev.map(x => (x.id === n.id ? { ...x, read: true } : x)));
  };

  const role = roleOf(user);
  const activeSub = acct && acct.activeSub;
  const pct = acct && acct.plan && acct.plan.daily_quota ? Math.min(100, Math.round((acct.used / acct.plan.daily_quota) * 100)) : 0;
  const statValue = v => (acct ? v : '…');

  return (
    <div className="account-wrap dashboard-page user-dashboard" style={{ paddingTop: 8 }}>
      <div className="account-hero account-card" style={{ marginTop: 18 }}>
        <div>
          <p className="eyebrow">Akun aktif</p>
          <h2>{user.display_name || user.full_name || 'Pengguna'}</h2>
          <p className="muted">{user.email}</p>
          <span className="status-pill pending">{ROLE_LABEL[role]}</span>
          {activeSub && <span className="status-pill active">{PLAN_NAME[activeSub.plan] || 'Premium'} aktif sampai {formatDateTime(activeSub.expires_date)}</span>}
        </div>
        <div className="hero-actions">
          <Link className="btn-neu" to="/#tool">{t('Mulai konversi', 'Start converting')}</Link>
          <Link className="btn-neu ghost" to="/profil/riwayat">{t('Riwayat', 'History')}</Link>
          <button type="button" className="btn-neu ghost" onClick={() => logout()}>{t('Keluar', 'Sign out')}</button>


        </div>
      </div>
      <div className={`role-strip role-${role}`}><span className="role-tag"><i aria-hidden="true" />Tampilan dashboard: {ROLE_LABEL[role]}</span></div>

      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}

      {announcements.map(a => (
        <div key={a.id} className="notice announcement-banner">
          <b>{a.kind === 'maintenance' ? 'Pemeliharaan' : a.kind === 'warning' ? 'Peringatan' : 'Pengumuman'}: {a.title}</b>
          <span>{a.message}</span>
        </div>
      ))}
      {notifs.filter(n => !n.read).map(n => (
        <div key={n.id} className={`notice announcement-banner${n.kind === 'critical' ? ' err' : ''}`}>
          <b>{n.kind === 'critical' ? 'Peringatan keras' : n.kind === 'warning' ? 'Peringatan' : 'Informasi'}: {n.title}</b>
          <span>{n.message}</span>
          <button type="button" className="btn-neu sm" style={{ marginTop: 8 }} onClick={() => markNotifRead(n)}>Tandai dibaca</button>
        </div>
      ))}

      <div className="stats-grid user-stats">
        <Stat label="Paket" value={statValue(acct && acct.plan.name)} small={activeSub ? `Langganan ${activeSub.period === 'yearly' ? 'tahunan' : 'bulanan'}` : 'Paket standar, gratis selamanya'} />
        <Stat label="Sisa kuota hari ini" value={statValue(acct ? `${acct.remaining} konversi` : '')} small={acct ? `${acct.used} dipakai dari ${acct.plan.daily_quota}` : ''}>
          <div className="quota-bar"><i style={{ width: `${pct}%` }} /></div>
        </Stat>
        <Stat label="Maksimum file" value={statValue(acct ? `${acct.plan.max_file_mb} MB` : '')} small="Per file · berlaku di semua tool" />
      </div>

      <UserAnalytics user={user} />

      <div className="dashboard-links">
        <Link to="/profil/riwayat">Riwayat konversi <span>›</span></Link>
        <a href="#langganan">Paket &amp; tagihan <span>›</span></a>
        <Link to="/profil/profil">Profil <span>›</span></Link>
        <a href="#bantuan">Bantuan &amp; feedback <span>›</span></a>
      </div>

      <section id="langganan" className="dashboard-section">
        <div className="section-heading">
          <div><p className="eyebrow">Paket dan pembayaran</p><h2>Kelola langganan</h2></div>
          <p className="muted">{activeSub ? `${PLAN_NAME[activeSub.plan] || 'Premium'} aktif sampai ${formatDateTime(activeSub.expires_date)}` : 'Kamu sedang di paket Free'}</p>
        </div>
        {acct && (
          <>
            <div className="plan-grid">
              {acct.plans.map(p => (
                <div key={p.id} className={`plan-card${acct.planCode === p.code ? ' current' : ''}`}>
                  <h3>{p.name}</h3>
                  <p className="price">{p.code === 'free' ? 'Gratis' : `${formatIDR(p.price_monthly)} /bulan`}</p>
                  <p className="hint">{p.code === 'free' ? 'Selamanya gratis' : `atau ${formatIDR(p.price_yearly)} /tahun`}</p>
                  <ul>{(p.features || []).map((f, i) => <li key={i}>{f}</li>)}</ul>
                  {p.code === 'free' && acct.planCode === 'free' && <span className="status-pill pending">Paket aktif</span>}
                  {p.quality_label && <p className="hint" style={{ margin: '4px 0' }}>{p.quality_label}</p>}
                  {p.code !== 'free' && acct.planCode === p.code && <span className="status-pill active">Paket aktif</span>}
                  {p.code !== 'free' && acct.planCode !== p.code && (
                    ['premium', 'pro'].includes(p.code) ? (
                      <>
                        <button type="button" className="btn-neu" onClick={() => startCheckout('monthly', p.code)}>Langganan bulanan</button>
                        <button type="button" className="btn-neu ghost" onClick={() => startCheckout('yearly', p.code)}>Langganan tahunan</button>
                      </>
                    ) : <p className="hint">Checkout segera tersedia untuk paket ini.</p>
                  )}
                </div>
              ))}
            </div>

            <h3>Riwayat pembayaran</h3>
            {payments.length === 0 ? (
              <p className="muted">Belum ada pembayaran.</p>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Invoice</th><th>Waktu</th><th>Paket</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {payments.map(pay => (
                      <tr key={pay.id}>
                        <td className="font-mono">{pay.invoice_no}</td>
                        <td>{formatDateTime(pay.created_date)}</td>
                        <td>{PLAN_NAME[pay.plan] || 'Premium'} · {pay.period === 'yearly' ? 'tahunan' : 'bulanan'}</td>
                        <td>{formatIDR(pay.amount)}</td>
                        <td><span className={`status-pill ${pay.status}`}>{pay.status}</span></td>
                        <td><button type="button" className="btn-neu ghost sm" onClick={() => { setInvoice(pay); invRef.current && invRef.current.showModal(); }}>Bukti</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="hint">Pembayaran diproses lewat Stripe Checkout. Langganan aktif otomatis setelah pembayaran tervalidasi; jika masa aktif berakhir, akun kembali ke paket Free.</p>

            <dialog ref={invRef} className="account-dialog" onClick={e => { if (e.target === invRef.current) invRef.current.close(); }}>
              <div className="section-heading">
                <div><p className="eyebrow">Bukti pembayaran</p><h2>{invoice ? invoice.invoice_no : ''}</h2></div>
                <button type="button" className="btn-neu ghost sm" onClick={() => invRef.current && invRef.current.close()}>Tutup</button>
              </div>
              {invoice && (
                <ul className="pl-5">
                  <li><b>Layanan:</b> Konvertin Premium ({invoice.period === 'yearly' ? 'tahunan' : 'bulanan'})</li>
                  <li><b>Nama:</b> {invoice.user_name}</li>
                  <li><b>Email:</b> {invoice.user_email}</li>
                  <li><b>Nominal:</b> {formatIDR(invoice.amount)}</li>
                  <li><b>Metode:</b> {invoice.method || 'Stripe'}</li>
                  <li><b>Status:</b> {invoice.status}</li>
                  <li><b>Tanggal:</b> {formatDateTime(invoice.created_date)}</li>
                  <li><b>Dibayar:</b> {formatDateTime(invoice.paid_date)}</li>
                </ul>
              )}
            </dialog>
          </>
        )}
      </section>

      <section id="bantuan" className="dashboard-section">
        <div className="section-heading"><div><p className="eyebrow">Kami siap membantu</p><h2>Bantuan dan feedback</h2></div></div>
        <div className="account-columns">
          <form className="account-card" style={{ margin: 0 }} onSubmit={sendFeedback}>
            <h3>Kirim laporan</h3>
            <label>Jenis laporan
              <select value={fbForm.category} onChange={e => setFbForm({ ...fbForm, category: e.target.value })}>
                <option value="help">Minta bantuan</option>
                <option value="bug">Laporkan masalah</option>
                <option value="feedback">Berikan feedback</option>
                <option value="billing">Masalah pembayaran</option>
              </select>
            </label>
            <label>Judul<input value={fbForm.subject} required maxLength={120} onChange={e => setFbForm({ ...fbForm, subject: e.target.value })} /></label>
            <label>Detail<textarea rows={5} required maxLength={5000} value={fbForm.message} onChange={e => setFbForm({ ...fbForm, message: e.target.value })} /></label>
            <button className="btn-neu" type="submit" disabled={busy}>Kirim ke tim Konvertin</button>
          </form>
          <div className="account-card" style={{ margin: 0 }}>
            <h3>Laporan saya</h3>
            {feedbacks.length === 0 ? <p className="muted">Belum ada laporan.</p> : (
              <div className="support-admin-list">
                {feedbacks.map(f => (
                  <div key={f.id} style={{ borderBottom: '2px solid hsl(var(--rule))', paddingBottom: 10 }}>
                    <strong>{f.subject}</strong> <span className={`status-pill ${f.status}`}>{f.status === 'open' ? 'Terbuka' : f.status === 'in_progress' ? 'Ditangani' : 'Selesai'}</span>
                    <p className="muted" style={{ margin: '4px 0' }}>{f.message}</p>
                    {f.reply && <p style={{ margin: 0 }}><b>Balasan admin:</b> {f.reply}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}