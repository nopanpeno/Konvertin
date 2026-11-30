const ms = value => { const parts = value.replace(',', '.').split(':').map(Number); return Math.round(parts.reduce((total, part) => total * 60 + part, 0) * 1000); };
const stamp = (value, separator = '.') => { const time = Math.max(0, Math.round(value)); return `${String(Math.floor(time / 3600000)).padStart(2, '0')}:${String(Math.floor(time / 60000) % 60).padStart(2, '0')}:${String(Math.floor(time / 1000) % 60).padStart(2, '0')}${separator}${String(time % 1000).padStart(3, '0')}`; };
export function readCues(text, from) {
  text = text.replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (['ssa', 'ass'].includes(from)) {
    let fields = ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
    const events = /\[Events\]([\s\S]*)/i.exec(text)?.[1] || '';
    const definition = /^Format:\s*(.+)$/im.exec(events); if (definition) fields = definition[1].split(',').map(s => s.trim().toLowerCase());
    return events.split('\n').filter(line => /^Dialogue:/i.test(line)).map(line => {
      const parts = line.replace(/^Dialogue:\s*/i, '').split(','), last = fields.length - 1;
      const values = [...parts.slice(0, last), parts.slice(last).join(',')];
      return { start: ms(values[fields.indexOf('start')]), end: ms(values[fields.indexOf('end')]), text: (values[fields.indexOf('text')] || '').replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n') };
    });
  }
  return text.split(/\n\s*\n/).flatMap(block => {
    const lines = block.trim().split('\n'), index = lines.findIndex(line => /-->|^\d+:\d\d:\d\d\.\d+,\d+:/.test(line));
    if (index < 0) return [];
    const times = lines[index].match(/\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3}/g); if (times?.length !== 2) return [];
    return [{ start: ms(times[0]), end: ms(times[1]), text: lines.slice(index + 1).join('\n').replace(/<[^>]*>/g, '') }];
  });
}
export function writeCues(cues, to) {
  if (['ssa', 'ass'].includes(to)) {
    const header = '[Script Info]\nScriptType: v4.00+\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,2,10,10,10,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
    const assTime = n => stamp(n).replace(/^0/, '').replace(/\d$/, '');
    return header + cues.map(cue => `Dialogue: 0,${assTime(cue.start)},${assTime(cue.end)},Default,,0,0,0,,${cue.text.replace(/[{}]/g, '').replace(/\n/g, '\\N')}`).join('\n');
  }
  if (to === 'sbv') return cues.map(cue => `${stamp(cue.start)},${stamp(cue.end)}\n${cue.text}`).join('\n\n');
  return (to === 'vtt' ? 'WEBVTT\n\n' : '') + cues.map((cue, index) => `${to === 'srt' ? `${index + 1}\n` : ''}${stamp(cue.start, to === 'srt' ? ',' : '.')} --> ${stamp(cue.end, to === 'srt' ? ',' : '.')}\n${cue.text}`).join('\n\n');
}
export default async function subtitles(file, tool) {
  const { fail, result } = await import('@/lib/browserTools/common');
  const cues = readCues(await file.text(), tool.source);

  if (!cues.length || cues.some(cue => !Number.isFinite(cue.start) || !Number.isFinite(cue.end) || cue.end < cue.start)) throw fail('Tidak ada cue subtitle valid. Periksa format waktu sumber.');
  return result(file, writeCues(cues, tool.target), tool.target, tool.target === 'vtt' ? 'text/vtt;charset=utf-8' : 'text/plain;charset=utf-8', `${cues.length} cue dikonversi. Gaya, posisi, dan efek khusus tidak disalin.`);
}