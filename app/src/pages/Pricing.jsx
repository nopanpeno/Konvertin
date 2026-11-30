import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Star } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import '@/components/dashboard/dashboards.css';

const idr = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const QUOTA_LABEL = {
  free: 'Gratis', basic: 'Basic', standard: 'Standard', premium: 'Premium', pro: 'Pro',
};

export default function Pricing() {
  const { user, isAuthenticated } = useAuth();
  const [plans, setPlans] = useState(null);
  const [err, setErr] = useState('');
  const [period, setPeriod] = useState('monthly');
  const [busy, setBusy] = useState('');
  const [currentPlan, setCurrentPlan] = useState('free');

  useEffect(() => {
    base44.entities.Plan.list({ sort: 'price_monthly', limit: 10 })
      .then(({ items }) => setPlans((items || []).filter(p => p.active !== false)))
      .catch(e => setErr('Gagal memuat paket: ' + (e.message || '')));
  }, []);

  useEffect(() => {
    if (!user) return;
    base44.entities.Subscription.filter({ user_email: user.email }, { sort: '-created_date', limit: 5 })
      .then(({ items }) => {
        const act = (items || []).find(s => s.status === 'active');
        if (act) setCurrentPlan(act.plan);
      })
      .catch(() => {});
  }, [user]);

  const startCheckout = async (code) => {
    setErr('');
    const isFramed = window.self !== window.top;
    const tab = isFramed ? window.open('', '_blank') : null;
    if (isFramed && !tab) { setErr('Izinkan popup untuk melanjutkan ke halaman pembayaran.'); return; }
    if (tab) tab.opener = null;
    setBusy(code);
    try {
      const res = await base44.functions.invoke('checkout', { period, plan: code });
      const url = res.data && res.data.url;
      if (!url) throw new Error('Checkout tidak tersedia');
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (e) {
      if (tab) tab.close();
      setErr('Pembayaran belum bisa diproses: ' + (e.message || 'coba lagi.'));
      setBusy('');
    }
  };

  return (
    <div className="wrap pt-8 pb-16">
      <p className="crumb"><Link to="/">Konvertin</Link> / Pricing</p>
      <div className="pt-4 pb-2 text-center">
        <h1 className="text-[clamp(2rem,4.6vw,3.2rem)] mb-2">Pricing</h1>
        <p className="max-w-[62ch] mx-auto text-[1.1rem] m-0 text-muted-foreground">
          Lima tier paket Konvertin. Semua tool dasar bisa dipakai gratis; paket berlangganan menambah kuota harian, batas ukuran file, dan kualitas hasil.
        </p>
      </div>

      <div className="flex justify-center mt-6">
        <div className="seg" style={{ maxWidth: 340 }}>
          {[['monthly', 'Bulanan'], ['yearly', 'Tahunan']].map(([v, label]) => (
            <label key={v}>
              <input type="radio" name="period" className="sr-only" checked={period === v} onChange={() => setPeriod(v)} />
              <span className={period === v ? 'bg-primary text-primary-foreground font-extrabold' : ''}>{label}</span>
            </label>
          ))}
        </div>
      </div>

      {err && <div className="notice err mt-6" role="alert"><b>Ada masalah</b><span>{err}</span></div>}

      {!plans ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : (
        <>
          <div className="pricing-grid mt-8">
            {plans.map(p => {
              const isCurrent = isAuthenticated && p.code === currentPlan;
              const isFree = p.code === 'free';
              const price = Math.round(period === 'yearly' ? p.price_yearly : p.price_monthly);
              return (
                <div key={p.code} className={`pricing-card ${p.highlight ? 'pricing-card-hl' : ''} ${isCurrent ? 'pricing-card-current' : ''}`}>
                  {p.highlight && <span className="pricing-flag"><Star size={12} /> Rekomendasi</span>}
                  <h3>{p.name}</h3>
                  <div className="pricing-price">
                    {isFree ? <strong>Gratis</strong> : (
                      <>
                        <strong>{idr(price)}</strong>
                        <span>/ {period === 'yearly' ? 'tahun' : 'bulan'}</span>
                      </>
                    )}
                  </div>
                  {p.quality_label && <p className="hint" style={{ marginTop: 4 }}>{p.quality_label}</p>}
                  <ul>
                    <li><Check size={14} /> Kuota {p.daily_quota} konversi / hari</li>
                    <li><Check size={14} /> File sampai {p.max_file_mb} MB</li>
                    <li><Check size={14} /> Batch sampai {p.max_batch} file</li>
                    {(p.features || []).map((f, i) => <li key={i}><Check size={14} /> {f}</li>)}
                  </ul>
                  <div className="pricing-card-foot">
                    {isCurrent ? (
                      <span className="status-pill active">Paketmu sekarang</span>
                    ) : isFree ? (
                      isAuthenticated ? (
                        <span className="hint">Turun ke Free berlaku setelah langganan berakhir.</span>
                      ) : (
                        <Link className="btn-neu ghost" to="/register">Daftar gratis</Link>
                      )
                    ) : isAuthenticated ? (
                      <button type="button" className="btn-neu" disabled={busy === p.code} onClick={() => startCheckout(p.code)}>
                        {busy === p.code ? 'Membuka pembayaran…' : `Pilih ${QUOTA_LABEL[p.code] || p.name}`}
                      </button>
                    ) : (
                      <Link className="btn-neu" to="/login">Masuk untuk berlangganan</Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="table-scroll mt-10">
            <table>
              <thead>
                <tr>
                  <th>Perbandingan</th>
                  {plans.map(p => <th key={p.code}>{p.name}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr><td>Harga bulanan</td>{plans.map(p => <td key={p.code}>{p.price_monthly ? idr(p.price_monthly) : 'Gratis'}</td>)}</tr>
                <tr><td>Harga tahunan</td>{plans.map(p => <td key={p.code}>{p.price_yearly ? idr(p.price_yearly) : 'Gratis'}</td>)}</tr>
                <tr><td>Kuota konversi harian</td>{plans.map(p => <td key={p.code}><b>{p.daily_quota}</b> / hari</td>)}</tr>
                <tr><td>Batas ukuran file</td>{plans.map(p => <td key={p.code}>{p.max_file_mb} MB</td>)}</tr>
                <tr><td>Batch maksimal</td>{plans.map(p => <td key={p.code}>{p.max_batch} file</td>)}</tr>
                <tr><td>Kualitas hasil konversi</td>{plans.map(p => <td key={p.code}>{p.quality_label || 'Standar'}</td>)}</tr>
                <tr><td>Semua tool dasar</td>{plans.map(p => <td key={p.code}><Check size={16} /></td>)}</tr>
                <tr><td>Remove Background</td>{plans.map(p => <td key={p.code}>{p.code === 'free' ? 'Preview 613 piksel' : p.code === 'basic' || p.code === 'standard' ? 'Resolusi menengah' : <><Check size={16} /> Resolusi tinggi 3008 piksel</>}</td>)}</tr>
                <tr><td>Pemrosesan file besar &amp; prioritas</td>{plans.map(p => <td key={p.code}>{['premium', 'pro'].includes(p.code) ? <Check size={16} /> : <X size={16} />}</td>)}</tr>
              </tbody>
            </table>
          </div>

          <p className="hint text-center mt-4">
            Kuota harian direset otomatis setiap hari (zona waktu Asia/Jakarta). Pembayaran diproses lewat Stripe Checkout;
            langganan aktif setelah verifikasi pembayaran selesai.
          </p>
        </>
      )}
    </div>
  );
}