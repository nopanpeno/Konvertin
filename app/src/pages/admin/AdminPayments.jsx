import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, formatIDR, formatDateTime } from '@/lib/account';
import { logAdmin } from '@/lib/account';

const PLAN_NAME = { basic: 'Basic', standard: 'Standard', premium: 'Premium', pro: 'Pro' };

export default function AdminPayments() {
  const { user } = useAuth();
  const owner = roleOf(user) === 'superadmin';
  const [payments, setPayments] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Payment.filter({}, { sort: '-created_date', limit: 50 });
      setPayments(items || []);
    } catch (e) { setErr('Gagal memuat pembayaran: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const markPaid = async (pay) => {
    await base44.entities.Payment.update(pay.id, { status: 'paid', paid_date: new Date().toISOString() });
    if (pay.stripe_session_id) {
      const { items } = await base44.entities.Subscription.filter({ stripe_session_id: pay.stripe_session_id }, { limit: 1 });
      if (items[0]) {
        const expires = new Date();
        if (items[0].period === 'yearly') expires.setFullYear(expires.getFullYear() + 1);
        else expires.setMonth(expires.getMonth() + 1);
        await base44.entities.Subscription.update(items[0].id, { status: 'active', started_date: new Date().toISOString(), expires_date: expires.toISOString() });
      }
    }
    setMsg(`Pembayaran ${pay.invoice_no} ditandai lunas.`);
    logAdmin(user.email, 'tandai_lunas', pay.invoice_no);
    load();
  };

  const reject = async (pay) => {
    if (!window.confirm(`Tolak ${pay.invoice_no}? Status jadi gagal dan langganannya dibatalkan.`)) return;
    await base44.entities.Payment.update(pay.id, { status: 'failed' });
    if (pay.stripe_session_id) {
      const { items } = await base44.entities.Subscription.filter({ stripe_session_id: pay.stripe_session_id }, { limit: 1 });
      if (items[0]) await base44.entities.Subscription.update(items[0].id, { status: 'cancelled' });
    }
    setMsg(`Pembayaran ${pay.invoice_no} ditolak.`);
    logAdmin(user.email, 'tolak_pembayaran', pay.invoice_no);
    load();
  };

  const refund = async (pay) => {
    if (!window.confirm(`Tandai ${pay.invoice_no} sebagai refund?`)) return;
    await base44.entities.Payment.update(pay.id, { status: 'refunded' });
    setMsg(`Pembayaran ${pay.invoice_no} ditandai refund.`);
    logAdmin(user.email, 'refund', pay.invoice_no);
    load();
  };

  if (!payments) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Monetisasi · Transaksi baru</p><h2>Pembayaran dan langganan</h2></div></div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {payments.length === 0 ? (
        <p className="muted">Belum ada transaksi.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Invoice</th><th>User</th><th>Paket</th><th>Nominal</th><th>Status</th><th>Waktu</th><th>Aksi</th></tr></thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td className="font-mono">{p.invoice_no}</td>
                  <td>{p.user_email}</td>
                  <td>{PLAN_NAME[p.plan] || 'Premium'} · {p.period === 'yearly' ? 'tahunan' : 'bulanan'}</td>
                  <td>{formatIDR(p.amount)}</td>
                  <td><span className={`status-pill ${p.status}`}>{p.status}</span></td>
                  <td>{formatDateTime(p.created_date)}</td>
                  <td>
                    {p.status === 'pending' && (
                      <>
                        <button type="button" className="btn-neu ghost sm" onClick={() => markPaid(p)}>Tandai lunas</button>
                        <button type="button" className="btn-neu ghost sm" onClick={() => reject(p)}>Tolak</button>
                      </>
                    )}
                    {p.status === 'paid' && <button type="button" className="btn-neu ghost sm" onClick={() => refund(p)}>Refund</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">Status "paid" terisi otomatis setelah Stripe memvalidasi pembayaran. Tombol manual dipakai untuk konfirmasi transfer luar atau koreksi.</p>
    </section>
  );
}