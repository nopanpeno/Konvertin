// Penulis file ODF (ODT dan ODP) sederhana. Dipakai untuk konversi di browser.
// Hanya teks dan judul. Tidak ada gaya lanjutan.
import JSZip from 'jszip';

const NS_OFFICE = 'urn:oasis:names:tc:opendocument:xmlns:office:1.0';
const NS_TEXT = 'urn:oasis:names:tc:opendocument:xmlns:text:1.0';
const NS_STYLE = 'urn:oasis:names:tc:opendocument:xmlns:style:1.0';
const NS_FO = 'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0';
const NS_DRAW = 'urn:oasis:names:tc:opendocument:xmlns:drawing:1.0';
const NS_PRES = 'urn:oasis:names:tc:opendocument:xmlns:presentation:1.0';
const NS_SVG = 'urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0';
const MIME_ODT = 'application/vnd.oasis.opendocument.text';
const MIME_ODP = 'application/vnd.oasis.opendocument.presentation';

export function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Karakter kontrol tidak boleh ada di XML.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function manifest(mime, extra) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
<manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="${mime}"/>
<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
${extra || ''}</manifest:manifest>`;
}

async function pack(mime, content, styles) {
  const zip = new JSZip();
  // mimetype harus pertama dan tanpa kompresi.
  zip.file('mimetype', mime, { compression: 'STORE' });
  zip.file('META-INF/manifest.xml', manifest(mime));
  zip.file('content.xml', content);
  zip.file('styles.xml', styles);
  return zip.generateAsync({ type: 'blob', mimeType: mime });
}

/** paragraphs: [{ text, level? }] — level 1..6 jadi judul, kosong jadi paragraf biasa. */
export function buildOdt(paragraphs) {
  const body = paragraphs.map(p => {
    const text = escXml(p.text);
    return p.level
      ? `<text:h text:outline-level="${p.level}">${text}</text:h>`
      : `<text:p>${text}</text:p>`;
  }).join('\n');
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="${NS_OFFICE}" xmlns:text="${NS_TEXT}" xmlns:style="${NS_STYLE}" xmlns:fo="${NS_FO}" office:version="1.2">
<office:body><office:text>
${body}
</office:text></office:body></office:document-content>`;
  const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="${NS_OFFICE}" xmlns:style="${NS_STYLE}" xmlns:fo="${NS_FO}" office:version="1.2">
<office:styles/><office:automatic-styles/><office:master-styles/>
</office:document-styles>`;
  return pack(MIME_ODT, content, styles);
}

/** slides: [{ title?, lines: [string] }] — satu halaman per slide. */
export function buildOdp(slides) {
  // Ukuran slide 16:9 dalam cm.
  const W = 28, H = 15.75;
  const pages = slides.map((s, i) => {
    const frames = [];
    let y = 1.2;
    if (s.title) {
      frames.push(`<draw:frame draw:name="Judul ${i + 1}" svg:x="1.5cm" svg:y="${y}cm" svg:width="${W - 3}cm" svg:height="2.6cm"><draw:text-box><text:p>${escXml(s.title)}</text:p></draw:text-box></draw:frame>`);
      y += 3.2;
    }
    const lines = (s.lines || []).filter(l => l && l.trim());
    if (lines.length) {
      const paras = lines.map(l => `<text:p>${escXml(l)}</text:p>`).join('');
      frames.push(`<draw:frame draw:name="Isi ${i + 1}" svg:x="1.5cm" svg:y="${y}cm" svg:width="${W - 3}cm" svg:height="${Math.max(H - y - 1, 3)}cm"><draw:text-box>${paras}</draw:text-box></draw:frame>`);
    }
    return `<draw:page draw:name="Slide ${i + 1}" draw:master-page-name="Default" draw:style-name="dp1">${frames.join('')}</draw:page>`;
  }).join('\n');
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="${NS_OFFICE}" xmlns:text="${NS_TEXT}" xmlns:style="${NS_STYLE}" xmlns:fo="${NS_FO}" xmlns:draw="${NS_DRAW}" xmlns:presentation="${NS_PRES}" xmlns:svg="${NS_SVG}" office:version="1.2">
<office:automatic-styles><style:style style:name="dp1" style:family="drawing-page"/></office:automatic-styles>
<office:body><office:presentation>
${pages}
</office:presentation></office:body></office:document-content>`;
  const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="${NS_OFFICE}" xmlns:style="${NS_STYLE}" xmlns:fo="${NS_FO}" xmlns:draw="${NS_DRAW}" xmlns:presentation="${NS_PRES}" xmlns:svg="${NS_SVG}" office:version="1.2">
<office:automatic-styles><style:page-layout style:name="PM1"><style:page-layout-properties fo:page-width="${W}cm" fo:page-height="${H}cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Default" style:page-layout-name="PM1"/></office:master-styles>
</office:document-styles>`;
  return pack(MIME_ODP, content, styles);
}
