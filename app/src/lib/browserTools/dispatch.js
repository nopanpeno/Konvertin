export async function runBrowserTool(tool, file, ctx, queue, o) {
  ctx.progress(0.05);
  if (['browser-raw', 'browser-cad', 'browser-font'].includes(tool.op)) {
    return (await import('@/lib/browserTools/engines')).runEngine(tool, file, o || {}, ctx);
  }
  let handler;
  if (tool.op === 'browser-subtitle') handler = (await import('@/lib/browserTools/subtitles')).default;
  else if (tool.op === 'browser-geo') handler = (await import('@/lib/browserTools/geography')).default;
  else if (tool.op === 'browser-models') handler = (await import('@/lib/browserTools/models')).default;
  else if (tool.op === 'browser-documents') handler = (await import('@/lib/browserTools/documents')).default;
  else if (tool.op === 'browser-archive') return (await import('@/lib/browserTools/archives')).default(file, tool, queue);
  else throw new Error('Pemroses browser tidak ditemukan.');
  const output = await handler(file, tool, ctx); ctx.progress(1); return output;
}