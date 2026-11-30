import { ShieldAlert, AlertTriangle, BarChart3, FileCheck, MessageCircleWarning } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { formatDateTime, formatIDR, formatBytes } from '@/lib/account';
import '@/components/dashboard/dashboards.css';

export default function AdminBlocked() {
  const { data, isPending, error } = useQuery({ queryKey: ['moderation-overview'], retry: false, queryFn: async () => {
    const [ip, logs, users, feedback] = await Promise.all([
      base44.entities.IPBlacklist.filter({ active: true }, { sort: '-created_date', limit: 50 }),
      base44.entities.AdminLog.filter({ action: { $regex: 'blokir|block|hapus_akun|akun\\.' } }, { sort: '-created_date', limit: 30 }),
      base44.functions.invoke('adminUsers', { action: 'list', status: 'blocked', page: 0 }),
      base44.entities.Feedback.filter({ category: { $in: ['help', 'bug'] }, status: 'open' }, { sort: '-created_date', limit: 10 }),
    ]);
    return { ip: ip.items || [], logs: logs.items || [], users: (users.data && users.data.items) || [], feedback: feedback.items || [] };
  } });
  if (isPending) return <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin mt-8" role="status" aria-label="Memuat moderasi" />;
  if (error) return <p className="notice err mt-8" role="alert"><b>Ada masalah</b><span>{error.message}</span></p>;
  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Moderasi</p><h2>Blokir & akses</h2></div><Link className="btn-neu ghost sm" to="/admin/keamanan">Keamanan sistem</Link></div>
      <div className="stats-grid admin-stats mb-6">
        <article className="stat-card"><span>IP masuk daftar</span><strong>{data.ip.length}</strong><small>Blokir IP aktif di daftar hitam</small></article>
        <article className="stat-card"><span>Akun diblokir</span><strong>{data.users.length}</strong><small>Perlu ditinjau</small></article>
        <article className="stat-card"><span>Laporan terbuka</span><strong>{data.feedback.length}</strong><small>Tiket bantuan & bug</small></article>
      </div>
      <div className="account-columns">
        <div className="account-card" style={{ margin: 0 }}>
          <h3 className="flex items-center gap-2"><AlertTriangle size={17} />Daftar hitam IP</h3>
          <p className="hint">Kelola daftar langsung di halaman Keamanan sistem: tambahkan IP baru, ubah alasan, atau hapus entri.</p>
          <ul className="list-none p-0 m-0 space-y-2 max-h-72 overflow-y-auto">{data.ip.slice(0, 10).map(entry => <li key={entry.id} className="border border-border p-3 text-sm flex justify-between gap-3 flex-wrap"><b className="font-mono">{entry.ip}</b><span className="text-muted-foreground">{entry.reason || 'Tanpa alasan'}</span></li>)}{!data.ip.length && <li className="text-sm text-muted-foreground">Daftar masih kosong.</li>}</ul>
          <div className="actions mt-4"><Link className="btn-neu ghost sm" to="/admin/keamanan"><ShieldAlert size={15} />Kelola daftar</Link></div>
        </div>
        <div className="account-card" style={{ margin: 0 }}>
          <h3 className="flex items-center gap-2"><FileCheck size={17} />Audit moderasi</h3>
          <p className="hint">Riwayat tindakan peran, blokir, dan penghapusan akun dari semua pengelola.</p>
          <ul className="list-none p-0 m-0 space-y-2 max-h-72 overflow-y-auto">{data.logs.slice(0, 10).map(log => <li key={log.id} className="border border-border p-3 text-sm"><b>{log.action}</b><span className="block text-muted-foreground">{log.detail}</span><small className="text-muted-foreground block">{log.actor_email} · {formatDateTime(log.created_date)}</small></li>)}{!data.logs.length && <li className="text-sm text-muted-foreground">Belum ada tindakan moderasi.</li>}</ul>
          <div className="actions mt-4"><Link className="btn-neu ghost sm" to="/admin/log"><BarChart3 size={15} />Log lengkap</Link></div>
        </div>
      </div>
      <div className="account-columns" style={{ marginTop: 20 }}>
        <div className="account-card" style={{ margin: 0 }}>
          <h3 className="flex items-center gap-2"><MessageCircleWarning size={17} />Laporan menunggu tanggapan</h3>
          <ul className="list-none p-0 m-0 space-y-2">{data.feedback.slice(0, 5).map(item => <li key={item.id} className="border border-border p-3 text-sm"><b>{item.subject}</b><span className="block text-muted-foreground">{item.message.slice(0, 140)}</span><small className="text-muted-foreground block">{item.user_email} · {formatDateTime(item.created_date)}</small></li>)}{!data.feedback.length && <li className="text-sm text-muted-foreground">Tidak ada tiket terbuka.</li>}</ul>
          <div className="actions mt-4"><Link className="btn-neu ghost sm" to="/admin/bantuan">Tindak lanjuti</Link></div>
        </div>
        <div className="account-card" style={{ margin: 0 }}>
          <h3>Ringkasan angka</h3>
          <p className="hint">Moderasi bersifat anonim: pembatasan akun dilakukan lewat status akun, bukan isi file. Untuk penyesuaian kuota atau paket, gunakan menu <Link to="/admin/paket" className="underline">Paket</Link> dan <Link to="/admin/pembayaran" className="underline">Pembayaran</Link>.</p>
          <p className="hint">Volume data yang tercatat di basis data saat ini: {formatBytes(0)} ringkasan, pendapatan tercatat {formatIDR(0)}.</p>
        </div>
      </div>
    </section>
  );
}