// Mesin konversi Konvertin — semua pemrosesan berjalan di browser.
import heic2any from 'heic2any';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';

import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import { runBrowserTool } from '@/lib/browserTools/dispatch';
import { buildOdt, buildOdp } from './odf';
import { imageUpscale } from './upscale';

export const KIND_LABEL = {
  jpg: 'JPG', png: 'PNG', webp: 'WEBP', heic: 'HEIC', pdf: 'PDF',
  mp3: 'MP3', wav: 'WAV', m4a: 'M4A', ogg: 'OGG', flac: 'FLAC', mp4: 'MP4',
  bmp: 'BMP', gif: 'GIF', svg: 'SVG', ico: 'ICO', avif: 'AVIF',
  aac: 'AAC', opus: 'OPUS',
  docx: 'DOCX', pptx: 'PPTX', xlsx: 'XLSX',
  mov: 'MOV', mkv: 'MKV', m4v: 'M4V', wmv: 'WMV', avi: 'AVI', mpg: 'MPG', ts: 'TS', '3gp': '3GP', flv: 'FLV', vob: 'VOB',
  tsv: 'TSV', jsonl: 'JSONL', ndjson: 'JSONL',
  srt: 'SRT', vtt: 'VTT', ssa: 'SSA', ass: 'ASS', sbv: 'SBV', stl: 'STL', obj: 'OBJ',
  epub: 'EPUB', odt: 'ODT', odp: 'ODP', html: 'HTML', htm: 'HTML',
  md: 'MD', markdown: 'MD', xml: 'XML', csv: 'CSV', json: 'JSON', txt: 'TXT',
  ole: 'format lama', zip: 'ZIP',
};

const MIME = {
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf',
  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac',
  bmp: 'image/bmp', gif: 'image/gif', ico: 'image/x-icon', avif: 'image/avif',
  aac: 'audio/aac', opus: 'audio/opus',
  mp4: 'video/mp4', webm: 'video/webm', avi: 'video/x-msvideo', mkv: 'video/x-matroska',
};

export function userError(message) {
  const e = new Error(message);
  e.user = true;
  return e;
}

export function extOf(name) {
  const m = /\.([^.]+)$/.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

export function baseName(name) {
  return (name || 'file').replace(/\.[^.]+$/, '');
}

export function fmtSize(n) {
  if (!n || n < 0) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1024 && i < 3) { n /= 1024; i++; }
  return `${i ? n.toFixed(n < 10 ? 1 : 0) : Math.round(n)} ${u[i]}`;
}

// ---- deteksi jenis file lewat magic bytes ----
export async function sniff(file) {
  const h = new Uint8Array(await file.slice(0, 96).arrayBuffer());
  const ascii = (o, l) => Array.from(h.slice(o, o + l), c => String.fromCharCode(c)).join('');
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'jpg';
  if (h[0] === 0x89 && ascii(1, 3) === 'PNG') return 'png';
  if (ascii(0, 4) === 'RIFF') {
    if (ascii(8, 4) === 'WEBP') return 'webp';
    if (ascii(8, 4) === 'WAVE') return 'wav';
    if (ascii(8, 4) === 'AVI ') return 'avi';
  }
  if (ascii(0, 4) === 'OggS') return ascii(28, 8) === 'OpusHead' ? 'opus' : 'ogg';
  if (ascii(0, 4) === 'fLaC') return 'flac';
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return extOf(file.name) === 'webm' ? 'webm' : 'mkv';
  if (ascii(4, 4) === 'ftyp') {
    const brand = ascii(8, 4).toLowerCase();
    if (brand.startsWith('m4a')) return extOf(file.name) === 'm4r' ? 'm4r' : 'm4a';
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (brand.startsWith('he') || brand === 'mif1' || brand === 'msf1') return 'heic';
    if (brand.startsWith('m4v')) return 'm4v';
    if (brand.startsWith('3g')) return '3gp';
    if (brand.startsWith('qt')) return 'mov';
    return 'mp4';
  }
  if (ascii(0, 5) === '%PDF-') return 'pdf';
  if (h[0] === 0xff && (h[1] & 0xf6) === 0xf0) return 'aac';
  if (ascii(0, 3) === 'ID3' || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0)) return 'mp3';
  if (ascii(0, 3) === 'FLV') return 'flv';
  if (h[0] === 0x00 && h[1] === 0x00 && h[2] === 0x01 && (h[3] === 0xba || h[3] === 0xb3)) return ['mpeg', 'vob'].includes(extOf(file.name)) ? extOf(file.name) : 'mpg';
  if (h[0] === 0x30 && h[1] === 0x26 && h[2] === 0xb2 && h[3] === 0x75 && extOf(file.name) === 'wmv') return 'wmv';
  if (h[0] === 0x47 && extOf(file.name) === 'ts') return 'ts';
  if (h[0] === 0x42 && h[1] === 0x4d) return 'bmp';
  if (ascii(0, 3) === 'GIF') return 'gif';
  if (h[0] === 0x00 && h[1] === 0x00 && h[2] === 0x01 && h[3] === 0x00) return 'ico';
  if (ascii(0, 4) === 'glTF') return 'glb';
  if (ascii(0, 2) === '\x1f\x8b') return 'gz';
  if (extOf(file.name) === 'tar') return 'tar';
  if (ascii(0, 5) === '<?xml' || ascii(0, 4) === '<svg') return ['gpx', 'kml', 'fb2', 'xml'].includes(extOf(file.name)) ? extOf(file.name) : 'svg';
  const head64 = ascii(0, 64);
  if (ascii(0, 13) === '[Script Info]') return extOf(file.name) === 'ass' ? 'ass' : 'ssa';
  if (['fbx', '3ds'].includes(extOf(file.name))) return extOf(file.name);
  if (/^\d:\d{2}:\d{2}\.\d{3},\d:\d{2}:\d{2}\.\d{3}/.test(head64)) return 'sbv';
  if (ascii(0, 5) === 'solid') return 'stl';
  if (ascii(0, 2) === 'v ' || ascii(0, 2) === 'f ' || ascii(0, 2) === 'o ' || ascii(0, 7) === 'mtllib ') return 'obj';
  try {
    const n = h[80] | (h[81] << 8) | (h[82] << 16) | (h[83] << 24);
    if (n > 0 && n < 5000000 && Math.abs(file.size - (84 + n * 50)) <= 400) return 'stl';
  } catch { /* lewati */ }
  if (ascii(0, 2) === 'PK') return 'zip';
  if (h[0] === 0xd0 && h[1] === 0xcf) return 'ole';
  // Teks polos tidak punya magic bytes: deteksi dari isi + ekstensi
  if (!h.slice(0, 48).includes(0)) {
    const ext = extOf(file.name);
    const texty = {
      txt: 'txt', md: 'md', markdown: 'md', csv: 'csv', tsv: 'tsv', json: 'json', jsonl: 'jsonl', ndjson: 'jsonl',
      xml: 'xml', html: 'html', htm: 'html', srt: 'srt', vtt: 'vtt', ssa: 'ssa', ass: 'ass', sbv: 'sbv',
      obj: 'obj', ini: 'ini', env: 'env', yaml: 'yaml', yml: 'yaml', toml: 'toml', gpx: 'gpx', kml: 'kml',
      geojson: 'geojson', sql: 'sql', fb2: 'fb2', gltf: 'gltf',
    };
    if (texty[ext]) return texty[ext];
  }
  return null;
}

// ---- gambar ----
async function decodeViaImg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(userError('Browser tidak bisa membaca format gambar ini. Coba format lain.'));
      i.src = url;
    });
    return createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeImage(kind, file) {
  if (kind === 'heic') {
    const out = await heic2any({ blob: file, toType: 'image/png' });
    const blob = Array.isArray(out) ? out[0] : out;
    return createImageBitmap(blob);
  }
  if (kind === 'svg') return decodeViaImg(file);
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return decodeViaImg(file);
  }
}

function toCanvas(bitmap) {
  const c = document.createElement('canvas');
  c.width = bitmap.width;
  c.height = bitmap.height;
  c.getContext('2d').drawImage(bitmap, 0, 0);
  return c;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(userError('Gagal memproses gambar. Coba file lain.'))), type, quality);
  });
}

async function encodeImage(bitmap, fmt, quality) {
  if (fmt === 'jpg') {
    const c = document.createElement('canvas');
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0);
    return canvasToBlob(c, 'image/jpeg', quality);
  }
  return canvasToBlob(toCanvas(bitmap), fmt === 'png' ? 'image/png' : 'image/webp', quality);
}

function savedNote(before, after) {
  if (before && after && after < before) {
    const p = Math.round((1 - after / before) * 100);
    if (p > 0) return `Hemat ${p}% (${fmtSize(before)} → ${fmtSize(after)}).`;
  }
  return '';
}

export async function imageConvert(file, kind, o, ctx) {
  if (!o.format) throw userError('Pilih format tujuan dulu.');
  ctx.progress(0.15);
  const bitmap = await decodeImage(kind, file);
  ctx.progress(0.5);
  const blob = await encodeImage(bitmap, o.format, o.format === 'png' ? undefined : (o.quality ?? 80) / 100);
  ctx.progress(1);
  return { name: `${baseName(file.name)}.${o.format}`, blob, note: savedNote(file.size, blob.size) };
}

