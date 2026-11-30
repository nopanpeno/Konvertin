function importLanding(scene, assets) {
  function color(value) {
    var m = (value || '').match(/rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/);
    if (!m) return null;
    var alpha = m[4] === undefined ? 1 : Number(m[4]);
    if (!alpha) return null;
    return { type: 'SOLID', color: { r: Number(m[1]) / 255, g: Number(m[2]) / 255, b: Number(m[3]) / 255 }, opacity: alpha };
  }
  function bytes(str) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var out = []; var value = 0; var bits = 0;
    for (var i = 0; i < str.length; i++) { var c = chars.indexOf(str[i]); if (c < 0) continue; value = (value << 6) | c; bits += 6; if (bits >= 8) { bits -= 8; out.push((value >> bits) & 255); } }
    return new Uint8Array(out);
  }
  function styleWeight(style) {
    var s = style.toLowerCase().replace(/[ -]/g, '');
    if (s.includes('extrabold') || s.includes('ultrabold')) return 800;
    if (s.includes('semibold') || s.includes('demibold')) return 600;
    if (s.includes('black') || s.includes('heavy')) return 900;
    if (s.includes('bold')) return 700;
    if (s.includes('medium')) return 500;
    if (s.includes('extralight')) return 200;
    if (s.includes('light')) return 300;
    if (s.includes('thin')) return 100;
    return 400;
  }
  var missingFonts = new Set(); var chosen = new Map(); var images = new Map();
  function fontFor(op, fonts) {
    var family = op.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (/mono/i.test(family)) family = 'Roboto Mono';
    var candidates = fonts.filter(f => f.fontName.family.toLowerCase() === family.toLowerCase());
    if (!candidates.length) { missingFonts.add(family); candidates = fonts.filter(f => f.fontName.family === 'Inter'); }
    if (!candidates.length) throw new Error('Figma tidak menyediakan font Inter.');
    candidates.sort((a, b) => {
      var score = f => Math.abs(styleWeight(f.fontName.style) - op.weight) + (/italic/i.test(f.fontName.style) === op.italic ? 0 : 1000);
      return score(a) - score(b);
    });
    return candidates[0].fontName;
  }
  function place(node, op, parent, origin) {
    parent.appendChild(node); node.name = op.name; node.x = op.x - origin.x; node.y = op.y - origin.y;
    if (op.type !== 'text') node.resize(Math.max(0.1, op.width), Math.max(0.1, op.height));
    return node;
  }
  function shadow(value) {
    if (!value || value === 'none' || value.includes('inset')) return [];
    var c = value.match(/rgba?\([^)]*\)/); if (!c) return [];
    var p = color(c[0]); if (!p) return [];
    var dims = value.replace(c[0], '').match(/-?[\d.]+px/g) || [];
    if (dims.length < 2) return [];
    return [{ type: 'DROP_SHADOW', color: { ...p.color, a: p.opacity }, offset: { x: parseFloat(dims[0]), y: parseFloat(dims[1]) }, radius: Math.max(0, parseFloat(dims[2]) || 0), spread: parseFloat(dims[3]) || 0, visible: true, blendMode: 'NORMAL' }];
  }
  function rectangle(op, parent, origin) {
    var node = place(figma.createRectangle(), op, parent, origin);
    var fill = color(op.fill); node.fills = fill ? [fill] : [];
    node.cornerRadius = Math.min(op.radius || 0, Math.min(op.width, op.height) / 2);
    node.opacity = Number.isFinite(op.opacity) ? op.opacity : 1; node.effects = shadow(op.shadow);
    var borders = op.border || []; var allSame = borders.length === 4 && borders.every(s => s.width === borders[0].width && s.color === borders[0].color && s.style === borders[0].style);
    if (allSame && borders[0].width && color(borders[0].color)) {
      node.strokes = [color(borders[0].color)]; node.strokeWeight = borders[0].width; node.strokeAlign = 'INSIDE';
      if (borders[0].style === 'dashed') node.dashPattern = [6, 4];
    } else {
      borders.forEach((side, i) => {
        var paint = color(side.color); if (!side.width || !paint) return;
        var border = figma.createRectangle(); parent.appendChild(border); border.name = op.name + ' / border'; border.fills = [paint];
        border.x = op.x - origin.x + (i === 1 ? op.width - side.width : 0); border.y = op.y - origin.y + (i === 2 ? op.height - side.width : 0);
        border.resize(i % 2 ? side.width : Math.max(0.1, op.width), i % 2 ? Math.max(0.1, op.height) : side.width);
      });
    }
    return node;
  }
  (async function() {
    var root;
    try {
      figma.notify('Menyiapkan layer Konvertin dari website terbaru...');
      var fonts = await figma.listAvailableFontsAsync();
      var all = scene.groups.flatMap(group => group.ops);
      all.filter(op => op.type === 'text').forEach(op => { var key = op.fontFamily + '/' + op.weight + '/' + op.italic; if (!chosen.has(key)) chosen.set(key, fontFor(op, fonts)); });
      await Promise.all(Array.from(new Map(Array.from(chosen.values()).map(f => [f.family + '/' + f.style, f])).values()).map(f => figma.loadFontAsync(f)));
      Object.keys(assets).forEach(url => images.set(url, figma.createImage(bytes(assets[url])).hash));
      root = figma.createFrame(); root.name = scene.name; root.resize(scene.width, scene.height); root.clipsContent = true;
      var bg = color(scene.background); root.fills = bg ? [bg] : [];
      var siblings = figma.currentPage.children.filter(n => n.id !== root.id); root.x = 0; root.y = siblings.length ? Math.max(...siblings.map(n => n.y + n.height)) + 240 : 0;
      root.setPluginData('sourceUrl', scene.sourceUrl); root.setPluginData('capturedAt', scene.capturedAt);
      var count = 0;
      for (var group of scene.groups) {
        var frame = figma.createFrame(); root.appendChild(frame); frame.name = group.name; frame.x = group.x; frame.y = group.y; frame.resize(Math.max(0.1, group.width), Math.max(0.1, group.height)); frame.fills = []; frame.clipsContent = false;
        for (var op of group.ops) {
          var node;
          if (op.type === 'box') node = rectangle(op, frame, group);
          else if (op.type === 'svg') node = place(figma.createNodeFromSvg(op.svg), op, frame, group);
          else if (op.type === 'image') {
            if (!images.has(op.source)) throw new Error('Aset gambar belum tersedia: ' + op.name);
            node = place(figma.createRectangle(), op, frame, group); node.fills = [{ type: 'IMAGE', imageHash: images.get(op.source), scaleMode: op.fitting === 'contain' ? 'FIT' : 'FILL' }];
          } else if (op.type === 'text') {
            node = figma.createText(); node.fontName = chosen.get(op.fontFamily + '/' + op.weight + '/' + op.italic); node.fontSize = op.fontSize; node.characters = op.text;
            node.textAutoResize = 'WIDTH_AND_HEIGHT'; node.lineHeight = { unit: 'PIXELS', value: Math.max(op.fontSize, op.height) }; node.letterSpacing = { unit: 'PIXELS', value: op.letterSpacing || 0 };
            var textColor = color(op.color); node.fills = textColor ? [textColor] : [];
            if (op.decoration && op.decoration.includes('underline')) node.textDecoration = 'UNDERLINE';
            if (op.link && /^https:\/\//.test(op.link)) node.setRangeHyperlink(0, op.text.length, { type: 'URL', value: op.link });
            place(node, op, frame, group);
          }
          count++;
          if (count % 200 === 0) await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      figma.currentPage.selection = [root]; figma.viewport.scrollAndZoomIntoView([root]);
      figma.closePlugin('Landing diimpor: ' + count + ' layer. Desain lama tidak diubah.' + (missingFonts.size ? ' Font pengganti: ' + Array.from(missingFonts).join(', ') : ''));
    } catch (error) {
      if (root) root.remove();
      figma.closePlugin('Impor dibatalkan tanpa mengubah desain lama: ' + error.message);
    }
  })();
}

export function buildFigmaPlugin(scene, assets) {
  return '(' + importLanding.toString() + ')(' + JSON.stringify(scene) + ',' + JSON.stringify(assets) + ');';
}

export function importInstructions(scene, warnings) {
  return `KONVERTIN: IMPOR LANDING WEBSITE TERBARU\n\nSumber: ${scene.sourceUrl}\nWaktu: ${scene.capturedAt}\nUkuran desktop: ${scene.width} x ${scene.height}\nLayer: ${scene.layers}. Teks: ${scene.textLayers}.\n\nCARA MEMAKAI\n1. Ekstrak paket ZIP ini. Tidak perlu memasang Node, menjalankan perintah, atau mengedit kode.\n2. Buka file UI Konvertin di aplikasi Figma Desktop, dalam mode Design dan dengan izin edit.\n3. Buka Plugins > Development > Import plugin from manifest, lalu pilih manifest.json dari folder hasil ekstrak.\n4. Jalankan Plugins > Development > Konvertin Landing Import.\n5. Frame baru akan muncul di bawah desain yang sudah ada. Desain lama tidak ditimpa.\n\nISI PAKET\n- manifest.json dan code.js: plugin siap dijalankan, seluruh aset sudah disertakan. Tidak meminta kata sandi, token Figma, atau akses jaringan.\n- landing-reference.png: gambar seluruh landing dari website untuk pembanding visual.\n- landing-scene.json: posisi dan gaya layer yang diambil dari browser.\n\nBATASAN\nIni adalah impor tampilan, bukan mesin konversi file di Figma. Teks, kotak, dan ikon SVG dibuat sebagai layer yang dapat diedit. Logo dan gambar tetap berupa aset gambar. Layer diposisikan berdasarkan ukuran desktop 1440, bukan auto-layout responsif. CSS khusus, efek gambar, dan metrik font dapat berbeda; bandingkan dengan landing-reference.png. Jika suatu font tidak tersedia di Figma, plugin memakai Inter dan menampilkan pemberitahuan. Tidak menjanjikan hasil identik pixel demi pixel.\n${warnings.length ? '\nCatatan pengambilan: ' + warnings.join('; ') : ''}\n`;
}