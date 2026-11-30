import { formatDateTime } from '@/lib/account';
import { LoaderCircle } from 'lucide-react';

export default function UserAccountSummary({ detail }) {
  return (
    <div className="space-y-6 min-w-0">
      <section className="border border-border bg-background p-5">
        <h3 className="text-base mb-4">Profil pengguna</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[['Nama', detail.display_name || detail.full_name], ['Telepon', detail.phone], ['Peran', detail.admin_level], ['Status', detail.account_status]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground mb-1">{label}</dt><dd className="font-semibold break-words m-0">{value || '—'}</dd></div>)}
        </dl>
      </section>
      {detail.loading ? <p role="status" className="flex gap-2 items-center text-sm text-muted-foreground"><LoaderCircle size={18} className="animate-spin" />Memuat aktivitas pengguna…</p> : detail.detailError ? <p role="alert" className="notice err">{detail.detailError}</p> : <>
        <section><h3 className="text-base mb-3">Konversi terbaru</h3><ul className="list-none p-0 m-0 space-y-2">{(detail.conv || []).map(item => <li key={item.id} className="border border-border p-3 text-sm"><div className="flex justify-between items-center flex-wrap gap-2"><b>{item.tool_title}</b><span className={`status-pill ${item.status}`}>{item.status}</span></div><small className="text-muted-foreground">{formatDateTime(item.created_date)}</small></li>)}</ul>{!detail.conv?.length && <p className="text-sm text-muted-foreground">Belum ada konversi.</p>}</section>
        <section><h3 className="text-base mb-3">Pembayaran terbaru</h3><ul className="list-none p-0 m-0 space-y-2">{(detail.pay || []).map(item => <li key={item.id} className="border border-border p-3 text-sm"><b>{item.invoice_no || 'Tanpa nomor invoice'}</b><p className="m-0 text-muted-foreground">{item.amount} {item.currency} · {item.status}</p></li>)}</ul>{!detail.pay?.length && <p className="text-sm text-muted-foreground">Belum ada pembayaran.</p>}</section>
        <section><h3 className="text-base mb-3">Laporan terbaru</h3><ul className="list-none p-0 m-0 space-y-2">{(detail.fbk || []).map(item => <li key={item.id} className="border border-border p-3 text-sm"><b>{item.subject}</b><span className="block text-muted-foreground">{item.status}</span></li>)}</ul>{!detail.fbk?.length && <p className="text-sm text-muted-foreground">Belum ada laporan.</p>}</section>
        <section><h3 className="text-base mb-3">Notifikasi terbaru</h3><ul className="list-none p-0 m-0 space-y-2">{(detail.notifs || []).map(item => <li key={item.id} className="border border-border p-3 text-sm"><b>{item.title}</b><span className="block text-muted-foreground">{item.read ? 'Sudah dibaca' : 'Belum dibaca'}</span></li>)}</ul>{!detail.notifs?.length && <p className="text-sm text-muted-foreground">Belum ada notifikasi.</p>}</section>
        <p className="text-xs text-muted-foreground">Menampilkan hingga 10 catatan terbaru untuk setiap jenis aktivitas.</p>
      </>}
    </div>
  );
}