export async function imageResize(file, kind, o, ctx) {
  if (!o.w && !o.h) throw userError('Isi lebar atau tinggi dulu.');
  ctx.progress(0.15);
  const bitmap = await decodeImage(kind, file);
  const ar = bitmap.width / bitmap.height;
  let w = o.w, h = o.h;
  if (w && !h) h = Math.max(1, Math.round(w / ar));
  else if (h && !w) w = Math.max(1, Math.round(h * ar));
  else h = Math.max(1, Math.round(w / ar));
  w = Math.min(w, 10000);
  h = Math.min(h, 10000);
  ctx.progress(0.5);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cx = c.getContext('2d');
  cx.imageSmoothingEnabled = true;
  cx.imageSmoothingQuality = 'high';
  if (o.format === 'jpg') { cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h); }
  cx.drawImage(bitmap, 0, 0, w, h);
  const blob = await canvasToBlob(c, MIME[o.format], o.format === 'png' ? undefined : (o.quality ?? 80) / 100);
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}-${w}x${h}.${o.format}`,
    blob,
    note: `${bitmap.width}×${bitmap.height} → ${w}×${h}.`,
  };
}

export async function imageCompress(file, kind, o, ctx) {
  const fmt = kind === 'heic' ? 'jpg' : kind;
  const bitmap = await decodeImage(kind, file);
  ctx.progress(0.2);
  if (o.targetKB) {
    if (fmt === 'png') {
      const blob = await encodeImage(bitmap, 'png', undefined);
      ctx.progress(1);
      return { name: `${baseName(file.name)}-kompres.png`, blob, note: 'PNG disimpan ulang tanpa pengecilan kualitas. Untuk hemat lebih besar, ubah ke WEBP atau JPG.' };
    }
    const target = o.targetKB * 1024;
    let lo = 5, hi = 95, best = null, miss = null;
    for (let i = 0; i < 7; i++) {
      const q = Math.round((lo + hi) / 2);
      const blob = await encodeImage(bitmap, fmt, q / 100);
      ctx.progress(0.2 + (0.7 * (i + 1)) / 7);
      if (blob.size <= target) { best = { blob, q }; lo = q; }
      else { hi = q; if (!miss || blob.size < miss.blob.size) miss = { blob, q }; }
    }
    if (best) {
      return {
        name: `${baseName(file.name)}-kompres.${fmt}`,
        blob: best.blob,
        note: `Sasaran ${o.targetKB} KB tercapai pada kualitas ${best.q}. ${savedNote(file.size, best.blob.size)}`.trim(),
      };
    }
    const b = miss || { blob: await encodeImage(bitmap, fmt, 0.05), q: 5 };
    return {
      name: `${baseName(file.name)}-kompres.${fmt}`,
      blob: b.blob,
      note: `Sasaran ${o.targetKB} KB belum tercapai. Ini ukuran terkecil yang bisa dicapai (${fmtSize(b.blob.size)}).`,
    };
  }
  const blob = await encodeImage(bitmap, fmt, (o.quality ?? 80) / 100);
  ctx.progress(1);
  let note = savedNote(file.size, blob.size);
  if (!note) {
    if (fmt === 'png') note = 'PNG tanpa kehilangan data: ukuran bisa tetap. Untuk hemat lebih besar, ubah ke WEBP atau JPG.';
    else note = 'Ukuran tidak berubah banyak. Coba turunkan kualitas.';
  }
  return { name: `${baseName(file.name)}-kompres.${fmt}`, blob, note };
}

// ---- PDF (pdf-lib) ----
async function loadPdf(file) {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  } catch {
    throw userError(`Gagal membaca ${file.name}. PDF terproteksi password atau rusak.`);
  }
}

export async function pdfMerge(files, ctx) {
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    ctx.progress((i + 0.3) / (files.length + 0.4));
    const doc = await loadPdf(files[i].file);
    const pages = await out.copyPages(doc, doc.getPageIndices());
    pages.forEach(p => out.addPage(p));
  }
  ctx.progress(0.9);
  const bytes = await out.save();
  return {
    name: 'gabungan.pdf',
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: `${files.length} PDF digabung jadi ${out.getPageCount()} halaman.`,
  };
}

function parsePages(str, max) {
  const pages = [];
  for (const partRaw of String(str || '').split(',')) {
    const part = partRaw.trim();
    if (!part) continue;
    const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(part);
    if (m) {
      let a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      if (a > b) [a, b] = [b, a];
      for (let p = a; p <= b; p++) pages.push(p);
    } else if (/^\d+$/.test(part)) {
      pages.push(parseInt(part, 10));
    } else {
      throw userError(`Penulisan halaman tidak valid: "${part}". Pakai contoh: 1-3, 5`);
    }
  }
  const uniq = [...new Set(pages)].filter(p => p >= 1 && p <= max);
  if (!uniq.length) throw userError(`Tidak ada halaman valid. PDF ini punya ${max} halaman.`);
  return uniq;
}

export async function pdfSplit(file, o, ctx) {
  ctx.progress(0.2);
  const src = await loadPdf(file);
  const total = src.getPageCount();
  if (o.mode === 'all') {
    const results = [];
    for (let i = 0; i < total; i++) {
      const out = await PDFDocument.create();
      const [p] = await out.copyPages(src, [i]);
      out.addPage(p);
      const bytes = await out.save();
      results.push({ name: `${baseName(file.name)}-hal${i + 1}.pdf`, blob: new Blob([bytes], { type: 'application/pdf' }) });
      ctx.progress(0.3 + (0.6 * (i + 1)) / total);
    }
    return results;
  }
  const pages = parsePages(o.pages, total);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, pages.map(p => p - 1));
  copied.forEach(p => out.addPage(p));
  const bytes = await out.save();
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}-halaman.pdf`,
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: `${pages.length} dari ${total} halaman diambil.`,
  };
}

export async function imageToPdf(files, o, ctx) {
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const it = files[i];
    ctx.progress(0.1 + (0.8 * i) / files.length);
    let bitmap;
    try {
      bitmap = await decodeImage(it.kind, it.file);
    } catch {
      throw userError(`Gagal membaca ${it.name}.`);
    }
    let bytes, type;
    if (it.kind === 'jpg' || it.kind === 'png') {
      bytes = await it.file.arrayBuffer();
      type = it.kind;
    } else {
      const blob = await canvasToBlob(toCanvas(bitmap), 'image/png');
      bytes = await blob.arrayBuffer();
      type = 'png';
    }
    const img = type === 'jpg' ? await out.embedJpg(bytes) : await out.embedPng(bytes);
    const A4 = [595.28, 841.89], M = 36;
    let pw, ph, x, y, w, h;
    if (o.page === 'asli') {
      w = (bitmap.width * 72) / 96;
      h = (bitmap.height * 72) / 96;
      pw = w; ph = h; x = 0; y = 0;
    } else {
      pw = A4[0]; ph = A4[1];
      const maxW = pw - 2 * M, maxH = ph - 2 * M;
      const ar = img.width / img.height;
      w = maxW; h = w / ar;
      if (h > maxH) { h = maxH; w = h * ar; }
      x = (pw - w) / 2;
      y = (ph - h) / 2;
    }
    const page = out.addPage([pw, ph]);
    page.drawImage(img, { x, y, width: w, height: h });
  }
  ctx.progress(0.95);
  const bytes = await out.save();
  return {
    name: 'gambar-jadi-pdf.pdf',
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: `${files.length} gambar jadi ${out.getPageCount()} halaman PDF.`,
  };
}

// ---- audio (ffmpeg.wasm, dimuat sekali dari CDN) ----
let ffmpegPromise = null;
export function resetFFmpeg() { ffmpegPromise = null; }

async function loadFFmpeg() {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const ff = new FFmpeg();
      const base = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await ff.load({
        coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      return ff;
    })();
    ffmpegPromise.catch(() => { ffmpegPromise = null; });
  }
  return ffmpegPromise;
}

const AUDIO_ARGS = {
  mp3: br => ['-vn', '-c:a', 'libmp3lame', '-b:a', `${br || 192}k`],
  m4a: br => ['-vn', '-c:a', 'aac', '-b:a', `${br || 192}k`],
  ogg: br => ['-vn', '-c:a', 'libvorbis', '-b:a', `${br || 192}k`],
  wav: () => ['-vn', '-c:a', 'pcm_s16le'],
  flac: () => ['-vn', '-c:a', 'flac'],
  aac: br => ['-vn', '-c:a', 'aac', '-b:a', `${br || 192}k`],
  opus: br => ['-vn', '-c:a', 'libopus', '-b:a', `${br || 192}k`],
};

const VIDEO_ARGS = {
  mp4: br => ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-c:a', 'aac', '-b:a', `${br || 192}k`, '-movflags', 'faststart'],
  webm: br => ['-c:v', 'libvpx', '-b:v', '1200k', '-c:a', 'libvorbis', '-b:a', `${br || 128}k`],
  avi: br => ['-c:v', 'mpeg4', '-qscale:v', '5', '-c:a', 'libmp3lame', '-b:a', `${br || 192}k`],
  mkv: br => ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-c:a', 'aac', '-b:a', `${br || 192}k`],
};
const VIDEO_MIME = { mp4: 'video/mp4', webm: 'video/webm', avi: 'video/x-msvideo', mkv: 'video/x-matroska' };

async function ffmpegTranscode(file, kind, o, ctx, makeArgs, mime) {
  let ff;
  try {
    ff = await loadFFmpeg();
  } catch {
    throw userError('Gagal memuat mesin media. Periksa koneksi internet lalu coba lagi.');
  }
  const inName = `in.${extOf(file.name) || kind}`;
  const outName = `out.${o.format}`;
  await ff.writeFile(inName, await file.arrayBuffer());
  const args = ['-i', inName];
  if (o.ts) args.push('-ss', String(o.ts));
  if (o.te) args.push('-to', String(o.te));
  args.push(...makeArgs(o.bitrate), '-y', outName);
  const off = ff.on('progress', ({ progress }) => {
    try { ctx.progress(Math.max(0, Math.min(1, progress || 0))); } catch { /* abaikan */ }
  });
  ctx.setCancel(() => { try { ff.terminate(); } catch { /* abaikan */ } resetFFmpeg(); });
  try {
    await ff.exec(args);
  } finally {
    off();
  }
  let data;
  try {
    data = await ff.readFile(outName);
  } catch {
    throw userError('Konversi gagal. Coba format lain atau file yang lebih kecil.');
  }
  ff.deleteFile(inName).catch(() => {});
  ff.deleteFile(outName).catch(() => {});
  const u8 = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (!u8.length) throw userError('Konversi gagal. Coba format lain.');
  return {
    name: `${baseName(file.name)}.${o.format}`,
    blob: new Blob([u8], { type: mime[o.format] }),
    note: savedNote(file.size, u8.length),
  };
}

export async function audioConvert(file, kind, o, ctx) {
  return ffmpegTranscode(file, kind, o, ctx, AUDIO_ARGS[o.format] || AUDIO_ARGS.mp3, MIME);
}

