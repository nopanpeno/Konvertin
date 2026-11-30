import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ToolIcon from '@/components/tool/ToolIcon';
import { TOOLS, CATEGORIES, CAT_LABEL, TOOL_BY_SLUG } from '@/data/tools';
import '@/components/home/categories.css';

const PER_PAGE = 24;

function fromFormat(tool) {
  return (tool.formats || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
}
function toFormat(tool) {
  const m = /→\s*([^→]+)$/.exec(tool.tag || '');
  return m ? m[1].trim().toUpperCase() : '';
}

export default function CategoryPage() {
  const { cat } = useParams();
  const [params] = useSearchParams();
  const valid = cat === 'semua' || CATEGORIES.some(c => c.id === cat);
  const [search, setSearch] = useState(params.get('q') || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [limit, setLimit] = useState(PER_PAGE);
  useEffect(() => { setSearch(params.get('q') || ''); setFrom(''); setTo(''); setStatus(''); setLimit(PER_PAGE); }, [cat, params]);

  const catTools = useMemo(
    () => (valid ? (cat === 'semua' ? TOOLS : TOOLS.filter(t => t.cat === cat)) : []),
    [cat, valid],
  );

  const term = search.trim().toLowerCase();
  const filtered = catTools.filter(t => {
    if (term && !`${t.title} ${t.short} ${t.formats || ''} ${t.tag || ''} ${t.slug}`.toLowerCase().includes(term)) return false;
    if (from && !fromFormat(t).includes(from.toUpperCase())) return false;
    if (to && toFormat(t) !== to.toUpperCase()) return false;
    if (status === 'ready' && t.server) return false;
    if (status === 'soon' && !t.server) return false;
    return true;
  });
  const readyCount = catTools.filter(t => !t.server).length;

  const fromOpts = useMemo(() => [...new Set(catTools.flatMap(fromFormat))].sort(), [cat, catTools]);
  const toOpts = useMemo(() => [...new Set(catTools.map(toFormat).filter(Boolean))].sort(), [cat, catTools]);

  if (!valid) {
    return (
      <div className="wrap py-24 text-center">
        <h1 className="text-[2.2rem] mb-3">Kategori tidak ditemukan</h1>
        <Link to="/" className="btn-neu">Kembali ke beranda</Link>
      </div>
    );
  }

  const title = cat === 'semua' ? 'Semua kategori' : CAT_LABEL[cat];
  const catMeta = CATEGORIES.find(c => c.id === cat);

  return (
    <div className="wrap pt-8 pb-16">
      <p className="crumb"><Link to="/">Konvertin</Link> / Kategori / {title}</p>
      <div className="pt-4 pb-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,4.6vw,3rem)] mb-2">{title}</h1>
          <p className="max-w-[60ch] text-[1.05rem] m-0 text-muted-foreground">
            {catMeta ? catMeta.desc : 'Semua opsi konversi Konvertin dalam satu daftar, dengan pencarian dan filter format.'}
          </p>
        </div>
        <span className="role-summary">{readyCount} siap pakai · {catTools.length} total</span>
      </div>

      <div className="cat-page-bar">
        <label className="grow">
          Cari tool
          <input type="text" value={search} placeholder="misalnya HEIC, PDF, subtitle…" autoComplete="off"
            onChange={e => { setSearch(e.target.value); setLimit(PER_PAGE); }} />
        </label>
        <label>
          Format asal
          <select value={from} onChange={e => { setFrom(e.target.value); setLimit(PER_PAGE); }}>
            <option value="">Semua</option>
            {fromOpts.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label>
          Format hasil
          <select value={to} onChange={e => { setTo(e.target.value); setLimit(PER_PAGE); }}>
            <option value="">Semua</option>
            {toOpts.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={e => { setStatus(e.target.value); setLimit(PER_PAGE); }}>
            <option value="">Semua</option>
            <option value="ready">Di browser</option>
            <option value="soon">Segera</option>
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="notice" role="status"><b>Tidak ada hasil</b><span>Coba longgarkan pencarian atau filter formatmu.</span></p>
      ) : (
        <>
          <div className="cat-tool-grid">
            {filtered.slice(0, limit).map(t => (
              <Link key={t.slug} to={`/tool/${t.slug}`} className={`cat-tool ${t.server ? '' : 'ready'}`}>
                <span className="t">{t.title}</span>
                <span className="s">{t.short}</span>
                <span className={`badge ${t.server ? 'soon' : 'on'}`}>{t.server ? 'Segera' : 'Di browser'}</span>
              </Link>
            ))}
          </div>
          {limit < filtered.length && (
            <div className="mt-6">
              <button type="button" className="btn-neu ghost" onClick={() => setLimit(l => l + PER_PAGE)}>
                Tampilkan lebih banyak ({filtered.length - limit} lagi)
              </button>
            </div>
          )}
        </>
      )}

      {cat !== 'semua' && (
        <div className="mt-12">
          <Link to="/kategori/semua" className="btn-neu ghost sm inline-flex items-center gap-2"><ArrowLeft size={15} /> Semua kategori</Link>
        </div>
      )}
    </div>
  );
}