export function captureLandingScene() {
  const width = window.innerWidth;
  const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
  const groups = [];
  const sources = new Set();
  const visible = (r) => r.width > 0.1 && r.height > 0.1 && r.right > 0 && r.left < width && r.bottom > 0;
  const bounds = (r) => ({ x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height });
  const name = (el) => (el.getAttribute('aria-label') || el.id || el.classList?.[0] || el.tagName.toLowerCase()).slice(0, 100);
  const transparent = (c) => c === 'transparent' || c === 'rgba(0, 0, 0, 0)' || !c;
  const paint = (el, style, rect, ops, label) => {
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map(side => ({ width: parseFloat(style['border' + side + 'Width']) || 0, color: style['border' + side + 'Color'], style: style['border' + side + 'Style'] }));
    if (transparent(style.backgroundColor) && sides.every(s => !s.width) && style.boxShadow === 'none') return;
    ops.push({ type: 'box', name: label, ...bounds(rect), fill: style.backgroundColor, radius: parseFloat(style.borderTopLeftRadius) || 0, border: sides, shadow: style.boxShadow, opacity: parseFloat(style.opacity) });
  };
  const textStyle = (style) => ({ color: style.color, fontFamily: style.fontFamily, fontSize: parseFloat(style.fontSize), weight: parseInt(style.fontWeight, 10) || 400, italic: style.fontStyle === 'italic', letterSpacing: parseFloat(style.letterSpacing) || 0, decoration: style.textDecorationLine });
  const transformText = (text, style) => style.textTransform === 'uppercase' ? text.toUpperCase() : style.textTransform === 'lowercase' ? text.toLowerCase() : text;
  const addText = (node, el, style, ops) => {
    if (!node.textContent?.trim()) return;
    const lines = [];
    const range = document.createRange();
    let offset = 0;
    for (const char of node.textContent) {
      range.setStart(node, offset);
      range.setEnd(node, offset + char.length);
      offset += char.length;
      const rect = range.getBoundingClientRect();
      if (!visible(rect) || rect.width < 0.01) continue;
      let line = lines[lines.length - 1];
      if (!line || Math.abs(line.y - (rect.top + window.scrollY)) > 2) {
        line = { ...bounds(rect), text: '', right: rect.right + window.scrollX };
        lines.push(line);
      }
      line.text += char;
      line.right = Math.max(line.right, rect.right + window.scrollX);
    }
    for (const line of lines) {
      const text = transformText(line.text.replace(/\s+/g, ' '), style);
      if (!text.trim()) continue;
      const link = el.closest('a')?.href;
      ops.push({ type: 'text', name: text.trim().slice(0, 80), x: line.x, y: line.y, width: line.right - line.x, height: line.height, text, ...textStyle(style), link: link || null });
    }
  };
  const pseudo = (el, key, rect, ops) => {
    const style = getComputedStyle(el, key);
    if (style.content === 'none' || style.content === 'normal' || style.display === 'none') return;
    const w = parseFloat(style.width); const h = parseFloat(style.height);
    if (!w || !h || style.position !== 'absolute') return;
    const left = parseFloat(style.left); const top = parseFloat(style.top);
    const right = parseFloat(style.right); const bottom = parseFloat(style.bottom);
    const x = rect.left + (Number.isFinite(left) ? left : Number.isFinite(right) ? rect.width - right - w : 0);
    const y = rect.top + (Number.isFinite(top) ? top : Number.isFinite(bottom) ? rect.height - bottom - h : 0);
    paint(el, style, { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }, ops, name(el) + key);
  };
  const walk = (el, ops) => {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0 || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) return;
    const rect = el.getBoundingClientRect();
    if (!visible(rect) && style.display !== 'contents') return;
    paint(el, style, rect, ops, name(el));
    pseudo(el, '::before', rect, ops);
    if (el.tagName.toLowerCase() === 'svg') {
      const copy = el.cloneNode(true);
      const originalNodes = [el, ...el.querySelectorAll('*')];
      const copyNodes = [copy, ...copy.querySelectorAll('*')];
      originalNodes.forEach((original, i) => {
        const s = getComputedStyle(original);
        for (const attr of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) copyNodes[i].setAttribute(attr, s.getPropertyValue(attr));
        copyNodes[i].removeAttribute('class'); copyNodes[i].removeAttribute('style');
      });
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      copy.setAttribute('width', String(rect.width)); copy.setAttribute('height', String(rect.height));
      ops.push({ type: 'svg', name: name(el), ...bounds(rect), svg: new XMLSerializer().serializeToString(copy) });
      return;
    }
    if (el.tagName === 'IMG') {
      const source = el.currentSrc || el.src;
      if (source && el.naturalWidth) {
        sources.add(source);
        ops.push({ type: 'image', name: el.alt || name(el), ...bounds(rect), source, fitting: style.objectFit, filter: style.filter });
      }
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) {
      const text = el.tagName === 'SELECT' ? el.selectedOptions?.[0]?.textContent : el.value || el.placeholder;
      if (text) ops.push({ type: 'text', name: text.slice(0, 80), x: rect.left + (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.borderLeftWidth) || 0), y: rect.top + (rect.height - parseFloat(style.fontSize) * 1.25) / 2, width: rect.width, height: parseFloat(style.fontSize) * 1.25, text, ...textStyle(style) });
      return;
    }
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) addText(child, el, style, ops);
      else if (child.nodeType === Node.ELEMENT_NODE) walk(child, ops);
    }
    pseudo(el, '::after', rect, ops);
  };
  const shell = document.querySelector('.konvertin-shell') || document.body;
  for (const element of shell.children) {
    const roots = element.tagName === 'MAIN' ? [...element.children] : [element];
    for (const root of roots) {
      const rect = root.getBoundingClientRect();
      if (!visible(rect)) continue;
      const ops = [];
      walk(root, ops);
      if (ops.length) groups.push({ name: name(root), ...bounds(rect), ops });
    }
  }
  const layers = groups.reduce((n, group) => n + group.ops.length, 0);
  if (layers > 8000) throw new Error('Landing has too many visible layers for a single import.');
  return { name: 'Konvertin / Website terbaru / Desktop 1440', width, height, background: getComputedStyle(document.body).backgroundColor, groups, sources: [...sources], layers, textLayers: groups.reduce((n, group) => n + group.ops.filter(op => op.type === 'text').length, 0), capturedAt: new Date().toISOString(), sourceUrl: location.href };
}