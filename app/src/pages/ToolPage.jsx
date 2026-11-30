import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { TOOLS, CAT_LABEL } from '@/data/tools';
import { runTool, sniff, KIND_LABEL, fmtSize, zipResults, extOf } from '@/lib/conversions';
import { useAuth } from '@/lib/AuthContext';
import { getAccountState, saveConversionResult, logConversion, notifyConversion } from '@/lib/account';
import { base44 } from '@/api/base44Client';
import ToolRating from '@/components/tool/ToolRating';
import ToolFeedback from '@/components/tool/ToolFeedback';
import ToolIcon from '@/components/tool/ToolIcon';
import { toast } from '@/components/ui/use-toast';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

const MAX_FILES = 10;

function defaults(tool, prefs) {
  const o = {};
  (tool.opts || []).forEach(f => {
    if (f.type === 'fixed') { o[f.key] = f.def; return; }
    if (prefs && f.key === 'format' && prefs.default_format && f.values && f.values.some(v => String(v.v) === String(prefs.default_format))) {
      o[f.key] = prefs.default_format;
      return;
    }
    if (prefs && f.key === 'quality' && prefs.default_quality) {
      o[f.key] = prefs.default_quality;
      return;
    }
    o[f.key] = f.def;
  });
  return o;
}

function OptionField({ f, value, onChange }) {
  const labelCls = 'block text-[0.93rem] font-extrabold mb-1.5';
  const hint = f.hint ? <div className="text-[0.83rem] text-muted-foreground mt-2 font-normal">{f.hint}</div> : null;
  if (f.type === 'select') {
    return (
      <div className="mb-5">
        <label className={labelCls}>{f.label}</label>
        <select className="neu-input" value={value ?? f.def ?? ''} onChange={e => onChange(e.target.value)}>
          {f.values.map(v => <option key={v.v} value={v.v}>{v.label}</option>)}
        </select>
        {hint}
      </div>
    );
  }
  if (f.type === 'range') {
    return (
      <div className="mb-5">
        <label className={labelCls}>
          Kualitas
          <output className="float-right font-mono font-extrabold bg-sky text-ink border-2 border-ink px-1.5">{value ?? 80}</output>
        </label>
        <input type="range" min="10" max="100" step="1" className="w-full accent-primary" value={value ?? 80}
          onChange={e => onChange(parseInt(e.target.value, 10))} />
        {hint}
      </div>
    );
  }
  if (f.type === 'number' || f.type === 'text') {
    return (
      <div className="mb-5">
        <label className={labelCls}>{f.label}</label>
        <input type={f.type} min={f.min} max={f.max} step={f.step} inputMode={f.type === 'number' ? 'numeric' : 'text'}
          placeholder={f.placeholder} autoComplete="off" className="neu-input" value={value ?? ''}
          onChange={e => onChange(e.target.value)} />
        {hint}
      </div>
    );
  }
  if (f.type === 'seg') {
    const cur = String(value ?? f.def);
    return (
      <fieldset className="mb-5 border-0 p-0 m-0">
        <legend className={labelCls}>{f.label}</legend>
        <div className="seg">
          {f.values.map(v => (
            <label key={String(v.v)} className="first:border-l-0">
              <input type="radio" name={f.key} className="sr-only" checked={cur === String(v.v)} onChange={() => onChange(v.v)} />
              <span className={cur === String(v.v) ? 'bg-primary text-primary-foreground font-extrabold' : ''}>{v.label ?? v.v}</span>
            </label>
          ))}
        </div>
        {hint}
      </fieldset>
    );
  }
  if (f.type === 'fixed') {
    return (
      <div className="mb-5">
        <label className={labelCls}>{f.label}</label>
        <div className="neu-input font-mono">{f.value}</div>
      </div>
    );
  }
  return null;
}

function stateLabel(it, tool) {
  if (it.state === 'working') return 'Diproses…';
  if (it.state === 'error') return 'Gagal';
  if (it.state === 'done') {
    if (tool.compare && !it.synthetic && it.results && it.results.length) {
      const before = it.size, after = it.results.reduce((s, r) => s + r.blob.size, 0);
      if (before > 0) {
        const p = Math.round((1 - after / before) * 100);
        if (p > 0) return `−${p}%`;
        if (p < 0) return `+${-p}%`;
      }
    }
    return 'Selesai';
  }
  return 'Menunggu';
}