export async function videoConvert(file, kind, o, ctx) {
  return ffmpegTranscode(file, kind, o, ctx, VIDEO_ARGS[o.format] || VIDEO_ARGS.mp4, VIDEO_MIME);
}

// ---- kompres dokumen & ekstrak teks (browser) ----
export async function pdfCompress(file, o, ctx) {
  ctx.progress(0.2);
  const doc = await loadPdf(file);
  ctx.progress(0.55);
  const bytes = await doc.save({ useObjectStreams: true });
  ctx.progress(1);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return {
    name: `${baseName(file.name)}-kompres.pdf`,
    blob,
    note: savedNote(file.size, blob.size) || 'Struktur PDF ini sudah efisien; ukuran tidak berkurang lagi. Untuk PDF hasil scan, kompres gambar di dalamnya terlebih dulu.',
  };
}

export async function zipRecompress(file, o, ctx) {
  ctx.progress(0.2);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  ctx.progress(0.55);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } });
  ctx.progress(1);
  const ext = extOf(file.name) || 'docx';
  return {
    name: `${baseName(file.name)}-kompres.${ext}`,
    blob,
    note: savedNote(file.size, blob.size) || 'Dokumen ini sudah terkompresi penuh; ukuran tidak berkurang lagi. Kecilkan gambar di dalamnya lewat tool kompres gambar untuk hemat lebih besar.',
  };
}

function decodeXmlEnt(s) {
  return String(s)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

export async function docxExtract(file, o, ctx) {
  ctx.progress(0.2);
  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw userError('Gagal membaca DOCX. Pastikan file tidak terproteksi password.');
  }
  const entry = zip.file('word/document.xml');
  if (!entry) throw userError('File ini bukan DOCX yang valid.');
  const xml = await entry.async('string');
  ctx.progress(0.6);
  const blocks = []; // {text, size, bold}
  for (const p of xml.split(/<\/w:p>/)) {
    const raw = (p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('');
    const text = decodeXmlEnt(raw);
    if (!text.trim()) continue;
    const style = /w:pStyle w:val="([^"]+)"/.exec(p);
    const st = style ? style[1] : '';
    const head = /^Heading(\d)$/i.exec(st);
    const isTitle = /^(Title|Judul)$/i.test(st);
    const isList = /ListParagraph/i.test(st);
    let size = 12, bold = false, txt = text;
    if (head) { const lvl = Math.min(Number(head[1]), 6); size = 20 - lvl * 2; bold = true; txt = isList ? text : text; }
    else if (isTitle) { size = 26; bold = true; }
    blocks.push({ text: txt, size, bold });
    if (o.markdown) {
      let md = text;
      if (head) md = `${'#'.repeat(Math.min(Number(head[1]), 6))} ${text}`;
      else if (isTitle) md = `# ${text}`;
      else if (isList) md = `- ${text}`;
      blocks[blocks.length - 1].md = md;
    }
  }
  ctx.progress(0.95);
  if (!blocks.length) throw userError('Tidak ada teks yang bisa diambil dari dokumen ini.');
  const textOut = blocks.map(b => (o.markdown ? (b.md ?? b.text) : b.text)).join('\n');
  const blob = new Blob([textOut], { type: o.markdown ? 'text/markdown' : 'text/plain' });
  ctx.progress(1);
  return { name: `${baseName(file.name)}.${o.markdown ? 'md' : 'txt'}`, blob, note: `${blocks.length} paragraf diambil. Gambar, tabel, dan tata letak tidak disalin.`, blocks };
}

// Ubah blok paragraf jadi PDF (dipakai word-ke-pdf dan pptx-ke-pdf)
async function blocksToPdf(blocks, outName, note) {
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const bold = await out.embedFont(StandardFonts.HelveticaBold);
  const A4 = [595.28, 841.89], M = 54;
  let page = out.addPage(A4);
  let y = A4[1] - M;
  for (const b of blocks) {
    if (!y) { page = out.addPage(A4); y = A4[1] - M; }
    const size = Math.max(9, Math.min(26, b.size || 12));
    const f = b.bold ? bold : font;
    const maxW = A4[0] - 2 * M;
    const words = b.text.split(/\s+/);
    let line = '';
    const lines = [];
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (f.widthOfTextAtSize(t, size) > maxW && line) { lines.push(line); line = w; }
      else line = t;
    }
    if (line) lines.push(line);
    for (const l of lines) {
      if (y < M + size) { page = out.addPage(A4); y = A4[1] - M; }
      page.drawText(l, { x: M, y: y - size, size, font: f, color: rgb(0, 0, 0) });
      y -= size + 4;
    }
    y -= 6;
  }
  const bytes = await out.save();
  return { name: outName, blob: new Blob([bytes], { type: 'application/pdf' }), note };
}

export async function docxToPdf(file, o, ctx) {
  const r = await docxExtract(file, { markdown: false }, ctx);
  ctx.progress(0.7);
  const res = await blocksToPdf(r.blocks, `${baseName(file.name)}.pdf`, `Isi teks dokumen jadi PDF. Tabel dan gambar belum tersalin.`);
  ctx.progress(1);
  return res;
}

export async function pptxExtract(file, o, ctx) {
  ctx.progress(0.2);
  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw userError('Gagal membaca PPTX. Pastikan file tidak terproteksi password.');
  }
  const slides = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => (parseInt(/slide(\d+)\.xml$/.exec(a)[1], 10) - parseInt(/slide(\d+)\.xml$/.exec(b)[1], 10)));
  if (!slides.length) throw userError('File ini bukan PPTX yang valid.');
  const parts = [];
  for (let i = 0; i < slides.length; i++) {
    const xml = await zip.file(slides[i]).async('string');
    const texts = (xml.match(/<a:t>([\s\S]*?)<\/a:t>/g) || []).map(t => decodeXmlEnt(t.replace(/<[^>]+>/g, ''))).filter(t => t.trim());
    parts.push(`--- Slide ${i + 1} ---\n${texts.join('\n')}`);
    ctx.progress(0.2 + (0.7 * (i + 1)) / slides.length);
  }
  ctx.progress(0.95);
  const blob = new Blob([parts.join('\n\n')], { type: 'text/plain' });
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.txt`,
    blob,
    note: `Teks dari ${slides.length} slide diambil. Gambar, animasi, dan catatan presenter tidak disalin.`,
  };
}

export async function pptxToPdf(file, o, ctx) {
  let zip;
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer());
  } catch {
    throw userError('Gagal membaca PPTX. Pastikan file tidak terproteksi password.');
  }
  const slides = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => (parseInt(/slide(\d+)\.xml$/.exec(a)[1], 10) - parseInt(/slide(\d+)\.xml$/.exec(b)[1], 10)));
  if (!slides.length) throw userError('File ini bukan PPTX yang valid.');
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const A4 = [595.28, 841.89], M = 54;
  for (let i = 0; i < slides.length; i++) {
    ctx.progress(0.15 + (0.75 * i) / slides.length);
    const xml = await zip.file(slides[i]).async('string');
    const texts = (xml.match(/<a:t>([\s\S]*?)<\/a:t>/g) || []).map(t => decodeXmlEnt(t.replace(/<[^>]+>/g, ''))).filter(t => t.trim());
    const page = out.addPage(A4);
    let y = A4[1] - M;
    const title = texts.shift() || `Slide ${i + 1}`;
    page.drawText(title.slice(0, 80), { x: M, y, size: 16, font, color: rgb(0, 0, 0) });
    y -= 26;
    for (const t of texts) {
      const words = t.split(/\s+/);
      let line = '';
      for (const w of words) {
        const s2 = line ? `${line} ${w}` : w;
        if (font.widthOfTextAtSize(s2, 12) > A4[0] - 2 * M && line) { page.drawText(line, { x: M, y, size: 12, font, color: rgb(0, 0, 0) }); y -= 18; line = w; }
        else line = s2;
      }
      if (line) { page.drawText(line, { x: M, y, size: 12, font, color: rgb(0, 0, 0) }); y -= 18; }
      if (y < M) break;
    }
  }
  const bytes = await out.save();
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.pdf`,
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: `Teks tiap slide jadi ${slides.length} halaman PDF. Gambar dan animasi belum tersalin.`,
  };
}

// Dekompres dan decode stream PDF (FlateDecode) ke teks mentah
async function decodePdfStream(streamObj) {
  let bytes;
  try {
    bytes = streamObj.getContents ? streamObj.getContents() : null;
  } catch { bytes = null; }
  if (!bytes || !bytes.length) return '';
  // Coba inflate lewat browser DecompressionStream; jika tidak ada, lewati
  if (typeof DecompressionStream === 'function') {
    try {
      const ds = new DecompressionStream('deflate');
      const blob = new Blob([bytes]);
      const stream = blob.stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return extractTextOps(new Uint8Array(ab));
    } catch { return ''; }
  }
  return extractTextOps(bytes);
}

// Baca operator Tj / TJ dari stream konten untuk mengambil teks
function extractTextOps(u8) {
  // Konversi ke string latin1 agar byte tetap per karakter
  let s = '';
  const chunk = 8192;
  for (let i = 0; i < u8.length; i += chunk) {
    s += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  let out = '';
  const re = /\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[\s\S]*?)\]\s*TJ/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const frag = m[0];
    const parts = frag.match(/\((?:\\.|[^\\)])*\)/g) || [];
    for (const p of parts) {
      let t = p.slice(1, -1)
        .replace(/\\([\\()])/g, '$1')
        .replace(/\\n/g, '\n').replace(/\\r/g, '\n').replace(/\\t/g, '\t')
        .replace(/\\[0-7]{1,3}/g, oct => String.fromCharCode(parseInt(oct.slice(1), 8)));
      out += t;
    }
    out += ' ';
  }
  return out.replace(/\n{3,}/g, '\n\n');
}

