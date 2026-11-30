import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, formatBytes, formatIDR } from '@/lib/account';
import { TOOLS } from '@/data/tools';
import { logAdmin } from '@/lib/account';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#2563eb', '#38bdf8', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function AdminOverview() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [mix, setMix] = useState([]);
  const [storage, setStorage] = useState(0);
  const [setting, setSetting] = useState(null);

  const load = async () => {
    setLoading(true);
    const d = new Date(); d.setDate(d.getDate() - (days - 1)); d.setHours(0, 0, 0, 0);
    const s = d.toISOString();
    try {
      const [u, convTotal, convFailed, failPeriod, processing, premium, openT, daily, mixAgg, revAll, rev30, store, settings] = await Promise.all([
        base44.functions.invoke('adminUsers', { action: 'stats' }),
        base44.entities.Conversion.count({}),
        base44.entities.Conversion.count({ status: 'failed' }),
        base44.entities.Conversion.count({ status: 'failed', created_date: { $gte: s } }),
        base44.entities.Conversion.count({ status: 'processing' }),
        base44.entities.Subscription.count({ status: 'active' }),
        base44.entities.Feedback.count({ status: 'open' }),
        base44.entities.Conversion.aggregate({ query: { created_date: { $gte: s } }, dateBucket: { field: 'created_date', unit: 'day' } }),
        base44.entities.Conversion.aggregate({ query: { created_date: { $gte: s } }, groupBy: 'tool_slug', sort: '-count' }),
        base44.entities.Payment.aggregate({ query: { status: 'paid' }, sum: 'amount' }),
        base44.entities.Payment.aggregate({ query: { status: 'paid', paid_date: { $gte: s } }, sum: 'amount' }),
        base44.entities.Conversion.aggregate({ sum: 'input_size' }),
        base44.entities.Setting.list({ limit: 1 }),
      ]);
      const total = convTotal;
      setStats({
        users: (u.data && u.data.total ? u.data.total : 0), total,
        failedAll: convFailed, failedPeriod: failPeriod, processing,
        successRate: total ? Math.round(((total - convFailed) / total) * 100) : null,
        premium, openTickets: openT,
        revenueTotal: revAll.rows && revAll.rows[0] ? revAll.rows[0].sum_amount : 0,
        revenuePeriod: rev30.rows && rev30.rows[0] ? rev30.rows[0].sum_amount : 0,
      });
      setTrend((daily.rows || []).map(r => ({ day: (r.created_date || r.day || '').slice(0, 10), count: r.count })).filter(r => r.day));
      setMix((mixAgg.rows || []).map(r => ({ name: (TOOLS.find(t => t.slug === r.tool_slug) || {}).title || r.tool_slug, count: r.count })));
      setStorage(store.rows && store.rows[0] ? store.rows[0].sum_input_size : 0);
      setSetting((settings.items || [])[0]);
      logAdmin(user.email, 'admin.dashboard.view', 'days=' + days);
    } catch (e) {
      setMsg('Gagal memuat ringkasan: ' + (e.message || ''));
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [days]);

  const toggleMaintenance = async () => {
    await base44.entities.Setting.update(setting.id, { maintenance_mode: !setting.maintenance_mode });
    setSetting({ ...setting, maintenance_mode: !setting.maintenance_mode });
    logAdmin(user.email, 'mode_pemeliharaan', setting.maintenance_mode ? 'nonaktif' : 'aktif');
  };

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading">
        <div><p className="eyebrow">Ikhtisar layanan</p><h2>Ringkasan operasional</h2></div>
        <label>Periode
          <select value={days} onChange={e => setDays(Number(e.target.value))}>
            <option value="7">7 hari</option><option value="30">30 hari</option><option value="90">90 hari</option>
          </select>
        </label>
      </div>
      {msg && <p className="notice err" role="alert"><b>Ada masalah</b><span>{msg}</span></p>}
      {loading || !stats ? (
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      ) : (
        <>
          <div className="stats-grid admin-stats">
            <article className="stat-card"><span>Total user</span><strong>{stats.users}</strong><small>{stats.users} akun baru dalam periode</small></article>
            <article className="stat-card"><span>Konversi</span><strong>{stats.total}</strong><small>{stats.failedAll} gagal seluruh waktu</small></article>
            <article className="stat-card"><span>Pelanggan Premium</span><strong>{stats.premium}</strong><small>Langganan aktif</small></article>
            {roleOf(user) === 'superadmin' && <article className="stat-card"><span>Pendapatan {days} hari</span><strong>{formatIDR(stats.revenuePeriod)}</strong><small>Dari pembayaran berstatus paid</small></article>}
            <article className="stat-card"><span>Keberhasilan proses</span><strong>{stats.successRate === null ? '—' : stats.successRate + '%'}</strong><small>Seluruh rentang waktu pilihan</small></article>
            <article className="stat-card"><span>Tiket terbuka</span><strong>{stats.openTickets}</strong><small>Perlu ditindaklanjuti</small></article>
          </div>
          <div className="account-columns">
            <div className="account-card" style={{ margin: 0 }}>
              <h3>Tren penggunaan harian</h3>
              <p className="hint">{trend.reduce((s, r) => s + r.count, 0)} konversi dalam {days} hari.</p>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={trend}>
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip /><Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <h3 style={{ marginTop: 22 }}>Komposisi penggunaan</h3>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={mix} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                      {mix.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 12 }} /><Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <h3 style={{ marginTop: 18 }}>Tool paling sering dipakai</h3>
              <ul className="pl-5" style={{ margin: 0 }}>
                {mix.slice(0, 6).map(m => <li key={m.name}>{m.name} — {m.count} kali</li>)}
                {mix.length === 0 && <li>Belum ada data dalam periode ini.</li>}
              </ul>
            </div>
            <div className="account-card" style={{ margin: 0 }}>
              <h3>Kondisi sistem</h3>
              <div className="system-metrics" style={{ gridTemplateColumns: '1fr' }}>
                <article className="stat-card"><span>Status</span><strong>{setting && setting.maintenance_mode ? 'PEMELIHARAAN' : 'Normal'}</strong><small>Semua tool browser aktif</small></article>
                <article className="stat-card"><span>Sedang diproses</span><strong>{stats.processing}</strong><small>Antrean konversi</small></article>
                <article className="stat-card"><span>Gagal dalam periode</span><strong>{stats.failedPeriod}</strong><small>{days} hari terakhir</small></article>
                <article className="stat-card"><span>Basis data server</span><strong>{formatBytes(storage)}</strong><small>Total file tercatat</small></article>
              </div>
              {setting && (
                <div className="actions" style={{ marginTop: 14 }}>
                  <button type="button" className="btn-neu ghost sm" onClick={toggleMaintenance}>{setting.maintenance_mode ? 'Matikan mode pemeliharaan' : 'Nyalakan mode pemeliharaan'}</button>
                </div>
              )}
              <p className="hint">Anonim dan dihitung dari metadata riwayat, bukan isi file. Isi file tidak pernah disimpan di server.</p>
            </div>
          </div>
          <div className="account-columns" style={{ marginTop: 20 }}>
            <div className="account-card" style={{ margin: 0 }}>
              <h3>Ringkasan cepat</h3>
              <p className="hint" style={{ margin: 0 }}>Total pendapatan seluruh waktu: {formatIDR(stats.revenueTotal)} · Rata-rata konversi berhasil: {stats.successRate === null ? '—' : stats.successRate + '%'}.</p>
            </div>
            <div className="account-card" style={{ margin: 0 }}>
              <h3>Analitik dari aktivitas yang tercatat di riwayat</h3>
              <p className="hint" style={{ margin: 0 }}>Anonim dan dihitung dari metadata riwayat, bukan isi file. Isi file tidak pernah disimpan di server.</p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}