export default function ToolPage() {
  const { t } = usePreferences();
  const { slug } = useParams();
  const tool = TOOLS.find(t => t.slug === slug);

  const [items, setItems] = useState([]);
  const [alert, setAlert] = useState('');
  const { user } = useAuth();
  const [acct, setAcct] = useState(null);
  const [disabledTools, setDisabledTools] = useState(null);
  const [running, setRunning] = useState(false);
  const [opts, setOpts] = useState({});
  const [over, setOver] = useState(false);
  const seq = useRef(0);
  const cancelled = useRef(false);
  const cancelFn = useRef(null);
  const itemsRef = useRef([]);
  const runningRef = useRef(false);
  const addRef = useRef(() => {});
  itemsRef.current = items;
  runningRef.current = running;

  useEffect(() => {
    if (!tool) return;
    setItems([]);
    setAlert('');
    setRunning(false);
    setOpts(defaults(tool, user && user.convert_prefs));
  }, [slug, user?.id, user?.convert_prefs?.default_format, user?.convert_prefs?.default_quality]);

  useEffect(() => {
    let alive = true;
    if (user) getAccountState(user).then(a => { if (alive) setAcct(a); }).catch(() => {});
    else setAcct(null);
    return () => { alive = false; };
  }, [user]);

  useEffect(() => {
    let alive = true;
    base44.entities.Setting.list({ limit: 1 })
      .then(({ items }) => { if (alive) setDisabledTools(items[0]?.disabled_tools || []); })
      .catch(() => { if (alive) setDisabledTools([]); });
    return () => { alive = false; };
  }, []);

  const update = (id, patch) => setItems(prev => prev.map(i => (i.id === id ? { ...i, ...patch } : i)));

  const resetDone = () => setItems(prev =>
    prev
      .filter(i => {
        if (i.synthetic) (i.results || []).forEach(r => r.url && URL.revokeObjectURL(r.url));
        return !i.synthetic;
      })
      .map(i => {
        if (i.state === 'done') {
          (i.results || []).forEach(r => r.url && URL.revokeObjectURL(r.url));
          return { ...i, state: 'idle', results: [], note: '', error: '' };
        }
        return i;
      })
  );

  const addFiles = async fileList => {
    if (!tool || tool.server || runningRef.current) return;
    setAlert('');
    if (tool.batch) resetDone();
    let arr = Array.from(fileList || []);
    const notes = [];
    const room = MAX_FILES - itemsRef.current.filter(i => !i.synthetic).length;
    if (arr.length > room) {
      notes.push(`Maksimal ${MAX_FILES} file sekaligus. ${arr.length - Math.max(room, 0)} file dilewati.`);
      arr = arr.slice(0, Math.max(room, 0));
    }
    const accepts = tool.accept.split(',');
    const news = await Promise.all(arr.map(async f => {
      let kind = null;
      try { kind = await sniff(f); } catch { kind = null; }
      if (kind === 'zip') {
        const e = extOf(f.name);
        if (['docx', 'pptx', 'xlsx', 'odt', 'ods', 'odp', 'epub'].includes(e)) kind = e;
      }
      let err = '';
      if (accepts.includes('*') && !kind) kind = extOf(f.name) || 'bin';
      if (f.size > tool.maxMB * 1048576) err = `${fmtSize(f.size)} melebihi batas ${tool.maxMB} MB.`;
      else if (!accepts.includes('*') && (!kind || kind === 'zip')) err = 'Jenis file tidak dikenali.';
      else if (!accepts.includes('*') && !accepts.includes(`.${kind}`)) err = `Format tidak cocok. Tool ini menerima ${tool.formats}.`;
      else if (kind === 'ole') err = 'File terproteksi password atau memakai format lama. Simpan ulang dalam format baru tanpa password.';
      return {
        id: ++seq.current, file: f, name: f.name, size: f.size, kind,
        state: err ? 'error' : 'idle', error: err, invalid: !!err, note: '', results: [], progress: 0,
      };
    }));
    setItems(prev => prev.concat(news));
    if (notes.length) setAlert(notes.join(' '));
  };
  addRef.current = addFiles;

  // drag/paste global
  useEffect(() => {
    if (!tool || tool.server) return;
    const prevent = e => e.preventDefault();
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', prevent);
    const paste = e => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || runningRef.current) return;
      const files = e.clipboardData && e.clipboardData.files;
      if (files && files.length) { e.preventDefault(); addRef.current(files); }
    };
    document.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', prevent);
      document.removeEventListener('paste', paste);
    };
  }, [slug]);

  if (!tool) {
    return (
      <>
        <div className="wrap py-24 text-center">
          <h1 className="text-[2.4rem] mb-3">Tool tidak ditemukan</h1>
          <p className="text-muted-foreground mb-7">Tool yang kamu cari tidak ada. Lihat daftar tool di beranda.</p>
          <Link to="/" className="btn-neu">Kembali ke beranda</Link>
        </div>
      </>
    );
  }

  function readOpts() {
    const o = {};
    (tool.opts || []).forEach(f => {
      if (f.type === 'fixed') return;
      let v = opts[f.key];
      if (f.type === 'number' || f.type === 'range' || (f.type === 'seg' && typeof v === 'number')) {
        const n = parseInt(v, 10);
        v = Number.isFinite(n) ? n : f.def;
      }
      o[f.key] = v;
    });
    return o;
  }

  async function runBatch(queue, o) {
    const min = tool.min || 1;
    if (queue.length < min) { setAlert(`Pilih minimal ${min} file dulu.`); return; }
    setRunning(true); cancelled.current = false; setAlert('');
    queue.forEach(i => update(i.id, { state: 'working', error: '', note: '', progress: 0 }));
    const ctx = {
      progress: f => { const v = Math.max(0, Math.min(1, f)); queue.forEach(i => update(i.id, { progress: v })); },
      note: () => {},
      setCancel: fn => { cancelFn.current = fn; },
    };
    try {
      const res = await runTool(tool, null, o, ctx, queue);
      const url = URL.createObjectURL(res.blob);
      setItems(prev => [...prev, {
        id: ++seq.current, name: res.name, size: res.blob.size, kind: '',
        state: 'done', note: res.note || '', error: '', invalid: false,
        results: [{ name: res.name, blob: res.blob, url }], synthetic: true, progress: 1,
      }]);
      if (user) {
        saveConversionResult(user, tool, {
          status: 'success',
          fromFormat: KIND_LABEL[queue[0] && queue[0].kind] || '',
          toFormat: (res.name.split('.').pop() || '').toUpperCase(),
          inputSize: queue.reduce((s, i) => s + i.size, 0),
          outputSize: res.blob.size,
          fileName: res.name,
        }, { name: res.name, blob: res.blob }).catch(() => {});
      }
      toast({ title: 'Konversi selesai', description: `${tool.title}: ${res.name} siap diunduh.` });
      base44.analytics.track({ eventName: 'tool_conversion', properties: { tool: tool.slug, status: 'success' } });
      notifyConversion(user, tool, { status: 'success', fileName: res.name }).catch(() => {});
      } catch (e) {
      queue.forEach(i => update(i.id, { state: 'idle', progress: 0 }));
      setAlert(e && e.user ? e.message : 'Terjadi kesalahan. Coba lagi.');
      if (!(e && e.user)) console.error(e);
      }
      setRunning(false);
    cancelFn.current = null;
  }

  async function run() {
    if (running) return;
    if (user?.account_status === 'blocked' || user?.role === 'blocked') { setAlert('Akun ini diblokir. Akses konversi akun dihentikan; hubungi pengelola untuk peninjauan.'); return; }
    if (tool.server) return;
    if (disabledTools && disabledTools.includes(slug)) { setAlert('Tool ini sedang dinonaktifkan oleh admin. Coba lagi nanti.'); return; }
    if (user) { const current = await base44.auth.me(); if (current.account_status === 'blocked' || current.role === 'blocked') { setAlert('Akun ini diblokir. Hubungi pengelola untuk peninjauan.'); return; } }
    const o = readOpts();
    if (tool.op === 'remove-bg') {
      const code = acct ? acct.planCode : 'free';
      o.maxPx = ['premium', 'pro'].includes(code) ? 3008 : code === 'basic' || code === 'standard' ? 1500 : 613;
    }
    let queue = items.filter(i => i.state === 'idle' || (i.state === 'error' && !i.invalid));
    if (!queue.length) return;
    if (user && acct) {
      const oversized = queue.filter(i => i.size > acct.plan.max_file_mb * 1048576);
      if (oversized.length) {
        const allowed = queue.filter(i => !oversized.includes(i));
        setAlert(`Paket ${acct.plan.name} membatasi file sampai ${acct.plan.max_file_mb} MB per file.${allowed.length ? ' File berlebih dilewati.' : ''}`);
        if (!allowed.length) return;
        queue = allowed;
      }
      if (acct.remaining <= 0) {
        setAlert('Kuota harian habis. Lanjutkan besok atau langganan Premium dari dashboard akunmu.');
        return;
      }
    }
    if (tool.batch) return runBatch(queue, o);
    setRunning(true); cancelled.current = false; setAlert('');
    queue.forEach(i => update(i.id, { state: 'working', error: '', note: '', progress: 0 }));
    for (const it of queue) {
      if (cancelled.current) { update(it.id, { state: 'idle', note: 'Dibatalkan.' }); continue; }
      const ctx = {
        progress: f => update(it.id, { progress: Math.max(0, Math.min(1, f)) }),
        note: m => update(it.id, { note: m }),
        setCancel: fn => { cancelFn.current = fn; },
      };
      try {
        const res = await runTool(tool, it, o, ctx);
        const list = Array.isArray(res) ? res : [res];
        const results = list.map(r => ({ name: r.name, blob: r.blob, url: URL.createObjectURL(r.blob) }));
        update(it.id, { state: 'done', results, note: list[0].note || '' });
        if (user) {
          saveConversionResult(user, tool, {
            status: 'success',
            fromFormat: KIND_LABEL[it.kind] || it.kind || '',
            toFormat: (results[0].name.split('.').pop() || '').toUpperCase(),
            inputSize: it.size,
            outputSize: results.reduce((s, r) => s + r.blob.size, 0),
            fileName: results[0].name,
          }, results[0]).catch(() => {});
        }
        toast({ title: 'Konversi selesai', description: `${tool.title}: ${results[0].name} siap diunduh.` });
        notifyConversion(user, tool, { status: 'success', fileName: results[0].name }).catch(() => {});
      } catch (e) {
        if (cancelled.current) update(it.id, { state: 'idle', note: 'Dibatalkan.' });
        else {
          update(it.id, { state: 'error', error: e && e.user ? e.message : 'Terjadi kesalahan. Coba lagi.' });
          if (!(e && e.user)) console.error(e);
          if (user) {
            logConversion(user, tool, { status: 'failed', fromFormat: KIND_LABEL[it.kind] || it.kind || '', inputSize: it.size, message: e && e.user ? e.message : 'kesalahan tidak diketahui' }).catch(() => {});
            notifyConversion(user, tool, { status: 'failed', message: e && e.user ? e.message : 'kesalahan tidak diketahui' }).catch(() => {});
          }
          toast({ title: 'Konversi gagal', description: e && e.user ? e.message : 'Terjadi kesalahan. Coba lagi.', variant: 'destructive' });
        }
      }
      cancelFn.current = null;
    }
    setRunning(false);
  }

  function cancelRun() {
    cancelled.current = true;
    if (cancelFn.current) cancelFn.current();
  }

  const removeItem = id => setItems(prev => {
    const it = prev.find(i => i.id === id);
    if (it) (it.results || []).forEach(r => r.url && URL.revokeObjectURL(r.url));
    return prev.filter(i => i.id !== id);
  });

  const moveItem = (id, dir) => setItems(prev => {
    const a = prev.findIndex(i => i.id === id), b = a + dir;
    if (a < 0 || b < 0 || b >= prev.length) return prev;
    const next = [...prev];
    [next[a], next[b]] = [next[b], next[a]];
    return next;
  });

  const doneItems = items.filter(i => i.state === 'done' && i.results && i.results.length);
  const allResults = doneItems.flatMap(i => i.results);
  const canZip = !running && allResults.length > 1;
  const pending = items.some(i => i.state === 'idle' || (i.state === 'error' && !i.invalid));
  const related = TOOLS.filter(t => t.cat === tool.cat && t.slug !== tool.slug).slice(0, 5);

  let sumText = null;
  if (doneItems.length && !running) {
    if (tool.compare) {
      const before = doneItems.filter(i => !i.synthetic).reduce((s, i) => s + i.size, 0);
      const after = allResults.reduce((s, r) => s + r.blob.size, 0);
      if (before > 0) {
        const p = Math.max(Math.round((1 - after / before) * 100), 0);
        sumText = `${doneItems.length} file selesai · Hemat ${p}% (${fmtSize(before)} → ${fmtSize(after)})`;
      } else sumText = `${doneItems.length} file selesai`;
    } else sumText = `${allResults.length} file selesai`;
  }

  async function downloadZip() {
    try {
      const blob = await zipResults(allResults);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hasil-konvertin.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setAlert('ZIP gagal dibuat. Unduh file satu per satu.');
    }
  }

  return (
    <>
      <div className="wrap">
        <p className="crumb"><Link to="/">Konvertin</Link> / <Link to={`/kategori/${tool.cat}`}>{CAT_LABEL[tool.cat]}</Link> / {tool.title}</p>
        <div className="pt-5 pb-8">
          <div className="flex items-center gap-4 mb-3"><span className="inline-flex shrink-0 p-3 border-2 border-ink bg-secondary"><ToolIcon category={tool.cat} size={27} /></span><h1 className="text-[clamp(2rem,4.6vw,3.2rem)] m-0">{tool.title}</h1></div>
          <p className="max-w-[58ch] text-[1.1rem] m-0">{tool.desc}</p>
        </div>

        {alert && (
          <div className="notice err mb-6" role="alert"><b>Ada masalah</b><span>{alert}</span></div>
        )}

        {(
          <div id="tool" className="grid md:grid-cols-[minmax(0,1fr)_330px] gap-6 md:gap-10 items-start">
            {/* area dropzone & daftar file */}
            <div>
              {tool.server && (
                <div className="notice mb-6" role="status"><b>Segera aktif</b><span>Pemroses tool ini sedang disiapkan dan akan diaktifkan pada pembaruan berikutnya. Lihat tool serupa di kategori ini yang sudah bisa dipakai.</span></div>
              )}
              {disabledTools && disabledTools.includes(slug) && (
                <div className="notice err mb-6" role="alert"><b>Tool dimatikan sementara</b><span>Tool ini sedang dinonaktifkan oleh admin. Coba lagi nanti.</span></div>
              )}
              <label
                className={`dropzone ${over ? 'over' : ''}`}
                onDragEnter={e => { e.preventDefault(); setOver(true); }}
                onDragOver={e => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={e => { e.preventDefault(); setOver(false); if (e.dataTransfer && e.dataTransfer.files.length) addRef.current(e.dataTransfer.files); }}
              >
                <input type="file" accept={tool.accept === '*' ? undefined : tool.accept} disabled={tool.server || running} multiple onChange={e => { addRef.current(e.target.files); e.target.value = ''; }} />
                <strong className="block text-[1.7rem] font-extrabold leading-[1.1] tracking-[-0.02em] mb-2">{t('Tarik file ke sini', 'Drop your files here')}</strong>
                <span className="block text-muted-foreground text-[0.97rem]">{t('atau klik untuk memilih, atau tempel dengan Ctrl+V. Sampai 10 file.', 'or click to choose, or paste with Ctrl+V. Up to 10 files.')}</span>
                <span className="formats">{tool.formats} &middot; {tool.maxMB} MB per file</span>
              </label>
              <ul className="mt-7 list-none p-0 m-0">
                {items.map(it => (
                  <li key={it.id} className="card-in grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 items-center p-3.5 mb-3.5 bg-card border-[3px] border-ink shadow-neu-sm">
                    <span className="font-extrabold truncate" title={it.name}>{it.name}</span>
                    <div className="flex gap-2 justify-end">
                      {(it.results || []).map((r, idx) => (
                        <a key={idx} className="dl" href={r.url} download={r.name}>
                          {t('Unduh', 'Download')}{it.results.length > 1 ? ` ${idx + 1}` : ''}
                        </a>
                      ))}
                      {tool.batch && !it.synthetic && (
                        <>
                          <button type="button" className="rm" onClick={() => moveItem(it.id, -1)} aria-label="Geser ke atas">▲</button>
                          <button type="button" className="rm" onClick={() => moveItem(it.id, 1)} aria-label="Geser ke bawah">▼</button>
                        </>
                      )}
                      <button type="button" className="rm" onClick={() => removeItem(it.id)} aria-label="Hapus dari daftar">✕</button>
                    </div>
                    <span className="font-mono text-[0.8rem] text-muted-foreground">{fmtSize(it.size)}{it.kind ? ` · ${KIND_LABEL[it.kind] || it.kind}` : ''}</span>
                    <span className={`justify-self-end font-mono text-[0.8rem] font-bold ${it.state === 'done' ? 'text-ok' : it.state === 'error' ? 'text-err' : 'text-muted-foreground'}`}>
                      {stateLabel(it, tool)}
                    </span>
                    {tool.preview && it.state === 'done' && (it.results || []).map((r, idx) => (
                      <img key={`pv-${idx}`} src={r.url} alt={`Pratinjau ${it.name}`} className="col-span-2 h-56 w-full border-2 border-ink object-contain bg-secondary" />
                    ))}
                    {it.state === 'working' && (
                      <div className="col-span-2 h-3 bg-card border-2 border-ink">
                        <i className="block h-full bg-primary transition-all duration-300" style={{ width: `${Math.round((it.progress || 0) * 100)}%` }} />
                      </div>
                    )}
                    {(it.error || it.note) && (
                      <p className={`col-span-2 text-[0.9rem] m-0 ${it.error ? 'text-err' : 'text-muted-foreground'}`}>{it.error || it.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <form className="panel p-[22px] pb-6 md:sticky md:top-[92px]" onSubmit={e => e.preventDefault()}>
              <h2 className="text-[1.3rem] mb-4">{t('Opsi', 'Options')}</h2>
              {(tool.opts || []).filter(f => !(f.hideIf && f.hideIf(opts))).map(f => (
                <OptionField key={f.key || f.label} f={f} value={opts[f.key]}
                  onChange={v => { resetDone(); setOpts(prev => ({ ...prev, [f.key]: v })); }} />
              ))}
              <div className="flex flex-col gap-3.5 mt-6">
                <button type="button" className="btn-neu" disabled={running || !pending || (disabledTools ? disabledTools.includes(slug) : false)} onClick={run}>{running ? t('Memproses…', 'Processing…') : t('Konversi', 'Convert')}</button>
                <button type="button" className="btn-neu ghost" hidden={!running} onClick={cancelRun}>{t('Batalkan', 'Cancel')}</button>
                <button type="button" className="btn-neu ghost" hidden={!canZip} onClick={downloadZip}>{t('Unduh semua (ZIP)', 'Download all (ZIP)')}</button>
              </div>
              {sumText && (
                <p className="font-mono text-[0.9rem] mt-5 pt-4 border-t-2 border-dashed border-ink m-0">{sumText}</p>
              )}
            </form>
          </div>
        )}

        <div className="mt-[72px] grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="chip-h2">Yang perlu kamu tahu</h2>
            <ul className="m-0 pl-[1.1em]">
              {tool.notes.map((n, i) => <li key={i} className="mb-2">{n}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="chip-h2">Tool lain</h2>
            <ul className="list-none p-0 m-0">
              {related.map(t => (
                <li key={t.slug} className="border-b-2 border-rule last:border-b-0">
                  <Link to={`/tool/${t.slug}`} className="block py-3 font-bold text-ink no-underline">{t.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {tool.guide && (
          <section className="mt-[72px] max-w-[68ch]">
            <h2 className="chip-h2">Cara memakai</h2>
            <p>{tool.guide.intro}</p>
            <ol className="pl-[1.3em]">
              {tool.guide.steps.map((s, i) => <li key={i} className="mb-2">{s}</li>)}
            </ol>
            {tool.faqs && tool.faqs.length > 0 && (
              <>
                <h2 className="chip-h2 mt-10">Pertanyaan umum</h2>
                <div>
                  {tool.faqs.map(f => (
                    <details key={f.q} className="faq">
                      <summary>{f.q}</summary>
                      <p>{f.a}</p>
                    </details>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
        <ToolRating key={tool.slug} tool={tool} />
        <ToolFeedback key={`fb-${tool.slug}`} tool={tool} />
        <div className="h-[72px]" />
      </div>
    </>
  );
}