// Ambil teks dari PDF menggunakan pdf-lib (tanpa OCR)
export async function pdfText(file, o, ctx) {
  ctx.progress(0.2);
  const src = await loadPdf(file);
  const total = src.getPageCount();
  let all = '';
  for (let i = 0; i < total; i++) {
    const page = src.getPage(i);
    try {
      const { Contents } = page.node.normalizedEntries();
      const list = Contents instanceof Array ? Contents.asArray() : (Contents ? [Contents] : []);
      for (const entry of list) {
        const st = src.context.lookup(entry);
        const dec = await decodePdfStream(st);
        if (dec) all += dec;
      }
    } catch { /* lewati halaman yang tidak terbaca */ }
    ctx.progress(0.2 + (0.7 * (i + 1)) / total);
  }
  ctx.progress(0.95);
  if (!all.trim()) throw userError('Tidak ada teks yang bisa diambil. PDF ini mungkin hasil scan.');
  const blob = new Blob([all], { type: 'text/plain' });
  ctx.progress(1);
  return { name: `${baseName(file.name)}.txt`, blob, note: `Teks dari ${total} halaman diambil.` };
}

// PDF teks jadi DOCX: kotak sederhana berisi paragraf per baris
// (pembuat DOCX-nya di docxFromParas di atas, dipakai juga TXT→DOCX)
export async function pdfTextToDocx(file, o, ctx) {
  ctx.progress(0.15);
  const r = await pdfText(file, { ...o }, ctx);
  ctx.progress(0.6);
  const text = await r.blob.text();
  const paras = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  ctx.progress(0.7);
  const blob = await docxFromParas(paras);
  ctx.progress(1);
  return { name: `${baseName(file.name)}.docx`, blob, note: `${paras.length} paragraf jadi DOCX. Tabel, gambar, dan tata letak belum tersalin.` };
}

// ---- spreadsheet & dokumen teks (semua di browser) ----
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ODS_MIME = 'application/vnd.oasis.opendocument.spreadsheet';
const CSV_MIME = 'text/csv;charset=utf-8';

function wbToBlob(wb, bookType, mime) {
  const buf = XLSX.write(wb, { type: 'array', bookType });
  return new Blob([buf], { type: mime });
}

async function readWorkbook(file, label) {
  try {
    return XLSX.read(await file.arrayBuffer(), { type: 'array' });
  } catch {
    throw userError(`Gagal membaca ${label}. Pastikan file tidak rusak atau terproteksi password.`);
  }
}

// Render lembar kerja jadi halaman PDF (dipakai XLSX/ODS/CSV ke PDF)
async function sheetsToPdf(wb, outName, ctx) {
  const sheets = wb.SheetNames;
  if (!sheets.length) throw userError('Dokumen ini tidak berisi lembar kerja.');
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const fontBold = await out.embedFont(StandardFonts.HelveticaBold);
  const A4 = [595.28, 841.89], M = 42;
  for (let i = 0; i < sheets.length; i++) {
    ctx.progress(0.15 + (0.75 * i) / sheets.length);
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheets[i]], { header: 1, raw: false, defval: '' });
    const page = out.addPage(A4);
    let y = A4[1] - M;
    page.drawText(sheets[i], { x: M, y, size: 15, font: fontBold, color: rgb(0, 0, 0) });
    y -= 26;
    if (!rows.length) rows.push(['(lembar kosong)']);
    for (const r of rows.slice(0, 180)) {
      const cells = (r || []).map(c => String(c == null ? '' : c).replace(/[\r\n]+/g, ' ').trim()).filter(c => c);
      if (!cells.length) { y -= 10; continue; }
      const colW = (A4[0] - 2 * M) / Math.min(Math.max(cells.length, 1), 6);
      for (let ci = 0; ci < Math.min(cells.length, 6); ci++) {
        page.drawText(cells[ci].slice(0, 40), { x: M + ci * colW, y, size: 10, font, color: rgb(0, 0, 0) });
      }
      y -= 16;
      if (y < M) break;
    }
  }
  const bytes = await out.save();
  ctx.progress(1);
  return {
    name: `${outName}.pdf`,
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: `Tiap lembar kerja jadi satu halaman PDF. Format warna, grafik, dan merge sel tidak tersalin.`,
  };
}

export async function xlsxToPdf(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  return sheetsToPdf(wb, baseName(file.name), ctx);
}

export async function csvToPdf(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV. Pastikan formatnya teks CSV UTF-8.'); }
  ctx.progress(0.5);
  return sheetsToPdf(wb, baseName(file.name), ctx);
}

export async function xlsxToCsv(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw userError('Workbook ini tidak berisi lembar kerja.');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.csv`,
    blob: new Blob(['\uFEFF' + XLSX.utils.sheet_to_csv(sheet)], { type: CSV_MIME }),
    note: `Lembar pertama (${wb.SheetNames[0]}) diekspor jadi CSV UTF-8.`,
  };
}

export async function odsToCsv(file, o, ctx) {
  const wb = await readWorkbook(file, 'ODS');
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw userError('Workbook ini tidak berisi lembar kerja.');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.csv`,
    blob: new Blob(['\uFEFF' + XLSX.utils.sheet_to_csv(sheet)], { type: CSV_MIME }),
    note: `Lembar pertama (${wb.SheetNames[0]}) diekspor jadi CSV UTF-8.`,
  };
}

export async function odsToXlsx(file, o, ctx) {
  const wb = await readWorkbook(file, 'ODS');
  ctx.progress(0.7);
  return {
    name: `${baseName(file.name)}.xlsx`,
    blob: wbToBlob(wb, 'xlsx', XLSX_MIME),
    note: 'Workbook ODS jadi XLSX, semua lembar kerja ikut.',
  };
}

export async function xlsxToOds(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  ctx.progress(0.7);
  return {
    name: `${baseName(file.name)}.ods`,
    blob: wbToBlob(wb, 'ods', ODS_MIME),
    note: 'Workbook XLSX jadi ODS untuk LibreOffice, semua lembar kerja ikut.',
  };
}

export async function csvToXlsx(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV. Pastikan formatnya teks CSV UTF-8.'); }
  ctx.progress(0.8);
  const out = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(out, wb.Sheets[wb.SheetNames[0]], 'Sheet1');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.xlsx`,
    blob: wbToBlob(out, 'xlsx', XLSX_MIME),
    note: 'CSV jadi workbook XLSX, satu lembar kerja.',
  };
}

export async function csvToJson(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV. Pastikan formatnya teks CSV UTF-8.'); }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.json`,
    blob: new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }),
    note: `${rows.length} baris jadi JSON. Baris pertama CSV dipakai sebagai kunci.`,
  };
}

export async function xlsxToJson(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.json`,
    blob: new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }),
    note: `${rows.length} baris lembar pertama jadi JSON.`,
  };
}

export async function jsonToCsv(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('Gagal membaca JSON.'); }
  if (!Array.isArray(data) || !data.length || typeof data[0] !== 'object' || data[0] === null) {
    throw userError('JSON harus berupa array berisi objek, mis. [{"nama":"Budi"}].');
  }
  const ws = XLSX.utils.json_to_sheet(data);
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.csv`,
    blob: new Blob(['\uFEFF' + XLSX.utils.sheet_to_csv(ws)], { type: CSV_MIME }),
    note: `${data.length} baris JSON jadi CSV UTF-8.`,
  };
}

export async function jsonToXlsx(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('Gagal membaca JSON.'); }
  if (!Array.isArray(data) || !data.length || typeof data[0] !== 'object' || data[0] === null) {
    throw userError('JSON harus berupa array berisi objek, mis. [{"nama":"Budi"}].');
  }
  const out = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(out, XLSX.utils.json_to_sheet(data), 'Sheet1');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.xlsx`,
    blob: wbToBlob(out, 'xlsx', XLSX_MIME),
    note: `${data.length} baris JSON jadi workbook XLSX.`,
  };
}

// DOCX sederhana dari daftar paragraf (dipakai PDF→DOCX dan TXT→DOCX)
async function docxFromParas(paras) {
  const zip = new JSZip();
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paras.map(p => `<w:p><w:r><w:t xml:space="preserve">${esc(p)}</w:t></w:r></w:p>`).join('')}<w:sectPr/></w:body></w:document>`;
  const ctXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>`;
  zip.file('[Content_Types].xml', ctXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('word/document.xml', docXml);
  zip.file('word/_rels/document.xml.rels', docRelsXml);
  return zip.generateAsync({ type: 'blob' });
}

export async function txtToDocx(file, o, ctx) {
  const text = await file.text();
  const paras = text.split(/\r?\n/).map(s => s.trimEnd()).filter(s => s.trim());
  if (!paras.length) throw userError('File teks ini kosong.');
  ctx.progress(0.6);
  const blob = await docxFromParas(paras);
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.docx`,
    blob,
    note: `${paras.length} baris jadi paragraf DOCX (UTF-8).`,
  };
}

export async function txtToPdf(file, o, ctx) {
  const text = await file.text();
  if (!text.trim()) throw userError('File teks ini kosong.');
  ctx.progress(0.3);
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const A4 = [595.28, 841.89], M = 54;
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) { lines.push(''); continue; }
    let line = '';
    for (const w of raw.split(/\s+/)) {
      const t = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(t, 11) > A4[0] - 2 * M && line) { lines.push(line); line = w; }
      else line = t;
    }
    lines.push(line);
  }
  ctx.progress(0.6);
  let page = out.addPage(A4);
  let y = A4[1] - M;
  for (const l of lines) {
    if (y < M) { page = out.addPage(A4); y = A4[1] - M; }
    if (l) page.drawText(l, { x: M, y, size: 11, font, color: rgb(0, 0, 0) });
    y -= 16;
  }
  const bytes = await out.save();
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.pdf`,
    blob: new Blob([bytes], { type: 'application/pdf' }),
    note: 'Teks jadi PDF rapi, tiap baris jadi paragraf. Karakter non-Latin belum didukung.',
  };
}

export async function txtToMd(file, o, ctx) {
  const text = await file.text();
  if (!text.trim()) throw userError('File teks ini kosong.');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.md`,
    blob: new Blob([text], { type: 'text/markdown' }),
    note: 'Teks tersalin apa adanya sebagai Markdown. Tambahkan tanda # untuk judul atau ** untuk tebal bila perlu.',
  };
}

