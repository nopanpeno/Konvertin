/* Konvertin: satu file JS untuk semua halaman. Tanpa framework.
   Teks antarmuka ada di objek TEXT supaya bahasa lain mudah ditambah. */
(function () {
  "use strict";

  var CFG = window.KONVERTIN || { apiBase: "", ads: false, ffmpegCoreBase: "" };
  var APP_ROOT = new URL("../", document.currentScript.src).href;

  // ---------- teks (id = Bahasa Indonesia) ----------
  var TEXT = {
    id: {
      ready: "siap",
      working: "proses",
      done: "selesai",
      error: "gagal",
      remove: "Hapus",
      download: "Unduh",
      cancelled: "Dibatalkan.",
      tooMany: "Maksimal {n} file sekaligus. Sisanya diabaikan.",
      tooBig: "File terlalu besar: {size}. Batas untuk tool ini {max}.",
      wrongType: "Tipe file tidak cocok. Tool ini menerima {types}. Isi file kamu terbaca sebagai {got}.",
      unknownType: "Isi file tidak dikenali. File mungkin rusak, atau formatnya tidak didukung tool ini.",
      imgDecode: "Gambar tidak bisa dibuka. File mungkin rusak.",
      heicFail: "Foto HEIC tidak bisa dibaca. File mungkin rusak atau memakai varian HEIC yang belum didukung.",
      webpUnsupported: "Browser kamu belum bisa membuat WEBP. Pilih JPG atau PNG, atau pakai browser yang lebih baru.",
      audioTooLong: "Audio berdurasi {min} menit. Batas gratis 10 menit.",
      audioFail: "Audio tidak bisa diproses. File mungkin rusak atau memakai codec yang belum didukung.",
      ffmpegLoad: "Pemuat audio gagal diunduh. Cek koneksi internet lalu coba lagi.",
      loadingEngine: "Mengunduh pemuat audio (sekitar 30 MB, sekali saja)...",
      targetMiss: "Target {t} KB belum tercapai. Hasil terkecil yang bisa dibuat {size}.",
      alreadySmall: "Sudah optimal, file asli dikembalikan.",
      saved: "hemat {p}%",
      bigger: "lebih besar {p}%",
      uploading: "Mengunggah...",
      queued: "Antre di server...",
      processing: "Memproses di server...",
      serverDown: "Server tidak bisa dihubungi. Coba lagi sebentar lagi.",
      serverTimeout: "Proses terlalu lama dan dihentikan. Coba file yang lebih kecil.",
      rateLimit: "Terlalu banyak proses dari alamat kamu. Coba lagi dalam beberapa menit.",
      sumDone: "{n} file selesai.",
      sumSaved: "Total {before} jadi {after}, hemat {p}%.",
      zipName: "konvertin-hasil.zip",
      generic: "Terjadi kesalahan saat memproses file ini. Coba lagi, atau coba file lain.",
      noMatch: "Tidak ada tool yang cocok. Coba kata lain, misalnya nama format.",
      needMin: "Pilih minimal {n} file.",
      pdfLocked: "{name} terkunci password. Buka kuncinya dulu, lalu coba lagi.",
      pdfBroken: "{name} tidak bisa dibaca. File mungkin rusak.",
      pagesEmpty: "Isi halaman yang mau diambil, misalnya 1-3, 5.",
      pagesBad: "Halaman \"{x}\" tidak valid. Pakai angka dan rentang, misalnya 1-3, 5.",
      pagesRange: "Halaman {x} di luar jangkauan. PDF ini punya {n} halaman.",
      moveUp: "Naik",
      moveDown: "Turun",
      upLoading: "Mengunduh mesin upscale (sekitar 3 MB, sekali saja)...",
      upLoadFail: "Mesin upscale gagal diunduh. Cek koneksi internet lalu coba lagi.",
      upTooBig: "Gambar ini terlalu besar untuk diperbesar {n}x. Hasil dibatasi {max} juta piksel, jadi gambar masuk maksimal sekitar {mp} juta piksel. Kecilkan dulu lewat Ubah ukuran, atau pilih skala yang lebih kecil.",
      upFail: "Gambar gagal diperbesar. Perangkat mungkin kehabisan memori. Coba gambar yang lebih kecil atau skala 2x.",
      upSlow: "Browser ini tidak mendukung WebGL, jadi prosesnya akan lambat."
    }
  };
  var LANG = "id";
  function t(key, vars) {
    var s = (TEXT[LANG] && TEXT[LANG][key]) || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }

  // ---------- util ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmtSize(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
    return (n / 1048576).toFixed(n < 10485760 ? 2 : 1) + " MB";
  }
  function baseName(name) { var i = name.lastIndexOf("."); return i > 0 ? name.slice(0, i) : name; }
  function extOf(name) { var i = name.lastIndexOf("."); return i >= 0 ? name.slice(i + 1).toLowerCase() : ""; }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error("script " + src)); };
      document.head.appendChild(s);
    });
  }
  function KError(msg) { var e = new Error(msg); e.user = true; return e; }

  // ---------- beranda: cari tool ----------
  function initHome() {
    var q = $("#q");
    if (!q) return;
    var items = $$("[data-search]");
    function run() {
      var v = q.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (li) {
        var m = !v || li.getAttribute("data-search").indexOf(v) !== -1;
        li.style.display = m ? "" : "none";
        if (m) shown++;
      });
      $$(".cat").forEach(function (c) {
        var any = $$("[data-search]", c).some(function (li) { return li.style.display !== "none"; });
        c.style.display = any ? "" : "none";
      });
      $("#empty").style.display = shown ? "none" : "block";
    }
    q.addEventListener("input", run);
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        q.focus(); q.select();
        q.scrollIntoView({ block: "center" });
      }
    });
  }

  // ---------- deteksi tipe lewat magic bytes ----------
  function sniff(file) {
    var extension = extOf(file.name);
    if (extension === "csv" || extension === "txt") return Promise.resolve(extension);
    return file.slice(0, 16).arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf);
      function at(i, str) { for (var k = 0; k < str.length; k++) if (b[i + k] !== str.charCodeAt(k)) return false; return true; }
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
      if (b[0] === 0x89 && at(1, "PNG")) return "png";
      if (at(0, "RIFF") && at(8, "WEBP")) return "webp";
      if (at(0, "RIFF") && at(8, "WAVE")) return "wav";
      if (at(0, "%PDF")) return "pdf";
      if (at(0, "OggS")) return "ogg";
      if (at(0, "fLaC")) return "flac";
      if (at(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)) {
        return (b[1] === 0xf1 || b[1] === 0xf9) ? "aac" : "mp3";
      }
      if (at(4, "ftyp")) {
        var brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
        if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|heif)/.test(brand)) return "heic";
        return "m4a"; // M4A, MP4, isom, dll
      }
      if (b[0] === 0x50 && b[1] === 0x4b) return "zip"; // docx, pptx, xlsx
      if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return "ole"; // terenkripsi atau format lama
      return "";
    });
  }
  var KIND_LABEL = { jpg: "JPG", png: "PNG", webp: "WEBP", heic: "HEIC", wav: "WAV", pdf: "PDF", ogg: "OGG", flac: "FLAC", mp3: "MP3", aac: "AAC", m4a: "M4A", zip: "dokumen Office", ole: "dokumen lama atau terenkripsi", csv: "CSV", txt: "TXT" };
  function allowedKinds(accept) {
    var out = {};
    accept.split(",").forEach(function (e) {
      e = e.replace(".", "");
      var map = { jpeg: "jpg", heif: "heic", docx: "zip", pptx: "zip", xlsx: "zip", aac: "aac" };
      out[map[e] || e] = true;
      if (e === "m4a" || e === "aac") { out.m4a = true; out.aac = true; }
    });
    return out;
  }

  // ---------- gambar ----------
  var IMG_MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

  function loadHeic() {
    return window.heic2any ? Promise.resolve() : loadScript(APP_ROOT + "vendor/heic2any.min.js");
  }
  function heicToBlob(file, type, quality) {
    return loadHeic().then(function () {
      return window.heic2any({ blob: file, toType: type, quality: quality });
    }).then(function (r) { return Array.isArray(r) ? r[0] : r; })
      .catch(function () { throw KError(t("heicFail")); });
  }
  function decodeImage(file, kind) {
    var p = kind === "heic" ? heicToBlob(file, "image/png", 1) : Promise.resolve(file);
    return p.then(function (blob) {
      return createImageBitmap(blob);
    }).catch(function (e) {
      if (e && e.user) throw e;
      throw KError(t("imgDecode"));
    });
  }
  function drawToCanvas(bmp, w, h, opaque) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    if (opaque) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(bmp, 0, 0, w, h);
    return c;
  }
  function canvasBlob(c, type, q) {
    return new Promise(function (res, rej) {
      c.toBlob(function (b) {
        if (!b) return rej(KError(t("imgDecode")));
        if (b.type !== type) return rej(KError(type === "image/webp" ? t("webpUnsupported") : t("imgDecode")));
        res(b);
      }, type, q);
    });
  }
  function encode(bmp, fmt, quality, scale, w, h) {
    var W = w || Math.max(1, Math.round(bmp.width * scale));
    var H = h || Math.max(1, Math.round(bmp.height * scale));
    var c = drawToCanvas(bmp, W, H, fmt === "jpg");
    return canvasBlob(c, IMG_MIME[fmt], fmt === "png" ? undefined : quality);
  }

  // cari hasil <= target (byte): turunkan kualitas dulu, lalu resolusi
  function encodeToTarget(bmp, fmt, targetBytes) {
    var scales = [1, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2];
    var best = null, i = 0;
    function track(b) { if (!best || b.size < best.size) best = b; return b; }
    function nextScale() {
      if (i >= scales.length) return Promise.resolve({ blob: best, hit: false });
      var s = scales[i++];
      if (fmt === "png") {
        return encode(bmp, fmt, 1, s).then(track).then(function (b) { return b.size <= targetBytes ? { blob: b, hit: true } : nextScale(); });
      }
      return encode(bmp, fmt, 0.05, s).then(track).then(function (low) {
        if (low.size > targetBytes) return nextScale();
        var lo = 0.05, hi = 0.95, good = low, n = 0;
        function step() {
          if (n++ >= 7) return { blob: good, hit: true };
          var mid = (lo + hi) / 2;
          return encode(bmp, fmt, mid, s).then(function (b) {
            if (b.size <= targetBytes) { good = b; lo = mid; } else hi = mid;
            return step();
          });
        }
        return Promise.resolve(step());
      });
    }
    return nextScale();
  }

  function outFmtFor(kind) { return kind === "jpg" ? "jpg" : kind === "png" ? "png" : "webp"; }

  var imageOps = {
    "image-convert": function (item, o, ctx) {
      var fmt = o.format;
      var direct = item.kind === "heic" && fmt === "jpg";
      if (direct) {
        ctx.progress(0.2);
        return heicToBlob(item.file, "image/jpeg", o.quality / 100).then(function (b) {
          return { blob: b, name: baseName(item.file.name) + ".jpg" };
        });
      }
      return decodeImage(item.file, item.kind).then(function (bmp) {
        ctx.progress(0.5);
        return encode(bmp, fmt, o.quality / 100, 1).then(function (b) {
          return { blob: b, name: baseName(item.file.name) + "." + fmt };
        });
      });
    },
    "image-resize": function (item, o, ctx) {
      return decodeImage(item.file, item.kind).then(function (bmp) {
        var W = o.w, H = o.h, w, h;
        if (!W && !H) throw KError("Isi lebar atau tinggi dulu.");
        if (W && H) { var r = Math.min(W / bmp.width, H / bmp.height); w = Math.round(bmp.width * r); h = Math.round(bmp.height * r); }
        else if (W) { w = W; h = Math.round(bmp.height * W / bmp.width); }
        else { h = H; w = Math.round(bmp.width * H / bmp.height); }
        w = Math.max(1, Math.min(w, 10000)); h = Math.max(1, Math.min(h, 10000));
        ctx.progress(0.5);
        return encode(bmp, o.format, o.quality / 100, 1, w, h).then(function (b) {
          return { blob: b, name: baseName(item.file.name) + "-" + w + "x" + h + "." + o.format };
        });
      });
    },
    "image-compress": function (item, o, ctx) {
      var fmt = outFmtFor(item.kind);
      return decodeImage(item.file, item.kind).then(function (bmp) {
        ctx.progress(0.4);
        var p;
        if (o.targetKB) {
          p = encodeToTarget(bmp, fmt, o.targetKB * 1024);
        } else {
          p = encode(bmp, fmt, o.quality / 100, 1).then(function (b) { return { blob: b, hit: true }; });
        }
        return p.then(function (r) {
          var out = { name: baseName(item.file.name) + "-kompres." + (fmt), compare: true };
          if (!o.targetKB && r.blob.size >= item.file.size) {
            out.blob = item.file; out.name = item.file.name; out.note = t("alreadySmall");
          } else {
            out.blob = r.blob;
            if (o.targetKB && !r.hit) out.note = t("targetMiss", { t: o.targetKB, size: fmtSize(r.blob.size) });
          }
          return out;
        });
      });
    }
  };

  // ---------- upscale gambar (TensorFlow.js + model esrgan-slim, di browser) ----------
  var UP_MAX_OUT = 12e6; // piksel hasil maksimal
  var upState = { loading: null, byScale: {} };
  function loadUpscaler(scale) {
    if (!upState.loading) {
      upState.loading = (window.tf ? Promise.resolve() : loadScript(APP_ROOT + "vendor/upscaler/tf.min.js"))
        .then(function () { return window.Upscaler ? null : loadScript(APP_ROOT + "vendor/upscaler/upscaler.min.js"); })
        .then(function () { return window.tf.ready(); })
        .catch(function () { upState.loading = null; throw KError(t("upLoadFail")); });
    }
    return upState.loading.then(function () {
      if (!upState.byScale[scale]) {
        upState.byScale[scale] = new window.Upscaler({
          model: { path: APP_ROOT + "vendor/upscaler/x" + scale + "/model.json", scale: scale, modelType: "layers", inputRange: [0, 255], outputRange: [0, 255] }
        });
      }
      return upState.byScale[scale];
    });
  }
  function hasAlpha(ctx2d, w, h) {
    var d = ctx2d.getImageData(0, 0, w, h).data;
    for (var i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
    return false;
  }
  imageOps["image-upscale"] = function (item, o, ctx) {
    var scale = o.scale === 4 ? 4 : 2, aborted = false, current = null;
    // pasang pembatalan sejak awal, supaya klik Batalkan saat mesin masih dimuat tidak hilang
    ctx.setCancel(function () { aborted = true; if (current) current.abort(); });
    return decodeImage(item.file, item.kind).then(function (bmp) {
      var W = bmp.width, H = bmp.height;
      if (W * H * scale * scale > UP_MAX_OUT) {
        throw KError(t("upTooBig", { n: scale, max: UP_MAX_OUT / 1e6, mp: +(UP_MAX_OUT / 1e6 / (scale * scale)).toFixed(2) }));
      }
      var src = document.createElement("canvas"); src.width = W; src.height = H;
      var sx = src.getContext("2d", { willReadFrequently: true });
      sx.drawImage(bmp, 0, 0);
      var alpha = hasAlpha(sx, W, H);
      ctx.note(t("upLoading"));
      return loadUpscaler(scale).then(function (up) {
        ctx.note("");
        if (aborted) throw KError(t("cancelled"));
        if (window.tf.getBackend() === "cpu") ctx.note(t("upSlow"));
        current = up;
        ctx.progress(0.05);
        // Upscaler.js baru menangkap sinyal batal saat upscale() mulai, jadi tunggu model siap dulu
        return up.ready.then(function () {
          if (aborted) throw KError(t("cancelled"));
          var input = window.tf.browser.fromPixels(src);
          return up.upscale(input, {
            patchSize: 128, padding: 8, output: "tensor", awaitNextFrame: true, // jeda satu frame per langkah: UI dan tombol Batalkan tetap hidup
            progressOutput: "tensor",
            // WebGL hanya mengantre perintah. Baca hasil tiap petak supaya komputasinya benar-benar selesai:
            // bilah proses jujur, dan tombol Batalkan berefek di antara petak.
            progress: function (p, slice) {
              if (slice && slice.dataSync) { try { slice.dataSync(); } catch (e) {} slice.dispose(); }
              ctx.progress(0.05 + 0.85 * p);
            }
          });
        });
      }).then(function (out) {
        var fixed = window.tf.tidy(function () { return out.clipByValue(0, 255).toInt(); });
        out.dispose();
        var oc = document.createElement("canvas"); oc.width = fixed.shape[1]; oc.height = fixed.shape[0];
        return window.tf.browser.toPixels(fixed, oc).then(function () {
          fixed.dispose();
          if (!alpha) return oc;
          // transparansi tidak ikut model: skalakan alpha asli dengan interpolasi, lalu tempel
          var big = document.createElement("canvas"); big.width = oc.width; big.height = oc.height;
          var bx = big.getContext("2d", { willReadFrequently: true });
          bx.imageSmoothingQuality = "high"; bx.drawImage(src, 0, 0, big.width, big.height);
          var a = bx.getImageData(0, 0, big.width, big.height).data;
          var ox = oc.getContext("2d", { willReadFrequently: true });
          var img = ox.getImageData(0, 0, oc.width, oc.height), d = img.data;
          for (var i = 3; i < d.length; i += 4) d[i] = a[i];
          ox.putImageData(img, 0, 0);
          return oc;
        });
      }).then(function (oc) {
        ctx.progress(0.95);
        return encode(oc, o.format, o.quality / 100, 1).then(function (b) {
          return { blob: b, name: baseName(item.file.name) + "-" + scale + "x." + o.format };
        });
      }).catch(function (e) {
        if (aborted) throw KError(t("cancelled"));
        if (e && e.user) throw e;
        console.error(e);
        throw KError(t("upFail"));
      });
    });
  };

  // ---------- PDF (pdf-lib, di browser) ----------
  function loadPdfLib() {
    return window.PDFLib ? Promise.resolve() : loadScript(APP_ROOT + "vendor/pdf-lib.min.js");
  }
  function openPdf(file) {
    return file.arrayBuffer().then(function (buf) {
      return window.PDFLib.PDFDocument.load(buf);
    }).then(function (doc) {
      if (!doc.getPageCount()) throw new Error("kosong");
      return doc;
    }).catch(function (e) {
      var msg = String((e && (e.message || e.name)) || "");
      throw KError(/encrypt/i.test(msg) || /EncryptedPDF/.test(String(e && e.name)) ? t("pdfLocked", { name: file.name }) : t("pdfBroken", { name: file.name }));
    });
  }
  function pdfBlob(doc) {
    return doc.save().then(function (bytes) { return new Blob([bytes], { type: "application/pdf" }); });
  }
  // "1-3, 5, 7-9" -> [0,1,2,4,6,7,8] (indeks mulai 0)
  function parsePages(text, n) {
    var parts = String(text || "").split(/[,;\s]+/).filter(Boolean), out = [];
    if (!parts.length) throw KError(t("pagesEmpty"));
    parts.forEach(function (x) {
      var m = /^(\d+)(?:-(\d+))?$/.exec(x);
      if (!m) throw KError(t("pagesBad", { x: x }));
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b < a) throw KError(t("pagesBad", { x: x }));
      if (b > n) throw KError(t("pagesRange", { x: b, n: n }));
      for (var k = a; k <= b; k++) out.push(k - 1);
    });
    return out;
  }
  var pdfOps = {
    "pdf-split": function (item, o, ctx) {
      return loadPdfLib().then(function () { return openPdf(item.file); }).then(function (src) {
        var n = src.getPageCount(), base = baseName(item.file.name);
        ctx.progress(0.2);
        if (o.splitMode === "all") {
          var pad = String(n).length;
          return (window.JSZip ? Promise.resolve() : loadScript(APP_ROOT + "vendor/jszip.min.js")).then(function () {
            var zip = new window.JSZip(), chain = Promise.resolve();
            for (var i = 0; i < n; i++) (function (i) {
              chain = chain.then(function () {
                return window.PDFLib.PDFDocument.create().then(function (d) {
                  return d.copyPages(src, [i]).then(function (pg) { d.addPage(pg[0]); return pdfBlob(d); });
                }).then(function (b) {
                  var num = String(i + 1); while (num.length < pad) num = "0" + num;
                  zip.file(base + "-halaman-" + num + ".pdf", b);
                  ctx.progress(0.2 + 0.7 * (i + 1) / n);
                });
              });
            })(i);
            return chain.then(function () { return zip.generateAsync({ type: "blob" }); });
          }).then(function (z) { return { blob: z, name: base + "-halaman.zip", note: n + " halaman jadi " + n + " file PDF di dalam ZIP." }; });
        }
        var idx = parsePages(o.pages, n);
        return window.PDFLib.PDFDocument.create().then(function (d) {
          return d.copyPages(src, idx).then(function (pgs) {
            pgs.forEach(function (pg) { d.addPage(pg); });
            ctx.progress(0.8);
            return pdfBlob(d);
          });
        }).then(function (b) { return { blob: b, name: base + "-halaman.pdf", note: idx.length + " dari " + n + " halaman diambil." }; });
      });
    }
  };

  // Tool batch: semua file masuk, satu file keluar. Urutan daftar = urutan hasil.
  var A4 = { w: 595.28, h: 841.89, m: 24 };
  var batchOps = {
    "pdf-merge": function (queue, o, ctx) {
      return loadPdfLib().then(function () { return window.PDFLib.PDFDocument.create(); }).then(function (out) {
        var chain = Promise.resolve(), total = 0;
        queue.forEach(function (it, k) {
          chain = chain.then(function () {
            return openPdf(it.file).then(function (src) {
              return out.copyPages(src, src.getPageIndices()).then(function (pgs) {
                pgs.forEach(function (pg) { out.addPage(pg); });
                total += pgs.length;
                ctx.progress((k + 1) / (queue.length + 1));
              });
            });
          });
        });
        return chain.then(function () { return pdfBlob(out); }).then(function (b) {
          return { blob: b, name: "gabungan.pdf", note: queue.length + " file jadi satu PDF, " + total + " halaman." };
        });
      });
    },
    "image-to-pdf": function (queue, o, ctx) {
      return loadPdfLib().then(function () { return window.PDFLib.PDFDocument.create(); }).then(function (out) {
        var chain = Promise.resolve();
        queue.forEach(function (it, k) {
          chain = chain.then(function () {
            return decodeImage(it.file, it.kind).then(function (bmp) {
              // lewat canvas supaya rotasi EXIF ikut benar; PNG tetap PNG supaya transparansi aman
              var png = it.kind === "png";
              return encode(bmp, png ? "png" : "jpg", 0.92, 1).then(function (blob) {
                return blob.arrayBuffer().then(function (buf) {
                  return png ? out.embedPng(buf) : out.embedJpg(buf);
                });
              }).then(function (img) {
                var iw = img.width, ih = img.height, pw, ph, x, y, w, h;
                if (o.page === "a4") {
                  var land = iw > ih;
                  pw = land ? A4.h : A4.w; ph = land ? A4.w : A4.h;
                  var r = Math.min((pw - 2 * A4.m) / iw, (ph - 2 * A4.m) / ih);
                  w = iw * r; h = ih * r; x = (pw - w) / 2; y = (ph - h) / 2;
                } else {
                  pw = w = iw * 0.75; ph = h = ih * 0.75; x = 0; y = 0;
                }
                var pg = out.addPage([pw, ph]);
                pg.drawImage(img, { x: x, y: y, width: w, height: h });
                ctx.progress((k + 1) / (queue.length + 1));
              });
            });
          });
        });
        return chain.then(function () { return pdfBlob(out); }).then(function (b) {
          return { blob: b, name: "gambar.pdf", note: queue.length + " gambar jadi PDF " + queue.length + " halaman." };
        });
      });
    }
  };

  // ---------- audio (ffmpeg.wasm) ----------
  var ffState = { ff: null, loading: null, onProgress: null };
  function getFFmpeg(notify) {
    if (ffState.ff) return Promise.resolve(ffState.ff);
    if (ffState.loading) return ffState.loading;
    notify(t("loadingEngine"));
    ffState.loading = loadScript(APP_ROOT + "vendor/ffmpeg-util.js")
      .then(function () { return loadScript(APP_ROOT + "vendor/ffmpeg.js"); })
      .then(function () {
        var raw = CFG.ffmpegCoreBase || "";
        var base = raw.indexOf("./") === 0 ? new URL(raw.slice(2), APP_ROOT).href.replace(/\/$/, "") : raw.replace(/\/$/, "");
        return Promise.all([
          window.FFmpegUtil.toBlobURL(base + "/ffmpeg-core.js", "text/javascript"),
          window.FFmpegUtil.toBlobURL(base + "/ffmpeg-core.wasm", "application/wasm")
        ]);
      })
      .then(function (urls) {
        var ff = new window.FFmpegWASM.FFmpeg();
        ff.on("progress", function (e) { if (ffState.onProgress) ffState.onProgress(Math.min(1, Math.max(0, e.progress))); });
        return ff.load({ coreURL: urls[0], wasmURL: urls[1] }).then(function () { ffState.ff = ff; return ff; });
      })
      .catch(function (e) { ffState.loading = null; console.error(e); throw KError(t("ffmpegLoad")); });
    return ffState.loading;
  }
  function audioDuration(file) {
    return new Promise(function (res) {
      var a = new Audio(), url = URL.createObjectURL(file), done = false;
      function fin(v) { if (done) return; done = true; URL.revokeObjectURL(url); res(v); }
      a.preload = "metadata";
      a.onloadedmetadata = function () { fin(isFinite(a.duration) ? a.duration : 0); };
      a.onerror = function () { fin(0); };
      setTimeout(function () { fin(0); }, 4000);
      a.src = url;
    });
  }
  var AUDIO = {
    mp3: { codec: "libmp3lame", mime: "audio/mpeg", br: true },
    wav: { codec: "pcm_s16le", mime: "audio/wav", br: false },
    m4a: { codec: "aac", mime: "audio/mp4", br: true },
    ogg: { codec: "libvorbis", mime: "audio/ogg", br: true },
    flac: { codec: "flac", mime: "audio/flac", br: false }
  };
  function audioConvert(item, o, ctx) {
    var spec = AUDIO[o.format];
    return audioDuration(item.file).then(function (d) {
      if (d > 600) throw KError(t("audioTooLong", { min: Math.round(d / 60) }));
      return getFFmpeg(ctx.note);
    }).then(function (ff) {
      ctx.note("");
      ctx.setCancel(function () { ff.terminate(); ffState.ff = null; ffState.loading = null; });
      ffState.onProgress = ctx.progress;
      var inName = "in." + (extOf(item.file.name) || "bin"), outName = "out." + o.format;
      return item.file.arrayBuffer().then(function (buf) {
        return ff.writeFile(inName, new Uint8Array(buf));
      }).then(function () {
        var args = ["-i", inName];
        if (o.ts > 0) args.push("-ss", String(o.ts));
        if (o.te > 0) args.push("-to", String(o.te));
        args.push("-vn", "-c:a", spec.codec);
        if (spec.br) args.push("-b:a", o.bitrate + "k");
        args.push(outName);
        return ff.exec(args);
      }).then(function (code) {
        if (code !== 0) throw KError(t("audioFail"));
        return ff.readFile(outName);
      }).then(function (data) {
        ff.deleteFile(inName).catch(function () {});
        ff.deleteFile(outName).catch(function () {});
        if (!data || !data.length) throw KError(t("audioFail"));
        return { blob: new Blob([data], { type: spec.mime }), name: baseName(item.file.name) + "." + o.format };
      });
    }).finally(function () { ffState.onProgress = null; });
  }

  // ---------- dokumen & presentasi di browser (DOCX/PPTX ke ODT, ODP, MD, TXT) ----------
  function xmlUnesc(s) {
    return String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  }
  function escXml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  }
  function loadJSZip() { return window.JSZip ? Promise.resolve() : loadScript(APP_ROOT + "vendor/jszip.min.js"); }
  function readZip(file, label) {
    return loadJSZip().then(function () { return window.JSZip.loadAsync(file); }).catch(function () {
      throw KError("Gagal membaca " + label + ". Pastikan file tidak terproteksi password.");
    });
  }
  // Paragraf DOCX: judul (Heading/Title) dan daftar (ListParagraph) dikenali dari gaya.
  function docxParas(zip) {
    var entry = zip.file("word/document.xml");
    if (!entry) throw KError("File ini bukan DOCX yang valid.");
    return entry.async("string").then(function (xml) {
      var out = [];
      xml.split(/<\/w:p>/).forEach(function (p) {
        var raw = (p.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || []).map(function (x) { return x.replace(/<[^>]+>/g, ""); }).join("");
        var text = xmlUnesc(raw);
        if (!text.trim()) return;
        var st = /w:pStyle w:val="([^"]+)"/.exec(p), style = st ? st[1] : "";
        var head = /^Heading(\d)$/i.exec(style);
        out.push({
          text: text,
          level: head ? Math.min(parseInt(head[1], 10), 6) : /^(Title|Judul)$/i.test(style) ? 1 : 0,
          list: /ListParagraph/i.test(style)
        });
      });
      return out;
    });
  }
  // Teks tiap slide PPTX: [[teks, teks, ...], ...] berurutan sesuai nomor slide.
  function pptxSlides(zip) {
    var names = Object.keys(zip.files).filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/i.test(n); })
      .sort(function (a, b) { return (parseInt(a.replace(/\D+/g, ""), 10) || 0) - (parseInt(b.replace(/\D+/g, ""), 10) || 0); });
    if (!names.length) throw KError("File ini bukan PPTX yang valid.");
    return Promise.all(names.map(function (n) { return zip.file(n).async("string"); })).then(function (xmls) {
      return xmls.map(function (xml) {
        var texts = [], re = /<a:t>([\s\S]*?)<\/a:t>/g, m;
        while ((m = re.exec(xml))) { var t = xmlUnesc(m[1]).trim(); if (t) texts.push(t); }
        return texts;
      });
    });
  }
  // Penulis ODF sederhana: mimetype dulu dan tanpa kompresi, lalu content.xml dan styles.xml.
  var NS_OFFICE = "urn:oasis:names:tc:opendocument:xmlns:office:1.0", NS_TEXT = "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
    NS_STYLE = "urn:oasis:names:tc:opendocument:xmlns:style:1.0", NS_FO = "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
    NS_DRAW = "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0", NS_PRES = "urn:oasis:names:tc:opendocument:xmlns:presentation:1.0",
    NS_SVG = "urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0";
  function odfPack(mime, content, styles) {
    var zip = new window.JSZip();
    zip.file("mimetype", mime, { compression: "STORE" });
    zip.file("META-INF/manifest.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">\n' +
      '<manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="' + mime + '"/>\n' +
      '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>\n' +
      '<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>\n</manifest:manifest>');
    zip.file("content.xml", content);
    zip.file("styles.xml", styles);
    return zip.generateAsync({ type: "blob", mimeType: mime });
  }
  // paragraphs: [{ text, level }]; level 1..6 jadi judul, 0 jadi paragraf biasa.
  function buildOdt(paragraphs) {
    var body = paragraphs.map(function (p) {
      var text = escXml(p.text);
      return p.level ? '<text:h text:outline-level="' + p.level + '">' + text + "</text:h>" : "<text:p>" + text + "</text:p>";
    }).join("\n");
    var content = '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content xmlns:office="' + NS_OFFICE + '" xmlns:text="' + NS_TEXT + '" xmlns:style="' + NS_STYLE + '" xmlns:fo="' + NS_FO + '" office:version="1.2">\n<office:body><office:text>\n' + body + "\n</office:text></office:body></office:document-content>";
    var styles = '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-styles xmlns:office="' + NS_OFFICE + '" xmlns:style="' + NS_STYLE + '" xmlns:fo="' + NS_FO + '" office:version="1.2">\n<office:styles/><office:automatic-styles/><office:master-styles/>\n</office:document-styles>';
    return odfPack("application/vnd.oasis.opendocument.text", content, styles);
  }
  // slides: [{ title, lines: [] }]; satu halaman per slide, ukuran 16:9 dalam cm.
  function buildOdp(slides) {
    var W = 28, H = 15.75;
    var pages = slides.map(function (s, i) {
      var frames = [], y = 1.2;
      if (s.title) {
        frames.push('<draw:frame draw:name="Judul ' + (i + 1) + '" svg:x="1.5cm" svg:y="' + y + 'cm" svg:width="' + (W - 3) + 'cm" svg:height="2.6cm"><draw:text-box><text:p>' + escXml(s.title) + "</text:p></draw:text-box></draw:frame>");
        y += 3.2;
      }
      var lines = (s.lines || []).filter(function (l) { return l && l.trim(); });
      if (lines.length) {
        var paras = lines.map(function (l) { return "<text:p>" + escXml(l) + "</text:p>"; }).join("");
        frames.push('<draw:frame draw:name="Isi ' + (i + 1) + '" svg:x="1.5cm" svg:y="' + y + 'cm" svg:width="' + (W - 3) + 'cm" svg:height="' + Math.max(H - y - 1, 3) + 'cm"><draw:text-box>' + paras + "</draw:text-box></draw:frame>");
      }
      return '<draw:page draw:name="Slide ' + (i + 1) + '" draw:master-page-name="Default" draw:style-name="dp1">' + frames.join("") + "</draw:page>";
    }).join("\n");
    var content = '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content xmlns:office="' + NS_OFFICE + '" xmlns:text="' + NS_TEXT + '" xmlns:style="' + NS_STYLE + '" xmlns:fo="' + NS_FO + '" xmlns:draw="' + NS_DRAW + '" xmlns:presentation="' + NS_PRES + '" xmlns:svg="' + NS_SVG + '" office:version="1.2">\n' +
      '<office:automatic-styles><style:style style:name="dp1" style:family="drawing-page"/></office:automatic-styles>\n<office:body><office:presentation>\n' + pages + "\n</office:presentation></office:body></office:document-content>";
    var styles = '<?xml version="1.0" encoding="UTF-8"?>\n<office:document-styles xmlns:office="' + NS_OFFICE + '" xmlns:style="' + NS_STYLE + '" xmlns:fo="' + NS_FO + '" xmlns:draw="' + NS_DRAW + '" xmlns:presentation="' + NS_PRES + '" xmlns:svg="' + NS_SVG + '" office:version="1.2">\n' +
      '<office:automatic-styles><style:page-layout style:name="PM1"><style:page-layout-properties fo:page-width="' + W + 'cm" fo:page-height="' + H + 'cm"/></style:page-layout></office:automatic-styles>\n' +
      '<office:master-styles><style:master-page style:name="Default" style:page-layout-name="PM1"/></office:master-styles>\n</office:document-styles>';
    return odfPack("application/vnd.oasis.opendocument.presentation", content, styles);
  }
  var docOps = {
    "docx-odt": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "DOCX").then(docxParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        ctx.progress(0.7);
        return buildOdt(paras.map(function (p) { return { text: p.text, level: p.level }; }));
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".odt", note: "Teks dan judul disalin. Gambar, tabel bergaya, dan tata letak tidak disalin." };
      });
    },
    "docx-md": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "DOCX").then(docxParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        var md = paras.map(function (p) {
          if (p.level) return "#".repeat(p.level) + " " + p.text;
          if (p.list) return "- " + p.text;
          return p.text;
        }).join("\n");
        ctx.progress(1);
        return { blob: new Blob([md], { type: "text/markdown" }), name: base + ".md", note: paras.length + " paragraf diambil. Gambar, header, dan footer tidak disalin." };
      });
    },
    "pptx-odp": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "PPTX").then(pptxSlides).then(function (slides) {
        ctx.progress(0.7);
        return buildOdp(slides.map(function (texts) { return { title: texts[0] || "", lines: texts.slice(1) }; })).then(function (blob) {
          ctx.progress(1);
          return { blob: blob, name: base + ".odp", note: slides.length + " slide disalin. Gambar, animasi, dan catatan presenter tidak disalin." };
        });
      });
    },
    "pptx-txt": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "PPTX").then(pptxSlides).then(function (slides) {
        var parts = [];
        slides.forEach(function (texts, i) { if (texts.length) parts.push("Slide " + (i + 1) + ":\n" + texts.join("\n")); });
        ctx.progress(1);
        return { blob: new Blob([parts.join("\n\n")], { type: "text/plain" }), name: base + ".txt", note: slides.length + " slide diambil. Gambar dan animasi tidak disalin." };
      });
    }
  };

  // ---------- server ----------
  function serverJob(item, o, ctx, cfg) {
    return new Promise(function (resolve, reject) {
      var api = CFG.apiBase.replace(/\/$/, "");
      var xhr = new XMLHttpRequest(), aborted = false, jobId = null, timer = null;
      ctx.setCancel(function () {
        aborted = true; clearTimeout(timer); xhr.abort();
        if (jobId) fetch(api + "/api/jobs/" + jobId, { method: "DELETE" }).catch(function () {});
        reject(KError(t("cancelled")));
      });
      var fd = new FormData();
      fd.append("type", cfg.job);
      fd.append("options", JSON.stringify(o.server || {}));
      fd.append("file", item.file, item.file.name);
      xhr.open("POST", api + "/api/jobs");
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) ctx.progress(0.4 * e.loaded / e.total); };
      xhr.upload.onload = function () { ctx.note(t("queued")); };
      xhr.onerror = function () { reject(KError(t("serverDown"))); };
      xhr.onload = function () {
        var body = {}; try { body = JSON.parse(xhr.responseText); } catch (e) {}
        if (xhr.status === 429) return reject(KError(t("rateLimit")));
        if (xhr.status >= 400) return reject(KError(body.error || body.detail || t("serverDown")));
        jobId = body.job_id;
        var started = Date.now();
        (function poll() {
          if (aborted) return;
          fetch(api + "/api/jobs/" + jobId).then(function (r) { return r.json(); }).then(function (j) {
            if (aborted) return;
            if (j.status === "failed") return reject(KError(j.error || j.error_message || t("generic")));
            if (j.status === "done") {
              return fetch(api + "/api/jobs/" + jobId + "/download").then(function (r) {
                if (!r.ok) throw KError(t("serverDown"));
                return r.blob();
              }).then(function (blob) {
                var name = baseName(item.file.name) + (/^compress_/.test(cfg.job) ? "-kompres" : "") + "." + cfg.out;
                var out = { blob: blob, name: name, compare: !!cfg.compare };
                if (cfg.compare && blob.size >= item.file.size) { out.blob = item.file; out.name = item.file.name; out.note = t("alreadySmall"); }
                resolve(out);
              }).catch(reject);
            }
            ctx.note(j.status === "processing" ? t("processing") : t("queued"));
            ctx.progress(0.4 + Math.min(0.55, (Date.now() - started) / 200000));
            if (Date.now() - started > 240000) return reject(KError(t("serverTimeout")));
            timer = setTimeout(poll, 1000);
          }).catch(function (e) { reject(e && e.user ? e : KError(t("serverDown"))); });
        })();
      };
      xhr.send(fd);
    });
  }

  // ---------- halaman tool ----------
  function initTool() {
    var root = $("#tool[data-op]");
    if (!root) return;
    var cfg = {
      op: root.dataset.op, slug: root.dataset.slug, accept: root.dataset.accept, job: root.dataset.job, out: root.dataset.out,
      compare: !!root.dataset.compare || root.dataset.op === "image-compress", soon: !!root.dataset.soon,
      batch: !!batchOps[root.dataset.op], min: root.dataset.min ? +root.dataset.min : 1,
      maxMB: root.dataset.maxMb ? +root.dataset.maxMb : (root.dataset.op.indexOf("audio") === 0 ? 50 : 20)
    };
    var MAX_FILES = 10;
    var allowed = allowedKinds(cfg.accept);
    var items = [], seq = 0, running = false, cancelled = false, cancelFn = null;
    var els = {
      drop: $("#drop"), input: $("#file"), list: $("#files"), go: $("#go"), cancel: $("#cancel"),
      zip: $("#zip"), sum: $("#sum"), alert: $("#alert"), alertText: $("#alert-text"), opts: $("#opts")
    };

    if (cfg.soon) { els.input.disabled = true; els.drop.style.opacity = ".5"; els.drop.style.pointerEvents = "none"; return; }

    function showAlert(msg) { els.alert.hidden = !msg; els.alertText.textContent = msg || ""; }

    function readOpts() {
      function v(id) { var e = $(id); return e ? e.value : ""; }
      var fmt = v("#o-format");
      var bitrate = ($("input[name=bitrate]:checked") || {}).value;
      var level = ($("input[name=level]:checked") || {}).value;
      var q = +v("#o-quality") || 80;
      return {
        format: fmt, quality: q, bitrate: +bitrate || 192,
        targetKB: +v("#o-target") || 0, w: +v("#o-w") || 0, h: +v("#o-h") || 0,
        ts: +v("#o-ts") || 0, te: +v("#o-te") || 0,
        splitMode: (($("input[name=splitmode]:checked") || {}).value) || "range", pages: v("#o-pages"), page: v("#o-page"),
        scale: +(($("input[name=upscale]:checked") || {}).value) || 2,
        server: level ? { level: level } : {}
      };
    }

    function render() {
      els.list.innerHTML = "";
      items.forEach(function (it) {
        var li = document.createElement("li");
        li.className = "file"; li.dataset.state = it.state; li.id = "f" + it.id;
        var name = document.createElement("span"); name.className = "name"; name.textContent = it.file.name; name.title = it.file.name;
        var state = document.createElement("span"); state.className = "state"; state.textContent = t(it.state === "idle" ? "ready" : it.state);
        if (it.state === "done" && it.result && cfg.compare && it.result.blob !== it.file && it.file.size > 0) {
          var pct = Math.round((1 - it.result.blob.size / it.file.size) * 100);
          state.textContent = (pct >= 0 ? "\u2212" : "+") + Math.abs(pct) + "%";
          state.className = "state delta " + (pct >= 0 ? "down" : "up");
          state.title = pct >= 0 ? t("saved", { p: pct }) : t("bigger", { p: -pct });
        }
        var acts = document.createElement("span"); acts.className = "acts";
        if (it.state === "done" && it.result) {
          var a = document.createElement("a"); a.className = "dl"; a.textContent = t("download");
          a.href = it.url; a.download = it.result.name; acts.appendChild(a);
        }
        if (cfg.batch && !running && !it.synthetic && items.filter(function (x) { return !x.synthetic; }).length > 1) {
          [["up", "\u2191", "moveUp"], ["down", "\u2193", "moveDown"]].forEach(function (d) {
            var mb = document.createElement("button"); mb.type = "button"; mb.className = "rm mv"; mb.textContent = d[1];
            mb.setAttribute("aria-label", t(d[2]) + " " + it.file.name);
            mb.onclick = function () { moveItem(it.id, d[0] === "up" ? -1 : 1); }; acts.appendChild(mb);
          });
        }
        if (!running) {
          var rm = document.createElement("button"); rm.type = "button"; rm.className = "rm"; rm.textContent = t("remove");
          rm.setAttribute("aria-label", t("remove") + " " + it.file.name);
          rm.onclick = function () { removeItem(it.id); }; acts.appendChild(rm);
        }
        var meta = document.createElement("span"); meta.className = "meta";
        meta.textContent = fmtSize(it.file.size) + (it.result ? " → " + fmtSize(it.result.blob.size) : "");
        var bar = document.createElement("div"); bar.className = "bar"; bar.innerHTML = "<i></i>";
        li.appendChild(name); li.appendChild(state); li.appendChild(acts);
        li.appendChild(meta);
        li.appendChild(bar);
        var m = it.note || it.error;
        if (m) { var p = document.createElement("p"); p.className = "msg" + (it.error ? "" : " ok"); p.textContent = m; li.appendChild(p); }
        els.list.appendChild(li);
      });
      var pending = items.some(function (i) { return i.state === "idle" || i.state === "error"; });
      els.go.disabled = running || !pending;
      els.go.hidden = running;
      els.cancel.hidden = !running;
      var doneCount = items.filter(function (i) { return i.state === "done"; }).length;
      els.zip.hidden = running || doneCount < 2;
      summary();
    }

    function summary() {
      var done = items.filter(function (i) { return i.state === "done" && i.result; });
      if (!done.length) { els.sum.hidden = true; return; }
      var before = 0, after = 0;
      done.forEach(function (i) { before += i.file.size; after += i.result.blob.size; });
      var txt = t("sumDone", { n: done.length });
      if (cfg.compare && before > 0) {
        var p = Math.round((1 - after / before) * 100);
        txt = t("sumSaved", { before: fmtSize(before), after: fmtSize(after), p: Math.max(p, 0) });
      }
      els.sum.textContent = txt; els.sum.hidden = false;
    }

    function setProgress(it, f) {
      var bar = $("#f" + it.id + " .bar i");
      if (bar) bar.style.width = Math.round(f * 100) + "%";
    }
    function setNote(it, msg) {
      it.note = msg; var li = $("#f" + it.id); if (!li) return;
      var p = $(".msg", li);
      if (!msg) { if (p && !it.error) p.remove(); return; }
      if (!p) { p = document.createElement("p"); p.className = "msg ok"; li.appendChild(p); }
      p.textContent = msg;
    }

    function removeItem(id) {
      items = items.filter(function (i) { if (i.id === id && i.url) URL.revokeObjectURL(i.url); return i.id !== id; });
      if (cfg.batch) resetDone(); else render();
    }
    function moveItem(id, dir) {
      var src = items.filter(function (x) { return !x.synthetic; });
      var a = src.findIndex(function (x) { return x.id === id; }), b = a + dir;
      if (a < 0 || b < 0 || b >= src.length) return;
      var tmp = src[a]; src[a] = src[b]; src[b] = tmp;
      items = src.concat(items.filter(function (x) { return x.synthetic; }));
      if (cfg.batch) resetDone(); else render();
    }
    function resetDone() {
      if (running) return;
      items = items.filter(function (i) { if (i.synthetic && i.url) URL.revokeObjectURL(i.url); return !i.synthetic; });
      items.forEach(function (i) {
        if (i.state === "done") { if (i.url) URL.revokeObjectURL(i.url); i.state = "idle"; i.result = null; i.url = null; i.note = ""; }
      });
      render();
    }

    function addFiles(fileList) {
      showAlert("");
      if (cfg.batch) resetDone();
      var arr = Array.prototype.slice.call(fileList), notes = [];
      var room = MAX_FILES - items.length;
      if (arr.length > room) { notes.push(t("tooMany", { n: MAX_FILES })); arr = arr.slice(0, Math.max(room, 0)); }
      var jobs = arr.map(function (f) {
        return sniff(f).then(function (kind) {
          var it = { id: ++seq, file: f, kind: kind, state: "idle", note: "", error: "" };
          var err = "";
          if (f.size > cfg.maxMB * 1048576) err = t("tooBig", { size: fmtSize(f.size), max: cfg.maxMB + " MB" });
          else if (!kind) err = t("unknownType");
          else if (!allowed[kind]) err = t("wrongType", { types: cfg.accept.replace(/\./g, "").toUpperCase().split(",").join(", "), got: KIND_LABEL[kind] || kind });
          else if (kind === "zip" && !cfg.accept.split(",").some(function (e) { return e === "." + extOf(f.name); })) err = t("wrongType", { types: cfg.accept.replace(/\./g, "").toUpperCase(), got: extOf(f.name).toUpperCase() });
          else if (kind === "ole") err = "File terproteksi password atau memakai format lama. Simpan ulang sebagai DOCX/PPTX/XLSX tanpa password.";
          if (err) { it.state = "error"; it.error = err; it.invalid = true; }
          return it;
        });
      });
      Promise.all(jobs).then(function (news) {
        items = items.concat(news);
        if (notes.length) showAlert(notes.join(" "));
        render();
      });
    }

    // drop & pilih
    els.input.addEventListener("change", function () { addFiles(els.input.files); els.input.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) {
      els.drop.addEventListener(ev, function (e) { e.preventDefault(); els.drop.classList.add("over"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      els.drop.addEventListener(ev, function (e) { e.preventDefault(); els.drop.classList.remove("over"); });
    });
    els.drop.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
    ["dragover", "drop"].forEach(function (ev) { window.addEventListener(ev, function (e) { e.preventDefault(); }); });

    // tempel (Ctrl+V)
    document.addEventListener("paste", function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || running) return;
      var files = e.clipboardData && e.clipboardData.files;
      if (files && files.length) { e.preventDefault(); addFiles(files); }
    });

    // opsi
    var q = $("#o-quality"), qv = $("#o-quality-v");
    if (q) q.addEventListener("input", function () { qv.textContent = q.value; });
    function syncOpts() {
      var fmt = $("#o-format") ? $("#o-format").value : "";
      var fq = $("#f-quality"); if (fq && (cfg.op === "image-convert" || cfg.op === "image-resize" || cfg.op === "image-upscale")) fq.hidden = fmt === "png";
      var fb = $("#f-bitrate"); if (fb && AUDIO[fmt]) fb.hidden = !AUDIO[fmt].br;
      var fp = $("#f-pages"), sm = $("input[name=splitmode]:checked"); if (fp && sm) fp.hidden = sm.value === "all";
    }
    els.opts.addEventListener("input", function () { syncOpts(); resetDone(); });
    syncOpts();

    // jalankan
    function runItem(it, o) {
      var ctx = {
        progress: function (f) { setProgress(it, f); },
        note: function (m) { setNote(it, m); },
        setCancel: function (fn) { cancelFn = fn; }
      };
      if (imageOps[cfg.op]) return imageOps[cfg.op](it, o, ctx);
      if (pdfOps[cfg.op]) return pdfOps[cfg.op](it, o, ctx);
      if (docOps[cfg.op]) return docOps[cfg.op](it, o, ctx);
      if (cfg.op === "audio-convert") return audioConvert(it, o, ctx);
      if (cfg.op === "server") return serverJob(it, o, ctx, cfg);
      return Promise.reject(KError("Tool tidak dikenal."));
    }

    function runBatch(queue, o) {
      if (queue.length < cfg.min) { showAlert(t("needMin", { n: cfg.min })); return; }
      running = true; cancelled = false; showAlert("");
      var toolType = cfg.op === "server" ? cfg.job : (cfg.slug || cfg.op);
      var check = window.konvertinCheckUsage ? window.konvertinCheckUsage(toolType, 1) : Promise.resolve();
      check.then(function () {
        queue.forEach(function (i) { i.state = "working"; i.error = ""; i.note = ""; });
        render();
        var ctx = {
          progress: function (f) { queue.forEach(function (i) { setProgress(i, f); }); },
          note: function () {},
          setCancel: function (fn) { cancelFn = fn; }
        };
        return batchOps[cfg.op](queue, o, ctx);
      }).then(function (r) {
        queue.forEach(function (i) { i.state = "done"; });
        var addResult = function () {
          items.push({ id: ++seq, file: { name: r.name, size: r.blob.size }, kind: "", state: "done", result: r, url: URL.createObjectURL(r.blob), note: r.note || "", error: "", synthetic: true });
        };
        if (cfg.op !== "server" && window.konvertinRecordHistory) {
          return window.konvertinRecordHistory(toolType).catch(function (e) { showAlert(e.message); }).then(addResult);
        }
        addResult();
      }).catch(function (e) {
        queue.forEach(function (i) { if (i.state === "working") i.state = "idle"; });
        showAlert(e && e.message ? e.message : t("generic"));
        if (!(e && e.user)) console.error(e);
      }).then(function () { cancelFn = null; running = false; render(); });
    }

    els.go.addEventListener("click", function () {
      var o = readOpts();
      var queue = items.filter(function (i) { return i.state === "idle" || (i.state === "error" && !i.invalid); });
      if (!queue.length) return;
      if (cfg.batch) { runBatch(queue, o); return; }
      running = true; cancelled = false; showAlert("");
      var toolType = cfg.op === "server" ? cfg.job : (cfg.slug || cfg.op);
      var check = window.konvertinCheckUsage ? window.konvertinCheckUsage(toolType, queue.length) : Promise.resolve();
      check.then(function () {
        queue.forEach(function (i) { i.state = "idle"; i.error = ""; });
        render();
        var chain = Promise.resolve();
        queue.forEach(function (it) {
          chain = chain.then(function () {
            if (cancelled) { it.note = t("cancelled"); return; }
            it.state = "working"; it.note = ""; render();
            return runItem(it, o).then(function (r) {
              it.result = r; it.url = URL.createObjectURL(r.blob); it.state = "done";
              it.note = r.note || "";
              if (cfg.op !== "server" && window.konvertinRecordHistory) {
                return window.konvertinRecordHistory(toolType).catch(function (e) { showAlert(e.message); });
              }
            }).catch(function (e) {
              it.state = "error";
              it.error = cancelled ? t("cancelled") : (e && e.message) ? e.message : t("generic");
              if (!(e && e.user)) console.error(e);
            }).then(function () { cancelFn = null; render(); });
          });
        });
        return chain;
      }).catch(function (e) {
        if (!(e && e.user)) console.error(e);
        showAlert(e && e.message ? e.message : t("generic"));
      }).then(function () { running = false; render(); });
    });

    els.cancel.addEventListener("click", function () {
      cancelled = true;
      if (cancelFn) cancelFn();
    });

    els.zip.addEventListener("click", function () {
      var done = items.filter(function (i) { return i.state === "done" && i.result; });
      var lib = window.JSZip ? Promise.resolve() : loadScript(APP_ROOT + "vendor/jszip.min.js");
      lib.then(function () {
        var zip = new window.JSZip(), used = {};
        done.forEach(function (i) {
          var n = i.result.name;
          if (used[n]) { var e = extOf(n); n = baseName(n) + "-" + (++used[i.result.name]) + (e ? "." + e : ""); } else used[n] = 1;
          zip.file(n, i.result.blob);
        });
        return zip.generateAsync({ type: "blob" });
      }).then(function (blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = t("zipName");
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      }).catch(function () { showAlert("ZIP gagal dibuat. Unduh file satu per satu."); });
    });

    render();
  }


  initHome();
  initTool();
})();
