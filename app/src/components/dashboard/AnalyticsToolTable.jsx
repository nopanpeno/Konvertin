import { Link } from 'react-router-dom';
import { formatBytes } from '@/lib/account';

export default function AnalyticsToolTable({ data }) {
  return (
    <article className="border-2 border-ink bg-card shadow-neu-sm min-w-0">
      <div className="p-5 sm:p-6"><h3 className="text-base mb-2">Rincian performa tool</h3><p className="text-xs text-muted-foreground m-0">Delapan tool teratas menurut jumlah percobaan. Ukuran merupakan metadata yang tercatat, bukan kapasitas penyimpanan.</p></div>
      <div className="overflow-x-auto"><table className="w-full text-xs border-collapse"><thead className="bg-muted text-muted-foreground text-left"><tr>{['#', 'Tool', 'Konversi', 'Porsi aktivitas', 'Masukan', 'Hasil'].map(title => <th key={title} className="p-4 font-bold whitespace-nowrap border-y border-border">{title}</th>)}</tr></thead><tbody>{!data.top.length ? <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Belum ada aktivitas pada periode ini.</td></tr> : data.top.map((row, index) => <tr key={row.slug} className="border-b border-border last:border-0"><td className="p-4 font-mono text-muted-foreground">{String(index + 1).padStart(2, '0')}</td><td className="p-4 font-bold min-w-40"><Link to={`/tool/${row.slug}`} className="hover:underline">{row.name}</Link></td><td className="p-4 font-bold">{row.count}</td><td className="p-4">{(row.count / data.total * 100).toFixed(1)}%</td><td className="p-4 whitespace-nowrap">{formatBytes(row.input)}</td><td className="p-4 whitespace-nowrap">{formatBytes(row.output)}</td></tr>)}</tbody></table></div>
    </article>
  );
}