// Konverter Markdown mini: judul, tebal/miring, kode, dan daftar
export async function mdToHtml(file, o, ctx) {
  const text = await file.text();
  if (!text.trim()) throw userError('File Markdown ini kosong.');
  ctx.progress(0.5);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = s => esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = [];
  let inCode = false, listOpen = false;
  const closeList = () => { if (listOpen) { out.push('</ul>'); listOpen = false; } };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (/^```/.test(line)) { closeList(); out.push(inCode ? '</pre>' : '<pre>'); inCode = !inCode; continue; }
    if (inCode) { out.push(esc(line)); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) { closeList(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (/^[-*]\s+/.test(line)) {
      if (!listOpen) { out.push('<ul>'); listOpen = true; }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    closeList();
    if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  ctx.progress(1);
  const html = `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>${esc(baseName(file.name))}</title><body>${out.join('\n')}</body></html>`;
  return {
    name: `${baseName(file.name)}.html`,
    blob: new Blob([html], { type: 'text/html' }),
    note: 'Judul, tebal/miring, kode, dan daftar dikonversi. Tabel dan gambar belum didukung.',
  };
}

// ODT ke TXT: ekstrak teks dari content.xml
export async function odtToTxt(file, o, ctx) {
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw userError('Gagal membaca ODT. Pastikan file tidak terproteksi password.'); }
  const content = zip.file('content.xml');
  if (!content) throw userError('File ini bukan ODT yang valid.');
  const xml = await content.async('string');
  const unesc = s => s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  const blocks = [...xml.matchAll(/<text:(?:p|h)[^>]*>([\s\S]*?)<\/text:(?:p|h)>/g)]
    .map(m => unesc(m[1].replace(/<[^>]+>/g, '')).trim()).filter(Boolean);
  if (!blocks.length) throw userError('Tidak ada teks yang bisa diambil dari dokumen ini.');
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.txt`,
    blob: new Blob([blocks.join('\n\n')], { type: 'text/plain' }),
    note: `${blocks.length} paragraf diambil. Gambar, tabel, dan tata letak tidak disalin.`,
  };
}

// ---- teks, kode, web, data kecil (semua di browser) ----
const TXT_MIME = 'text/plain;charset=utf-8';
const escXml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unescXml = s => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const textRes = (file, text, ext, note, mime = TXT_MIME) => ({
  name: `${baseName(file.name)}.${ext}`,
  blob: new Blob([text], { type: mime }),
  note,
});

export async function txtToHtml(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File teks ini kosong.');
  ctx.progress(0.6);
  const body = t.split(/\r?\n/).map(l => (l.trim() ? `<p>${escXml(l.trim())}</p>` : '')).filter(Boolean).join('\n');
  ctx.progress(1);
  return textRes(file, `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>${escXml(baseName(file.name))}</title><body>${body}</body></html>`, 'html', 'Setiap baris jadi paragraf HTML.', 'text/html');
}

export async function htmlToTxt(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File HTML ini kosong.');
  ctx.progress(0.5);
  const doc = new DOMParser().parseFromString(t, 'text/html');
  doc.querySelectorAll('script,style').forEach(el => el.remove());
  const html = doc.body.innerHTML
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|pre|blockquote|td|th)>/gi, '\n');
  const text = unescXml(html.replace(/<[^>]+>/g, ''))
    .split(/\n+/).map(s => s.trim()).filter(Boolean).join('\n');
  if (!text) throw userError('Tidak ada teks yang bisa diambil.');
  ctx.progress(1);
  return textRes(file, text, 'txt', 'Teks diambil dari HTML; tag dan skrip dibuang.');
}

export async function htmlToMd(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File HTML ini kosong.');
  ctx.progress(0.5);
  const doc = new DOMParser().parseFromString(t, 'text/html');
  doc.querySelectorAll('script,style,nav,footer,header,svg,img').forEach(el => el.remove());
  const inline = html => html
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<[^>]+>/g, '');
  const out = [];
  for (const el of doc.body.children) {
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) out.push(`${'#'.repeat(+tag[1])} ${inline(el.innerHTML).trim()}`);
    else if (tag === 'p') { const s = inline(el.innerHTML).trim(); if (s) out.push(s); }
    else if (tag === 'ul' || tag === 'ol') el.querySelectorAll('li').forEach(li => out.push(`- ${inline(li.innerHTML).trim()}`));
    else if (tag === 'pre') out.push('```\n' + el.textContent + '\n```');
    else if (tag === 'blockquote') out.push(`> ${inline(el.innerHTML).trim()}`);
    else { const s = inline(el.innerHTML).trim(); if (s) out.push(s); }
  }
  const md = out.join('\n\n');
  if (!md.trim()) throw userError('Tidak ada konten yang bisa dikonversi.');
  ctx.progress(1);
  return textRes(file, md, 'md', 'Judul, paragraf, daftar, dan kode dikonversi. Tabel dan gambar belum didukung.', 'text/markdown');
}

// Tabel dari CSV / JSON / XLSX jadi HTML
function buildHtmlTable(rows) {
  if (!rows.length) throw userError('Tidak ada baris data yang bisa dikonversi.');
  const head = rows[0].map(c => `<th>${escXml(c)}</th>`).join('');
  const body = rows.slice(1, 500).map(r => `<tr>${r.map(c => `<td>${escXml(c)}</td>`).join('')}</tr>`).join('\n');
  return `<table border="1"><thead><tr>${head}</tr></thead>\n<tbody>\n${body}\n</tbody></table>`;
}

export async function csvToHtmlTable(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV.'); }
  ctx.progress(0.6);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
  ctx.progress(1);
  return textRes(file, `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><body>${buildHtmlTable(rows)}</body></html>`, 'html', `Tabel HTML dari ${rows.length - 1} baris data.`, 'text/html');
}

export async function jsonToHtmlTable(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('Gagal membaca JSON.'); }
  if (!Array.isArray(data) || !data.length || typeof data[0] !== 'object' || data[0] === null) {
    throw userError('JSON harus berupa array berisi objek.');
  }
  ctx.progress(0.6);
  const keys = Object.keys(data[0]);
  const rows = [keys, ...data.slice(0, 499).map(d => keys.map(k => d[k] == null ? '' : String(d[k])))];
  ctx.progress(1);
  return textRes(file, `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><body>${buildHtmlTable(rows)}</body></html>`, 'html', `Tabel HTML dari ${rows.length - 1} baris data.`, 'text/html');
}

export async function xlsxToHtmlTable(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  ctx.progress(0.6);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
  ctx.progress(1);
  return textRes(file, `<!DOCTYPE html><html lang="id"><meta charset="utf-8"><body>${buildHtmlTable(rows)}</body></html>`, 'html', 'Lembar kerja pertama jadi tabel HTML.', 'text/html');
}

export async function xlsxToTsv(file, o, ctx) {
  const wb = await readWorkbook(file, 'XLSX');
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw userError('Workbook ini tidak berisi lembar kerja.');
  ctx.progress(1);
  return textRes(file, XLSX.utils.sheet_to_csv(sheet, { FS: '\t' }), 'tsv', 'Lembar pertama diekspor jadi TSV (pemisah tab).');
}

export async function csvToTsv(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV.'); }
  ctx.progress(1);
  return textRes(file, XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: '\t' }), 'tsv', 'CSV jadi TSV (pemisah tab).');
}

export async function tsvToCsv(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string', FS: '\t' }); }
  catch { throw userError('Gagal membaca TSV.'); }
  ctx.progress(1);
  return textRes(file, '\uFEFF' + XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]), 'csv', 'TSV jadi CSV UTF-8.', CSV_MIME);
}

export async function jsonToJsonl(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('Gagal membaca JSON.'); }
  if (!Array.isArray(data)) throw userError('JSON harus berupa array agar bisa jadi JSONL.');
  ctx.progress(1);
  return textRes(file, data.map(d => JSON.stringify(d)).join('\n'), 'jsonl', `${data.length} baris JSONL.`, 'application/x-ndjson');
}

export async function jsonlToJson(file, o, ctx) {
  const lines = (await file.text()).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const rows = []; let skipped = 0;
  for (const l of lines) { try { rows.push(JSON.parse(l)); } catch { skipped++; } }
  if (!rows.length) throw userError('Tidak ada baris JSON yang valid.');
  ctx.progress(1);
  return textRes(file, JSON.stringify(rows, null, 2), 'json', `${rows.length} baris jadi array JSON${skipped ? `, ${skipped} baris gagal dibaca dan dilewati` : ''}.`, 'application/json');
}

