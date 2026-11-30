import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatIDR } from '@/lib/account';
import { logAdmin } from '@/lib/account';

export default function AdminPlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Plan.filter({}, { limit: 10 });
      setPlans(items || []);
    } catch (e) { setErr('Gagal memuat paket: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const savePlan = async (plan, e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const patch = {
      price_monthly: Number(fd.get('price_monthly')),
      price_yearly: Number(fd.get('price_yearly')),
      daily_quota: Number(fd.get('daily_quota')),
      max_file_mb: Number(fd.get('max_file_mb')),
      active: fd.get('active') === 'on',
    };
    await base44.entities.Plan.update(plan.id, patch);
    setPlans(prev => prev.map(p => (p.id === plan.id ? { ...p, ...patch } : p)));
    setMsg(`Paket ${plan.name} diperbarui.`);
    logAdmin(user.email, 'update_paket', plan.code + ' ' + JSON.stringify(patch));
  };

  if (!plans) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Monetisasi</p><h2>Paket Free &amp; Premium</h2></div></div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      <div className="account-columns">
        {plans.map(p => (
          <form key={p.id} className="account-card" style={{ margin: 0 }} onSubmit={e => savePlan(p, e)}>
            <h3>{p.name}</h3>
            <label>Harga bulanan (IDR)<input name="price_monthly" type="number" min="0" defaultValue={p.price_monthly} disabled={p.code === 'free'} /></label>
            <label>Harga tahunan (IDR)<input name="price_yearly" type="number" min="0" defaultValue={p.price_yearly} disabled={p.code === 'free'} /></label>
            <label>Kuota per hari<input name="daily_quota" type="number" min="1" defaultValue={p.daily_quota} /></label>
            <label>Maks file (MB)<input name="max_file_mb" type="number" min="1" defaultValue={p.max_file_mb} /></label>
            <label className="check-label"><input type="checkbox" name="active" defaultChecked={p.active !== false} /> Aktif dan tampil ke pengguna</label>
            <button className="btn-neu" type="submit">Simpan paket</button>
          </form>
        ))}
      </div>
      <p className="hint">Harga berlaku di halaman checkout Stripe untuk pembeli baru; langganan yang sudah berjalan mengikuti harga saat dibuat ({plans.find(p => p.code === 'premium') ? formatIDR(plans.find(p => p.code === 'premium').price_monthly) + '/bulan' : ''}).</p>
    </section>
  );
}