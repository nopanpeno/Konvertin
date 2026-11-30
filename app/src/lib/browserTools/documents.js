import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { fail, result, xmlEscape, xmlDocument, named } from '@/lib/browserTools/common';
async function extract(file, source, core, ctx) {
  if (source === 'pdf') return (await core.pdfText(file, {}, ctx)).blob.text();
  if (source === 'docx') return (await core.docxExtract(file, {}, ctx)).blob.text();
  if (source === 'pptx') return (await core.pptxToTxt(file, {}, ctx)).blob.text();
  if (['odt', 'odp'].includes(source)) return (await core.odtToTxt(file, {}, ctx)).blob.text();
  if (source === 'epub') {
    const zip = await JSZip.loadAsync(await file.arrayBuffer()), container = zip.file('META-INF/container.xml');
    if (!container) throw fail('EPUB tidak mempunyai container yang valid.');
    const path = named(xmlDocument(await container.async('string')), 'rootfile')[0]?.getAttribute('full-path'), opf = zip.file(path || '');
    if (!opf) throw fail('Paket EPUB tidak ditemukan; file DRM tidak didukung.');
    const doc = xmlDocument(await opf.async('string')), prefix = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
    const manifest = Object.fromEntries(named(doc, 'item').map(node => [node.getAttribute('id'), node.getAttribute('href')]));
    const chapters = named(doc, 'itemref').map(node => manifest[node.getAttribute('idref')]);
    if (chapters.length > 500) throw fail('EPUB maksimal 500 bagian.');
    const texts = [];
    for (const chapter of chapters) { const entry = zip.file(prefix + decodeURIComponent((chapter || '').split('#')[0])); if (!entry) throw fail('Bagian isi EPUB tidak ditemukan.'); texts.push(plainHtml(await entry.async('string'))); }
    return texts.join('\n\n');
  }
  const text = await file.text();
  if (source === 'fb2') return named(xmlDocument(text), 'body').map(node => named(node, 'p').map(p => p.textContent).join('\n')).join('\n\n');
  if (source === 'html') return plainHtml(text);
  return text;
}
function plainHtml(text) { const doc = new DOMParser().parseFromString(text, 'text/html'); doc.querySelectorAll('script,style,noscript,iframe').forEach(node => node.remove()); doc.querySelectorAll('br').forEach(node => node.replaceWith('\n')); doc.querySelectorAll('p,h1,h2,h3,h4,li,tr,div').forEach(node => node.append('\n')); return doc.body.textContent.replace(/\n[ \t]*\n[ \t]*\n/g, '\n\n').trim(); }
async function odt(text) {
  const zip = new JSZip(), mime = 'application/vnd.oasis.opendocument.text';
  zip.file('mimetype', mime, { compression: 'STORE' }); zip.file('content.xml', `<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:text>${text.split('\n').map(line => `<text:p>${xmlEscape(line)}</text:p>`).join('')}</office:text></office:body></office:document-content>`);
  zip.file('META-INF/manifest.xml', `<?xml version="1.0"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="${mime}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/></manifest:manifest>`);
  return zip.generateAsync({ type: 'blob', mimeType: mime });
}
async function epub(text, name) {
  const zip = new JSZip(), id = crypto.randomUUID(), title = xmlEscape(name);
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('package.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${id}</dc:identifier><dc:title>${title}</dc:title><dc:language>id</dc:language><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta></metadata><manifest><item id="body" href="content.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="body"/></spine></package>`);
  zip.file('content.xhtml', `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title></head><body>${text.split('\n').map(line => `<p>${xmlEscape(line)}</p>`).join('')}</body></html>`);
  zip.file('nav.xhtml', `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Daftar isi</title></head><body><nav epub:type="toc"><ol><li><a href="content.xhtml">${title}</a></li></ol></nav></body></html>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
}
export default async function documents(file, tool, ctx) {
  const core = await import('@/lib/conversions'); let text = await extract(file, tool.source, core, ctx); ctx.progress(0.45);
  if (tool.source === 'md') { const html = await core.mdToHtml(new File([text], 'teks.md'), {}, ctx); text = plainHtml(await html.blob.text()); }
  if (!text.trim()) throw fail('Tidak ditemukan teks. Dokumen scan memerlukan OCR, yang belum didukung.');
  const target = tool.target, textFile = new File([text], file.name.replace(/\.[^.]+$/, '.txt'), { type: 'text/plain' }); let output;
  if (target === 'pdf') output = await core.txtToPdf(textFile, {}, ctx);
  else if (target === 'docx') output = await core.txtToDocx(textFile, {}, ctx);
  else if (target === 'odt') output = result(file, await odt(text), target, 'application/vnd.oasis.opendocument.text');
  else if (target === 'epub') output = result(file, await epub(text, file.name), target, 'application/epub+zip');
  else if (target === 'xlsx') { const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Paragraf'], ...text.split('\n').filter(Boolean).map(line => [line])]), 'Teks'); output = result(file, XLSX.write(book, { type: 'array', bookType: 'xlsx' }), target, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
  else if (target === 'html') output = result(file, `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${xmlEscape(file.name)}</title></head><body>${text.split('\n').map(line => `<p>${xmlEscape(line)}</p>`).join('')}</body></html>`, target, 'text/html;charset=utf-8');
  else if (target === 'rtf') { const escaped = text.split('').map(char => /[\\{}]/.test(char) ? `\\${char}` : char === '\n' ? '\\par\n' : char.charCodeAt(0) > 127 ? `\\u${char.charCodeAt(0) > 32767 ? char.charCodeAt(0) - 65536 : char.charCodeAt(0)}?` : char).join(''); output = result(file, `{\\rtf1\\ansi\\deff0\\uc1 ${escaped}}`, target, 'application/rtf'); }
  else output = result(file, target === 'md' ? text.replace(/([\\`*_{}[\]<>#+!|])/g, '\\$1') : text, target);
  ctx.progress(1); return { ...output, note: 'Konversi berbasis teks. Gambar, tabel kompleks, gaya, animasi, dan tata letak sumber tidak disalin.' };
}