export async function jsonToXml(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('Gagal membaca JSON.'); }
  ctx.progress(0.6);
  const build = (key, v, depth) => {
    const pad = '  '.repeat(depth);
    if (v === null || typeof v !== 'object') return `${pad}<${key}>${escXml(v)}</${key}>`;
    if (Array.isArray(v)) return v.map(x => build(key, x, depth)).join('\n');
    const inner = Object.entries(v).map(([k, x]) => build(k.replace(/[^\w.-]/g, '_'), x, depth + 1)).join('\n');
    return `${pad}<${key}>\n${inner}\n${pad}</${key}>`;
  };
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${build('root', data, 0)}`;
  ctx.progress(1);
  return textRes(file, xml, 'xml', 'Objek jadi elemen bersarang; array jadi elemen berulang.', 'application/xml');
}

export async function xmlToJson(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File XML ini kosong.');
  ctx.progress(0.5);
  let doc;
  try { doc = new DOMParser().parseFromString(t, 'application/xml'); }
  catch { throw userError('Gagal membaca XML.'); }
  if (doc.querySelector('parsererror')) throw userError('XML ini tidak valid atau tidak lengkap.');
  const node = el => {
    const kids = Array.from(el.children);
    if (!kids.length) return el.textContent.trim();
    const obj = {};
    for (const c of kids) {
      const key = c.tagName;
      const val = node(c);
      if (key in obj) {
        if (!Array.isArray(obj[key])) obj[key] = [obj[key]];
        obj[key].push(val);
      } else obj[key] = val;
    }
    return obj;
  };
  const root = doc.documentElement;
  const data = { [root.tagName]: node(root) };
  ctx.progress(1);
  return textRes(file, JSON.stringify(data, null, 2), 'json', 'Elemen bersarang jadi objek; elemen berulang jadi array. Atribut tidak disalin.', 'application/json');
}

export async function formatJson(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('JSON ini tidak valid.'); }
  ctx.progress(1);
  return textRes(file, JSON.stringify(data, null, 2), 'json', 'JSON dirapikan dengan indentasi 2 spasi, isinya sama.', 'application/json');
}

export async function minifyJson(file, o, ctx) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw userError('JSON ini tidak valid.'); }
  ctx.progress(1);
  return textRes(file, JSON.stringify(data), 'json', 'Spasi dan baris baru dibuang; isinya sama.', 'application/json');
}

// ---- subtitle ----
export async function srtToVtt(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File subtitle ini kosong.');
  ctx.progress(1);
  return textRes(file, 'WEBVTT\n\n' + t.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2'), 'vtt', 'Format waktu dikonversi jadi WebVTT (titik). Cocok untuk pemutar web.', 'text/vtt');
}

export async function vttToSrt(file, o, ctx) {
  const t = await file.text();
  if (!t.trim()) throw userError('File subtitle ini kosong.');
  ctx.progress(0.5);
  const body = t.replace(/^WEBVTT.*\n?/i, '').replace(/^NOTE[\s\S]*?\n\n/gm, '');
  const blocks = body.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  const cues = blocks
    .map(b => b.split('\n').filter(l => !/^[\d:.]{8,} -->|^align|^position|^line|^size/.test(l.trim()) === false ? true : !/^\s*(align|position|line|size|vertical)/.test(l)).join('\n'))
    .map(b => b.replace(/(\d{2}:\d{2})\.(\d{3}) --> (\d{2}:\d{2})\.(\d{3})[^\n]*/g, '$1,$2 --> $3,$4'))
    .filter(b => /-->/.test(b));
  const srt = cues.map((c, i) => `${i + 1}\n${c}`).join('\n\n') + '\n';
  if (!cues.length) throw userError('Tidak ada cue subtitle yang bisa dikonversi.');
  ctx.progress(1);
  return textRes(file, srt, 'srt', `${cues.length} cue dikonversi jadi SRT.`, 'text/plain');
}

// ---- e-book & presentasi: ekstrak teks ----
export async function epubToTxt(file, o, ctx) {
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw userError('Gagal membaca EPUB. Pastikan file tidak terproteksi DRM.'); }
  const files = Object.keys(zip.files)
    .filter(n => /\.(xhtml|html)$/i.test(n) && !zip.files[n].dir)
    .sort();
  if (!files.length) throw userError('Tidak ada konten teks di EPUB ini.');
  const parts = [];
  for (let i = 0; i < Math.min(files.length, 100); i++) {
    const html = await zip.files[files[i]].async('string');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style').forEach(el => el.remove());
    const text = doc.body.textContent.split(/\n+/).map(s => s.trim()).filter(Boolean).join('\n');
    if (text) parts.push(text);
    ctx.progress(0.2 + (0.7 * (i + 1)) / files.length);
  }
  ctx.progress(1);
  return textRes(file, parts.join('\n\n'), 'txt', `Teks dari ${parts.length} bagian EPUB diambil; gambar dan gaya tidak disalin.`);
}

export async function pptxToTxt(file, o, ctx) {
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw userError('Gagal membaca PPTX. Pastikan file tidak terproteksi password.'); }
  const slides = Object.keys(zip.files)
    .filter(n => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    .sort((a, b) => (parseInt(a.replace(/\D+/g, ''), 10) || 0) - (parseInt(b.replace(/\D+/g, ''), 10) || 0));
  if (!slides.length) throw userError('Tidak ada slide yang bisa dibaca.');
  const parts = [];
  for (let i = 0; i < slides.length; i++) {
    const xml = await zip.files[slides[i]].async('string');
    const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(m => unescXml(m[1]).trim()).filter(Boolean);
    if (texts.length) parts.push(`Slide ${i + 1}:\n${texts.join('\n')}`);
    ctx.progress(0.2 + (0.7 * (i + 1)) / slides.length);
  }
  ctx.progress(1);
  return textRes(file, parts.join('\n\n'), 'txt', `Teks dari ${slides.length} slide diambil; gambar dan animasi tidak disalin.`);
}

// ---- arsip ----
export async function unzipFiles(file, o, ctx) {
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw userError('Gagal membaca ZIP. Pastikan arsip tidak terpassword dan tidak rusak.'); }
  const entries = Object.values(zip.files).filter(f => !f.dir).slice(0, 50);
  if (!entries.length) throw userError('ZIP ini kosong.');
  const out = [];
  for (let i = 0; i < entries.length; i++) {
    const blob = await entries[i].async('blob');
    out.push({ name: entries[i].name.split('/').pop() || `file-${i + 1}`, blob });
    ctx.progress((i + 1) / entries.length);
  }
  return out;
}

export async function toZip(queue, o, ctx) {
  const zip = new JSZip();
  const used = new Set();
  queue.forEach((it, i) => {
    let n = it.name || `file-${i + 1}`;
    let k = 1;
    while (used.has(n)) { n = n.replace(/(\.[^.]*)?$/, ext => `-${++k}${ext || ''}`); }
    used.add(n);
    zip.file(n, it.file);
    ctx.progress((i + 1) / queue.length);
  });
  const blob = await zip.generateAsync({ type: 'blob' });
  ctx.progress(1);
  return { name: 'hasil-konvertin.zip', blob, note: `${queue.length} file dikemas jadi ZIP.` };
}

// ---- metadata & keamanan ----
export async function imageInfo(file, o, ctx) {
  const bmp = await decodeImage(await sniff(file), file);
  const lines = [
    `Nama file   : ${file.name}`,
    `Jenis       : ${KIND_LABEL[await sniff(file)] || file.type || 'tidak dikenal'}`,
    `Dimensi     : ${bmp.width} x ${bmp.height} piksel`,
    `Rasio       : ${(bmp.width / bmp.height).toFixed(3)}`,
    `Ukuran file : ${fmtSize(file.size)}`,
  ];
  bmp.close && bmp.close();
  ctx.progress(1);
  return textRes(file, lines.join('\n'), 'txt', 'Info gambar diambil dari file asli.');
}

export async function pdfInfo(file, o, ctx) {
  const doc = await loadPdf(file);
  const meta = {
    'Jumlah halaman': doc.getPageCount(),
    'Judul': doc.getTitle() || '-',
    'Penulis': doc.getAuthor() || '-',
    'Subjek': doc.getSubject() || '-',
    'Pembuat': doc.getCreator() || '-',
    'Ukuran file': fmtSize(file.size),
  };
  ctx.progress(1);
  const text = Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join('\n');
  return textRes(file, text, 'txt', 'Info PDF diambil dari file asli.');
}

export async function stripMetadata(file, o, ctx) {
  const kind = await sniff(file);
  const bmp = await decodeImage(kind, file);
  ctx.progress(0.5);
  const format = o.format === 'png' ? 'image/png' : o.format === 'webp' ? 'image/webp' : 'image/jpeg';
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  canvas.getContext('2d').drawImage(bmp, 0, 0);
  bmp.close && bmp.close();
  const blob = await new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(userError('Gagal menyimpan gambar.'))), format, o.format === 'png' ? undefined : (o.quality || 80) / 100));
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}-bersih.${format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'}`,
    blob,
    note: `Gambar disimpan ulang tanpa EXIF (${fmtSize(file.size)} → ${fmtSize(blob.size)}). Lokasi GPS dan info kamera terhapus.`,
  };
}

export async function fileHash(file, o, ctx) {
  const algo = o.algo === 'SHA-1' ? 'SHA-1' : 'SHA-256';
  ctx.progress(0.4);
  const buf = await file.arrayBuffer();
  ctx.progress(0.7);
  const hash = await crypto.subtle.digest(algo, buf);
  const hex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  ctx.progress(1);
  return textRes(file, `Algoritma : ${algo}\nHash      : ${hex}\nNama file : ${file.name}\nUkuran    : ${fmtSize(file.size)}`, 'txt', `Hash ${algo} dihitung di browser.`);
}

// ---- subtitle SSA/ASS/SBV ----
const ASS_DEFAULT_FIELDS = ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
const assTimeToSrt = t => {
  const m = /(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})/.exec(String(t).trim());
  return m ? `${m[1].padStart(2, '0')}:${m[2]}:${m[3]},${m[4].padEnd(3, '0').slice(0, 3)}` : '';
};

function parseAssCues(text) {
  const section = /\[Events\]([\s\S]*?)(\n\[|$)/.exec(text);
  const body = section ? section[1] : text;
  let fields = ASS_DEFAULT_FIELDS;
  const cues = [];
  for (const line of body.split(/\r?\n/)) {
    if (/^Format\s*:/i.test(line)) {
      fields = line.replace(/^Format\s*:\s*/i, '').split(',').map(f => f.trim().toLowerCase());
      continue;
    }
    if (!/^Dialogue\s*:/i.test(line)) continue;
    const parts = line.replace(/^Dialogue\s*:\s*/i, '').split(',');
    const rest = fields.length - 1;
    if (parts.length > rest) parts.splice(rest, parts.length - rest, parts.slice(rest).join(','));
    const get = name => parts[fields.indexOf(name)] || '';
    const txt = get('text').replace(/\{[^}]*\}/g, '').replace(/\\N|\\n/g, '\n').replace(/\\h/g, ' ').trim();
    if (!txt) continue;
    cues.push({ start: assTimeToSrt(get('start')), end: assTimeToSrt(get('end')), text: txt });
  }
  return cues.filter(c => c.start && c.end);
}

function parseSbvCues(text) {
  const cues = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split(/\r?\n/).filter(Boolean);
    if (!lines.length) continue;
    const m = /^(\d:\d{2}:\d{2}\.\d{3}),(\d:\d{2}:\d{2}\.\d{3})$/.exec(lines[0].trim());
    if (!m) continue;
    const txt = lines.slice(1).join('\n').trim();
    if (!txt) continue;
    const t = s => s.replace(/^(\d):/, '0$1:');
    cues.push({ start: t(m[1]).replace('.', ','), end: t(m[2]).replace('.', ','), text: txt });
  }
  return cues;
}

