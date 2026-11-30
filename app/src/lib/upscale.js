// Upscale gambar 2x atau 4x di browser: TensorFlow.js + model esrgan-slim.
// Mesin dan model ada di public/vendor/upscaler (disalin dari npm, tanpa CDN).
import heic2any from 'heic2any';

const UP_MAX_OUT = 12e6; // piksel hasil maksimal
const BASE = import.meta.env.BASE_URL || '/';
const state = { loading: null, byScale: {} };

function fail(message) {
  const e = new Error(message);
  e.user = true;
  return e;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Gagal memuat ${src}`));
    document.head.appendChild(s);
  });
}

function loadUpscaler(scale) {
  if (!state.loading) {
    state.loading = (window.tf ? Promise.resolve() : loadScript(`${BASE}vendor/upscaler/tf.min.js`))
      .then(() => (window.Upscaler ? null : loadScript(`${BASE}vendor/upscaler/upscaler.min.js`)))
      .then(() => window.tf.ready())
      .catch(() => {
        state.loading = null;
        throw fail('Mesin upscale gagal diunduh. Cek koneksi internet lalu coba lagi.');
      });
  }
  return state.loading.then(() => {
    if (!state.byScale[scale]) {
      state.byScale[scale] = new window.Upscaler({
        model: {
          path: `${BASE}vendor/upscaler/x${scale}/model.json`,
          scale,
          modelType: 'layers',
          inputRange: [0, 255],
          outputRange: [0, 255],
        },
      });
    }
    return state.byScale[scale];
  });
}

async function decode(kind, file) {
  if (kind === 'heic') {
    const out = await heic2any({ blob: file, toType: 'image/png' });
    return createImageBitmap(Array.isArray(out) ? out[0] : out);
  }
  return createImageBitmap(file, { imageOrientation: 'from-image' });
}

function hasAlpha(ctx2d, w, h) {
  const d = ctx2d.getImageData(0, 0, w, h).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
  return false;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(fail('Gagal memproses gambar. Coba file lain.'))), type, quality);
  });
}

export async function imageUpscale(file, kind, o, ctx) {
  const scale = o.scale === 4 ? 4 : 2;
  let aborted = false;
  let current = null;
  // Pasang pembatalan sejak awal, supaya klik Batalkan saat mesin masih dimuat tetap berefek.
  ctx.setCancel(() => { aborted = true; if (current) current.abort(); });

  const cancelled = () => fail('Dibatalkan.');
  const bmp = await decode(kind, file);
  const W = bmp.width;
  const H = bmp.height;
  if (W * H * scale * scale > UP_MAX_OUT) {
    const maxIn = (UP_MAX_OUT / (scale * scale) / 1e6).toFixed(2);
    throw fail(`Gambar terlalu besar untuk ${scale}x. Maksimal sekitar ${maxIn} juta piksel.`);
  }

  const src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  const sx = src.getContext('2d', { willReadFrequently: true });
  sx.drawImage(bmp, 0, 0);
  const alpha = hasAlpha(sx, W, H);

  ctx.note('Mengunduh mesin upscale (sekitar 3 MB, sekali saja)...');
  try {
    const up = await loadUpscaler(scale);
    ctx.note('');
    if (aborted) throw cancelled();
    if (window.tf.getBackend() === 'cpu') ctx.note('Perangkat ini tanpa akselerasi grafis. Proses bisa lama.');
    current = up;
    ctx.progress(0.05);
    // Tunggu model siap dulu. Upscaler.js baru menangkap sinyal batal saat upscale() mulai.
    await up.ready;
    if (aborted) throw cancelled();

    const input = window.tf.browser.fromPixels(src);
    const out = await up.upscale(input, {
      patchSize: 128,
      padding: 8,
      output: 'tensor',
      awaitNextFrame: true,
      progressOutput: 'tensor',
      // WebGL hanya mengantre perintah. Baca hasil tiap petak supaya komputasinya benar-benar selesai.
      progress: (p, slice) => {
        if (slice && slice.dataSync) { try { slice.dataSync(); } catch { /* abaikan */ } slice.dispose(); }
        ctx.progress(0.05 + 0.85 * p);
      },
    });
    if (aborted) { out.dispose(); throw cancelled(); }

    const fixed = window.tf.tidy(() => out.clipByValue(0, 255).toInt());
    out.dispose();
    const oc = document.createElement('canvas');
    oc.width = fixed.shape[1];
    oc.height = fixed.shape[0];
    await window.tf.browser.toPixels(fixed, oc);
    fixed.dispose();

    if (alpha) {
      // Transparansi tidak ikut model. Skalakan alpha asli dengan interpolasi, lalu tempel.
      const big = document.createElement('canvas');
      big.width = oc.width;
      big.height = oc.height;
      const bx = big.getContext('2d', { willReadFrequently: true });
      bx.imageSmoothingQuality = 'high';
      bx.drawImage(src, 0, 0, big.width, big.height);
      const a = bx.getImageData(0, 0, big.width, big.height).data;
      const ox = oc.getContext('2d', { willReadFrequently: true });
      const img = ox.getImageData(0, 0, oc.width, oc.height);
      const d = img.data;
      for (let i = 3; i < d.length; i += 4) d[i] = a[i];
      ox.putImageData(img, 0, 0);
    }

    ctx.progress(0.95);
    const fmt = o.format || 'png';
    const type = fmt === 'jpg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png';
    let quality = fmt === 'png' ? undefined : (o.quality ?? 80) / 100;
    if (fmt === 'jpg') {
      // Ke JPG, bagian transparan jadi putih.
      const white = document.createElement('canvas');
      white.width = oc.width;
      white.height = oc.height;
      const wx = white.getContext('2d');
      wx.fillStyle = '#ffffff';
      wx.fillRect(0, 0, white.width, white.height);
      wx.drawImage(oc, 0, 0);
      const blob = await canvasToBlob(white, type, quality);
      ctx.progress(1);
      return { name: `${file.name.replace(/\.[^.]+$/, '')}-${scale}x.${fmt}`, blob, note: '' };
    }
    const blob = await canvasToBlob(oc, type, quality);
    ctx.progress(1);
    return { name: `${file.name.replace(/\.[^.]+$/, '')}-${scale}x.${fmt}`, blob, note: '' };
  } catch (e) {
    if (aborted) throw cancelled();
    if (e && e.user) throw e;
    console.error(e);
    throw fail('Upscale gagal. Coba gambar lain atau skala lebih kecil.');
  }
}
