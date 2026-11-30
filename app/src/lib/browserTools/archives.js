import { fail, result, base } from '@/lib/browserTools/common';
const safeName = name => name.split(/[\\/]/).pop().replace(/[\u0000-\u001f]/g, '_') || 'hasil';
const octal = (buffer, start, length) => parseInt(new TextDecoder().decode(buffer.slice(start, start + length)).replace(/\0/g, '').trim() || '0', 8);
export default async function archives(file, tool, queue) {
  if (tool.slug === 'bikin-tar') {
    const blocks = [];
    for (const item of queue) {
      const name = safeName(item.file.name), data = new Uint8Array(await item.file.arrayBuffer()), header = new Uint8Array(512), encoder = new TextEncoder();
      if (encoder.encode(name).length > 99) throw fail('Nama file TAR maksimal 99 byte. Persingkat nama file.');
      const write = (value, start, length) => header.set(encoder.encode(value).slice(0, length), start);
      write(name, 0, 100); write('0000644\0', 100, 8); write('0000000\0', 108, 8); write('0000000\0', 116, 8); write(`${data.length.toString(8).padStart(11, '0')}\0`, 124, 12); write(`${Math.floor(Date.now() / 1000).toString(8).padStart(11, '0')}\0`, 136, 12); write('        ', 148, 8); write('0', 156, 1); write('ustar\0', 257, 6); write('00', 263, 2);
      const checksum = header.reduce((sum, value) => sum + value, 0); write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8); blocks.push(header, data, new Uint8Array((512 - data.length % 512) % 512));
    }
    blocks.push(new Uint8Array(1024)); return { name: 'arsip-konvertin.tar', blob: new Blob(blocks, { type: 'application/x-tar' }), note: `${queue.length} file disimpan tanpa kompresi.` };
  }
  if (tool.source === 'tar') {
    const data = new Uint8Array(await file.arrayBuffer()), files = []; let offset = 0;
    while (offset + 512 <= data.length) {
      const header = data.slice(offset, offset + 512); if (header.every(value => value === 0)) break;
      const size = octal(header, 124, 12), expected = octal(header, 148, 8), checksum = header.reduce((sum, value, index) => sum + (index >= 148 && index < 156 ? 32 : value), 0);
      if (!Number.isSafeInteger(size) || size < 0 || expected !== checksum || offset + 512 + size > data.length) throw fail('Header atau ukuran TAR tidak valid.');
      const name = new TextDecoder().decode(header.slice(0, 100)).replace(/\0.*$/, ''), type = header[156];
      if (type === 0 || type === 48) files.push({ name: safeName(name), blob: new Blob([data.slice(offset + 512, offset + 512 + size)]), note: 'Diekstrak dari TAR.' });
      if (files.length > 50) throw fail('TAR berisi lebih dari 50 file; pecah arsip terlebih dahulu.'); offset += 512 + Math.ceil(size / 512) * 512;
    }
    if (!files.length) throw fail('Arsip TAR tidak berisi file reguler.'); return files;
  }
  const decompress = tool.source === 'gz', Stream = decompress ? globalThis.DecompressionStream : globalThis.CompressionStream;
  if (!Stream) throw fail('Browser belum mendukung GZIP. Gunakan Chrome, Edge, Safari, atau Firefox versi terbaru.');
  const reader = file.stream().pipeThrough(new Stream('gzip')).getReader(), chunks = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 150 * 1048576) { await reader.cancel(); throw fail('Hasil GZIP melebihi batas aman 150 MB.'); } chunks.push(value); }
  return { ...result(file, new Blob(chunks), decompress ? '' : 'gz', decompress ? 'application/octet-stream' : 'application/gzip'), name: decompress ? base(file.name) : `${file.name}.gz` };
}