const cuesToSrt = (name, cues) => ({
  name, blob: new Blob([cues.map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.text}`).join('\n\n') + '\n'], { type: 'text/plain' }),
  note: `${cues.length} cue dikonversi jadi SRT.`,
});
const cuesToVtt = (name, cues) => ({
  name, blob: new Blob(['WEBVTT\n\n' + cues.map(c => `${c.start.replace(',', '.')} --> ${c.end.replace(',', '.')}\n${c.text}`).join('\n\n') + '\n'], { type: 'text/vtt' }),
  note: `${cues.length} cue dikonversi jadi WebVTT.`,
});

export async function assToSrt(file, o, ctx) {
  const cues = parseAssCues(await file.text());
  if (!cues.length) throw userError('Tidak ada cue subtitle yang bisa dikonversi.');
  ctx.progress(1);
  return cuesToSrt(`${baseName(file.name)}.srt`, cues);
}

export async function assToVtt(file, o, ctx) {
  const cues = parseAssCues(await file.text());
  if (!cues.length) throw userError('Tidak ada cue subtitle yang bisa dikonversi.');
  ctx.progress(1);
  return cuesToVtt(`${baseName(file.name)}.vtt`, cues);
}

export async function sbvToSrt(file, o, ctx) {
  const cues = parseSbvCues(await file.text());
  if (!cues.length) throw userError('Tidak ada cue subtitle yang bisa dikonversi.');
  ctx.progress(1);
  return cuesToSrt(`${baseName(file.name)}.srt`, cues);
}

export async function sbvToVtt(file, o, ctx) {
  const cues = parseSbvCues(await file.text());
  if (!cues.length) throw userError('Tidak ada cue subtitle yang bisa dikonversi.');
  ctx.progress(1);
  return cuesToVtt(`${baseName(file.name)}.vtt`, cues);
}

// ---- data: TSV/JSONL ----
export async function tsvToJson(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string', FS: '\t' }); }
  catch { throw userError('Gagal membaca TSV.'); }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!rows.length) throw userError('Tidak ada baris data yang bisa dikonversi.');
  ctx.progress(1);
  return { name: `${baseName(file.name)}.json`, blob: new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }), note: `${rows.length} baris jadi JSON; baris pertama dipakai sebagai kunci.` };
}

export async function csvToJsonl(file, o, ctx) {
  let wb;
  try { wb = XLSX.read(await file.text(), { type: 'string' }); }
  catch { throw userError('Gagal membaca CSV.'); }
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!rows.length) throw userError('Tidak ada baris data yang bisa dikonversi.');
  ctx.progress(1);
  return { name: `${baseName(file.name)}.jsonl`, blob: new Blob([rows.map(r => JSON.stringify(r)).join('\n')], { type: 'application/x-ndjson' }), note: `${rows.length} baris jadi JSONL.` };
}

export async function jsonlToCsv(file, o, ctx) {
  const rows = []; let skipped = 0;
  for (const l of (await file.text()).split(/\r?\n/)) {
    const s = l.trim();
    if (!s) continue;
    try { rows.push(JSON.parse(s)); } catch { skipped++; }
  }
  if (!rows.length || typeof rows[0] !== 'object' || rows[0] === null) throw userError('Tidak ada baris JSON yang valid.');
  ctx.progress(1);
  const ws = XLSX.utils.json_to_sheet(rows);
  return { name: `${baseName(file.name)}.csv`, blob: new Blob(['\uFEFF' + XLSX.utils.sheet_to_csv(ws)], { type: CSV_MIME }), note: `${rows.length} baris jadi CSV${skipped ? `, ${skipped} baris gagal dibaca dan dilewati` : ''}.` };
}

// ---- model 3D: STL <-> OBJ ----
async function readStl(file, ctx) {
  const buf = await file.arrayBuffer();
  const probe = new Uint8Array(buf, 0, Math.min(512, buf.byteLength));
  const headText = String.fromCharCode(...probe);
  const tris = [];
  if (headText.startsWith('solid') && headText.includes('facet')) {
    const text = new TextDecoder().decode(buf);
    const re = /vertex\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)\s+(-?[\d.eE+]+)/g;
    let v = [], m;
    while ((m = re.exec(text)) !== null) {
      v.push([parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])]);
      if (v.length === 3) { tris.push(v); v = []; }
    }
  } else {
    const dv = new DataView(buf);
    const count = dv.getUint32(80, true);
    if (buf.byteLength < 84 + count * 50) throw userError('File STL tidak lengkap atau rusak.');
    for (let i = 0; i < count; i++) {
      const off = 84 + i * 50 + 12; // lewati normal di awal tiap segitiga
      tris.push([
        [dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)],
        [dv.getFloat32(off + 12, true), dv.getFloat32(off + 16, true), dv.getFloat32(off + 20, true)],
        [dv.getFloat32(off + 24, true), dv.getFloat32(off + 28, true), dv.getFloat32(off + 32, true)],
      ]);
      if (i % 20000 === 0) ctx.progress(0.1 + 0.5 * i / count);
    }
  }
  if (!tris.length) throw userError('Tidak ada geometri yang bisa dibaca dari file STL.');
  return tris;
}

export async function stlToObj(file, o, ctx) {
  ctx.progress(0.1);
  const tris = await readStl(file, ctx);
  const verts = [], index = new Map(), faces = [];
  const key = v => v.join(',');
  for (const tri of tris) {
    faces.push(tri.map(v => {
      const k = key(v);
      if (!index.has(k)) { index.set(k, verts.length + 1); verts.push(v); }
      return index.get(k);
    }));
    if (faces.length % 20000 === 0) ctx.progress(0.6 + 0.3 * faces.length / tris.length);
  }
  ctx.progress(0.95);
  const obj = ['# Dibuat dengan Konvertin', ...verts.map(v => `v ${v[0]} ${v[1]} ${v[2]}`), ...faces.map(f => `f ${f[0]} ${f[1]} ${f[2]}`)].join('\n');
  return { name: `${baseName(file.name)}.obj`, blob: new Blob([obj], { type: 'text/plain' }), note: `${verts.length} verteks, ${faces.length} face. Normal dihitung ulang oleh aplikasi 3D.` };
}

export async function objToStl(file, o, ctx) {
  ctx.progress(0.1);
  const text = await file.text();
  const verts = [], tris = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('v ')) {
      const p = line.slice(2).trim().split(/\s+/);
      if (p.length >= 3) verts.push([+p[0], +p[1], +p[2]]);
    } else if (line.startsWith('f ')) {
      const idx = line.slice(2).trim().split(/\s+/).map(tok => {
        const i = parseInt(tok.split('/')[0], 10);
        if (Number.isNaN(i)) return null;
        return i < 0 ? verts.length + i : i - 1;
      }).filter(i => i !== null && i >= 0 && i < verts.length);
      for (let i = 1; i < idx.length - 1; i++) tris.push([verts[idx[0]], verts[idx[i]], verts[idx[i + 1]]]);
    }
  }
  if (!tris.length) throw userError('Tidak ada face yang bisa dibaca dari file OBJ.');
  ctx.progress(0.8);
  const buf = new ArrayBuffer(84 + tris.length * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, tris.length, true);
  tris.forEach((t, i) => {
    const off = 84 + i * 50;
    const [a, b, c] = t;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map(x => x / len);
    dv.setFloat32(off, n[0], true); dv.setFloat32(off + 4, n[1], true); dv.setFloat32(off + 8, n[2], true);
    [a, b, c].forEach((v, j) => {
      dv.setFloat32(off + 12 + j * 12, v[0], true);
      dv.setFloat32(off + 16 + j * 12, v[1], true);
      dv.setFloat32(off + 20 + j * 12, v[2], true);
    });
    if (i % 20000 === 0) ctx.progress(0.8 + 0.15 * i / tris.length);
  });
  ctx.progress(1);
  return { name: `${baseName(file.name)}.stl`, blob: new Blob([buf], { type: 'model/stl' }), note: `${tris.length} segitiga ditulis sebagai STL biner.` };
}

// ---- hapus latar (model AI di browser) ----
let bgRemovalPromise = null;
async function loadBgRemover() {
  if (!bgRemovalPromise) {
    bgRemovalPromise = import('@imgly/background-removal');
    bgRemovalPromise.catch(() => { bgRemovalPromise = null; });
  }
  return bgRemovalPromise;
}

export async function removeBg(file, kind, o, ctx) {
  let mod;
  try { mod = await loadBgRemover(); }
  catch { throw userError('Gagal memuat mesin AI hapus latar. Periksa koneksi internet lalu coba lagi.'); }
  ctx.note('Model AI dimuat sekali per sesi; foto besar butuh beberapa saat.');
  const maxPx = Math.max(64, Math.min(o.maxPx || 613, 3008));
  const bitmap = await decodeImage(kind, file);
  let input = file;
  if (Math.max(bitmap.width, bitmap.height) > maxPx) {
    const scale = maxPx / Math.max(bitmap.width, bitmap.height);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bitmap.width * scale));
    c.height = Math.max(1, Math.round(bitmap.height * scale));
    const cx = c.getContext('2d');
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(bitmap, 0, 0, c.width, c.height);
    input = await canvasToBlob(c, 'image/png');
    ctx.note(`Paket ini membatasi resolusi ke ${c.width}×${c.height} piksel.`);
  }
  bitmap.close && bitmap.close();
  ctx.progress(0.4);
  const config = { output: { format: 'image/png' } };
  if (maxPx <= 613) config.model = 'isnet_quint8';
  else config.model = 'isnet_fp16';
  let cut;
  try { cut = await mod.removeBackground(input, config); }
  catch { throw userError('Hapus latar gagal. Coba foto dengan objek utama yang lebih jelas.'); }
  ctx.progress(0.85);
  let bg = o.bg || 'transparan';
  const color = String(o.warna || '').trim();
  if (color) {
    if (!/^#[0-9a-fA-F]{3,8}$/.test(color)) throw userError('Kode warna tidak valid. Gunakan format seperti #ffd166.');
    bg = color;
  }
  if (bg && bg !== 'transparan') {
    const cutBmp = await createImageBitmap(cut);
    const c = document.createElement('canvas');
    c.width = cutBmp.width;
    c.height = cutBmp.height;
    const cx = c.getContext('2d');
    cx.fillStyle = bg;
    cx.fillRect(0, 0, c.width, c.height);
    cx.drawImage(cutBmp, 0, 0);
    cutBmp.close && cutBmp.close();
    cut = await canvasToBlob(c, 'image/png');
  }
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}-tanpa-latar.png`,
    blob: cut,
    note: color ? `Latar diganti dengan warna ${color}.` : 'Latar dihapus; hasil PNG transparan siap diunduh.',
  };
}

// ---- dispatch ----
export async function runTool(tool, it, o, ctx, queue) {
  const fixed = tool.opts?.find(field => field.type === 'fixed' && field.key === 'hasil')?.value;
  const target = String(fixed || '').toLowerCase();
  if (!o.format && ['image-convert', 'audio-convert', 'video-audio', 'video-convert'].includes(tool.op) && ['jpg', 'png', 'webp', 'mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'opus', 'mp4', 'webm', 'avi', 'mkv'].includes(target)) o = { ...o, format: target };
  const list = queue || (it ? [it] : []);
  if (tool.op?.startsWith('browser-')) return runBrowserTool(tool, it?.file, ctx, list, o);
  switch (tool.op) {
    case 'image-convert': return imageConvert(it.file, it.kind, o, ctx);
    case 'image-resize': return imageResize(it.file, it.kind, o, ctx);
    case 'image-upscale': return imageUpscale(it.file, it.kind, o, ctx);
    case 'image-compress': return imageCompress(it.file, it.kind, o, ctx);
    case 'pdf-merge': return pdfMerge(list, ctx);
    case 'pdf-split': return pdfSplit(it.file, o, ctx);
    case 'image-to-pdf': return imageToPdf(list, o, ctx);
    case 'audio-convert': return audioConvert(it.file, it.kind, o, ctx);
    case 'pdf-compress': return pdfCompress(it.file, o, ctx);
    case 'zip-compress': return zipRecompress(it.file, o, ctx);
    case 'docx-text': return docxExtract(it.file, { ...o, markdown: false }, ctx);
    case 'docx-md': return docxExtract(it.file, { ...o, markdown: true }, ctx);
    case 'docx-odt': return docxToOdt(it.file, o, ctx);
    case 'pptx-odp': return pptxToOdp(it.file, o, ctx);
    case 'pptx-text': return pptxExtract(it.file, o, ctx);
    case 'pdf-ke-word': return pdfTextToDocx(it.file, o, ctx);
    case 'word-ke-pdf': return docxToPdf(it.file, o, ctx);
    case 'docx-to-pdf': return docxToPdf(it.file, o, ctx);
    case 'pptx-ke-pdf': return pptxToPdf(it.file, o, ctx);
    case 'pptx-to-pdf': return pptxToPdf(it.file, o, ctx);
    case 'xlsx-to-pdf': return xlsxToPdf(it.file, o, ctx);
    case 'csv-to-pdf': return csvToPdf(it.file, o, ctx);
    case 'xlsx-to-csv': return xlsxToCsv(it.file, o, ctx);
    case 'ods-to-csv': return odsToCsv(it.file, o, ctx);
    case 'ods-to-xlsx': return odsToXlsx(it.file, o, ctx);
    case 'xlsx-to-ods': return xlsxToOds(it.file, o, ctx);
    case 'csv-to-xlsx': return csvToXlsx(it.file, o, ctx);
    case 'csv-to-json': return csvToJson(it.file, o, ctx);
    case 'xlsx-to-json': return xlsxToJson(it.file, o, ctx);
    case 'json-to-csv': return jsonToCsv(it.file, o, ctx);
    case 'json-to-xlsx': return jsonToXlsx(it.file, o, ctx);
    case 'txt-to-docx': return txtToDocx(it.file, o, ctx);
    case 'txt-to-pdf': return txtToPdf(it.file, o, ctx);
    case 'txt-to-md': return txtToMd(it.file, o, ctx);
    case 'md-to-html': return mdToHtml(it.file, o, ctx);
    case 'odt-to-txt': return odtToTxt(it.file, o, ctx);
    case 'odp-to-txt': return odtToTxt(it.file, o, ctx);
    case 'video-audio': return audioConvert(it.file, it.kind, o, ctx);
    case 'video-convert': return videoConvert(it.file, it.kind, o, ctx);
    case 'txt-to-html': return txtToHtml(it.file, o, ctx);
    case 'html-to-txt': return htmlToTxt(it.file, o, ctx);
    case 'html-to-md': return htmlToMd(it.file, o, ctx);
    case 'table-to-html': return it.kind === 'json' ? jsonToHtmlTable(it.file, o, ctx) : it.kind === 'xlsx' ? xlsxToHtmlTable(it.file, o, ctx) : csvToHtmlTable(it.file, o, ctx);
    case 'xlsx-to-tsv': return xlsxToTsv(it.file, o, ctx);
    case 'csv-to-tsv': return csvToTsv(it.file, o, ctx);
    case 'tsv-to-csv': return tsvToCsv(it.file, o, ctx);
    case 'json-to-jsonl': return jsonToJsonl(it.file, o, ctx);
    case 'jsonl-to-json': return jsonlToJson(it.file, o, ctx);
    case 'json-to-xml': return jsonToXml(it.file, o, ctx);
    case 'xml-to-json': return xmlToJson(it.file, o, ctx);
    case 'format-json': return formatJson(it.file, o, ctx);
    case 'minify-json': return minifyJson(it.file, o, ctx);
    case 'srt-to-vtt': return srtToVtt(it.file, o, ctx);
    case 'vtt-to-srt': return vttToSrt(it.file, o, ctx);
    case 'ass-to-srt': return assToSrt(it.file, o, ctx);
    case 'ass-to-vtt': return assToVtt(it.file, o, ctx);
    case 'sbv-to-srt': return sbvToSrt(it.file, o, ctx);
    case 'sbv-to-vtt': return sbvToVtt(it.file, o, ctx);
    case 'tsv-to-json': return tsvToJson(it.file, o, ctx);
    case 'csv-to-jsonl': return csvToJsonl(it.file, o, ctx);
    case 'jsonl-to-csv': return jsonlToCsv(it.file, o, ctx);
    case 'stl-to-obj': return stlToObj(it.file, o, ctx);
    case 'obj-to-stl': return objToStl(it.file, o, ctx);
    case 'remove-bg': return removeBg(it.file, it.kind, o, ctx);
    case 'epub-to-txt': return epubToTxt(it.file, o, ctx);
    case 'pptx-to-txt': return pptxToTxt(it.file, o, ctx);
    case 'unzip': return unzipFiles(it.file, o, ctx);
    case 'to-zip': return toZip(queue, o, ctx);
    case 'image-info': return imageInfo(it.file, o, ctx);
    case 'pdf-info': return pdfInfo(it.file, o, ctx);
    case 'strip-metadata': return stripMetadata(it.file, o, ctx);
    case 'file-hash': return fileHash(it.file, o, ctx);
    case 'pdf-ke-txt': return pdfText(it.file, o, ctx);
    case 'pdf-text': return pdfText(it.file, o, ctx);
    default: throw userError('Tool tidak dikenal.');
  }
}

// ---- ZIP ----
export async function zipResults(results) {
  const zip = new JSZip();
  const used = {};
  results.forEach(r => {
    let n = r.name;
    if (used[n]) {
      const e = extOf(n);
      n = `${baseName(n)}-${++used[r.name]}${e ? '.' + e : ''}`;
    } else used[n] = 1;
    zip.file(n, r.blob);
  });
  return zip.generateAsync({ type: 'blob' });
}

async function readZip(file, label) {
  try { return await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw userError(`Gagal membaca ${label}. Pastikan file tidak terproteksi password.`); }
}

export async function docxToOdt(file, o, ctx) {
  ctx.progress(0.2);
  const zip = await readZip(file, 'DOCX');
  const entry = zip.file('word/document.xml');
  if (!entry) throw userError('File ini bukan DOCX yang valid.');
  const xml = await entry.async('string');
  ctx.progress(0.5);
  const paragraphs = [];
  for (const p of xml.split(/<\/w:p>/)) {
    const raw = (p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join('');
    const text = decodeXmlEnt(raw);
    if (!text.trim()) continue;
    const style = /w:pStyle w:val="([^"]+)"/.exec(p);
    const st = style ? style[1] : '';
    const head = /^Heading(\d)$/i.exec(st);
    const isTitle = /^(Title|Judul)$/i.test(st);
    paragraphs.push({ text, level: head ? Math.min(parseInt(head[1], 10), 6) : isTitle ? 1 : 0 });
  }
  if (!paragraphs.length) throw userError('Tidak ada teks yang bisa diambil dari dokumen ini.');
  ctx.progress(0.8);
  const blob = await buildOdt(paragraphs);
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.odt`,
    blob,
    note: 'Teks dan judul disalin. Gambar, tabel bergaya, dan tata letak tidak disalin.',
  };
}

export async function pptxToOdp(file, o, ctx) {
  ctx.progress(0.2);
  const zip = await readZip(file, 'PPTX');
  const names = Object.keys(zip.files)
    .filter(n => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    .sort((a, b) => (parseInt(a.replace(/\D+/g, ''), 10) || 0) - (parseInt(b.replace(/\D+/g, ''), 10) || 0));
  if (!names.length) throw userError('Tidak ada slide yang bisa dibaca.');
  const slides = [];
  for (let i = 0; i < names.length; i++) {
    const xml = await zip.files[names[i]].async('string');
    const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(m => unescXml(m[1]).trim()).filter(Boolean);
    slides.push({ title: texts[0] || '', lines: texts.slice(1) });
    ctx.progress(0.2 + (0.6 * (i + 1)) / names.length);
  }
  const blob = await buildOdp(slides);
  ctx.progress(1);
  return {
    name: `${baseName(file.name)}.odp`,
    blob,
    note: `${slides.length} slide disalin. Gambar, animasi, dan catatan presenter tidak disalin.`,
  };
}
