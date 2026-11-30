import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

const PLAN = { basic: 'Basic', standard: 'Standard', premium: 'Premium', pro: 'Pro' };
const PERIODS = ['monthly', 'yearly'];
const PAID = ['basic', 'standard', 'premium', 'pro'];

export default function AdminIntegrations() {
  const [setting, setSetting] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    base44.entities.Setting.list({ limit: 1 })
      .then(({ items }) => { if (alive) setSetting(items[0]); })
      .catch(e => { if (alive) setErr('Gagal memuat konfigurasi: ' + (e.message || '')); });
    return () => { alive = false; };
  }, []);

  if (err) return <section className="dashboard-section"><p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p></section>;
  if (!setting) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  const mapping = setting.stripe_prices || {};

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Manajemen layanan · Integrasi</p><h2>Integrasi & API</h2></div></div>

      <div className="account-card">
        <h3>Stripe</h3>
        <p className="hint">Pembayaran langganan diproses lewat Stripe Checkout. Kunci API diatur di Dashboard › Secrets; produk dan harga di Dashboard › Integrations.</p>
        <div className="table-scroll" style={{ margin: '12px 0 0' }}>
          <table>
            <thead><tr><th>Paket · Periode</th><th>Price ID</th><th>Status koneksi</th></tr></thead>
            <tbody>
              {PAID.flatMap(p => PERIODS.map(per => {
                const key = `${p}_${per}`;
                const val = mapping[key];
                return (
                  <tr key={key}>
                    <td><b>{PLAN[p]}</b> · {per === 'yearly' ? 'tahunan' : 'bulanan'}</td>
                    <td className="font-mono" style={{ fontSize: '.78rem', overflowWrap: 'anywhere' }}>{val || '-'}</td>
                    <td><span className={`status-pill ${val ? 'active' : 'pending'}`}>{val ? 'terhubung' : 'belum dipetakan'}</span></td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
        <p className="hint">Belum dipetakan? Isi mapping kunci <code>{'{'}paket_{'}{'}periode{'}'}</code> di data Setting, atau atur lewat Dashboard › Integrations.</p>
      </div>

      <div className="account-card">
        <h3>Layanan internal</h3>
        <div className="table-scroll" style={{ margin: '12px 0 0' }}>
          <table>
            <thead><tr><th>Fungsi</th><th>Peran</th><th>Status</th></tr></thead>
            <tbody>
              <tr><td className="font-mono">checkout</td><td>Membuat sesi Stripe Checkout</td><td><span className="status-pill active">aktif</span></td></tr>
              <tr><td className="font-mono">verifyCheckout</td><td>Memverifikasi pembayaran setelah kembali dari Stripe</td><td><span className="status-pill active">aktif</span></td></tr>
              <tr><td className="font-mono">stripeWebhook</td><td>Menerima event langganan dari Stripe</td><td><span className="status-pill active">aktif</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}