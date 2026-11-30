export const fail = message => Object.assign(new Error(message), { user: true });
export const base = name => name.replace(/\.[^.]+$/, '');
export const xmlEscape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const result = (file, content, ext, mime = 'text/plain;charset=utf-8', note = '') => ({ name: `${base(file.name)}.${ext}`, blob: new Blob([content], { type: mime }), note });
export function xmlDocument(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw fail('Struktur XML tidak valid.');
  return doc;
}
export const named = (node, name) => [...node.getElementsByTagNameNS('*', name)];