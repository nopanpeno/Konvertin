import { LoaderCircle } from 'lucide-react';
import RevenueTrend from '@/components/dashboard/RevenueTrend';
import RevenuePlans from '@/components/dashboard/RevenuePlans';

export default function RevenueReport({ query }) {
  if (query.isPending) return <p className="p-8 border-2 border-ink bg-card flex items-center gap-3 text-sm" role="status"><LoaderCircle size={18} className="animate-spin" />Memuat laporan pembayaran…</p>;
  if (query.error) return <p className="notice err" role="alert">Laporan pembayaran belum dapat dimuat. {query.error.message}</p>;
  const data = query.data;
  const currency = value => `Rp ${Number(value).toLocaleString('id-ID', { maximumFractionDigits: 0 })}`;
  const metrics = [['Pendapatan lunas', currency(data.total)], ['Transaksi lunas', data.count], ['Rata-rata transaksi', data.count ? currency(data.total / data.count) : '—']];
  return (
    <section className="mt-10 pt-8 border-t-2 border-ink" aria-labelledby="revenue-report-title" aria-busy={query.isFetching}>
      <div className="mb-6"><p className="eyebrow">MONETISASI / IDR</p><h3 id="revenue-report-title" className="text-xl mb-3">Pembayaran & pendapatan</h3><p className="text-xs text-muted-foreground">Periode mengikuti pilihan di atas. Hanya transaksi IDR; nilai lunas tidak mencakup pembayaran gagal, pending, atau refund.</p></div>
      <div className="grid sm:grid-cols-3 gap-4 mb-5">{metrics.map(([label, value]) => <article key={label} className="border-2 border-ink bg-card p-5 min-w-0"><p className="text-xs text-muted-foreground font-bold mb-4">{label}</p><strong className="text-2xl font-extrabold break-words">{value}</strong></article>)}</div>
      <div className="grid xl:grid-cols-2 gap-5 mb-5"><RevenueTrend data={data} /><RevenuePlans data={data} /></div>
      <div className="border-2 border-ink bg-card p-5 sm:p-6"><h4 className="font-bold text-sm mb-4">Status transaksi dalam periode</h4><div className="grid grid-cols-2 sm:grid-cols-4 gap-4">{[['paid', 'Lunas', 'text-ok'], ['pending', 'Menunggu', 'text-muted-foreground'], ['failed', 'Gagal', 'text-err'], ['refunded', 'Dikembalikan', 'text-muted-foreground']].map(([key, label, color]) => <div key={key} className="border-l-2 border-border pl-4"><span className="text-xs text-muted-foreground block mb-2">{label}</span><strong className={`text-2xl font-extrabold ${color}`}>{data.statuses[key] || 0}</strong></div>)}</div></div>
    </section>
  );
}