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
      videoTooLong: "Video berdurasi {min} menit. Batas gratis 10 menit.",
      videoFail: "Video tidak bisa diproses. File mungkin rusak atau memakai codec yang belum didukung.",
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
      didYouMean: "Mungkin maksudmu:",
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
  // Premium (Supabase) menambah class ini ke body. Tanpa class ini, batas gratis berlaku.
  function paidPlan() { return document.body.classList.contains("premium-active"); }

  // ---------- beranda: cari tool ----------
  // Jarak ketik: sisip, hapus, ganti, atau tukar dua huruf bersebelahan.
  function typoDistance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  // Ganti tiap kata yang salah ketik dengan kata terdekat dari teks tool. "" kalau tidak ada saran.
  function suggestQuery(query, vocab) {
    var changed = false;
    var words = query.split(/\s+/).map(function (word) {
      if (word.length < 3 || vocab[word]) return word;
      var best = word, bestDist = word.length >= 6 ? 3 : 2, bestCount = 0;
      Object.keys(vocab).forEach(function (cand) {
        if (Math.abs(cand.length - word.length) >= bestDist + 1) return;
        var dist = typoDistance(word, cand);
        // jarak sama: dahulukan huruf awal yang cocok, lalu kata yang paling sering dipakai
        var score = vocab[cand] + (cand[0] === word[0] ? 100000 : 0);
        if (dist < bestDist || (best !== word && dist === bestDist && score > bestCount)) {
          best = cand; bestDist = dist; bestCount = score;
        }
      });
      if (best !== word) changed = true;
      return best;
    });
    return changed ? words.join(" ") : "";
  }
  // File yang ditaruh di beranda dititipkan sebentar di IndexedDB perangkat, lalu diambil halaman tool.
  function handoff(mode, run) {
    return new Promise(function (resolve, reject) {
      var open = indexedDB.open("konvertin-handoff", 1);
      open.onupgradeneeded = function () { open.result.createObjectStore("files"); };
      open.onerror = function () { reject(open.error); };
      open.onsuccess = function () {
        var db = open.result, tx = db.transaction("files", mode), req = run(tx.objectStore("files"));
        tx.oncomplete = function () { db.close(); resolve(req && req.result); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      };
    });
  }
  function initHeroDrop() {
    var box = $("#hero-drop"), input = $("#hero-file"), out = $("#hero-matches");
    if (!box || !input || !out) return;
    box.hidden = false;
    var zone = $(".hero-drop-zone", box);
    function show(list) {
      var files = Array.prototype.slice.call(list, 0, 10);
      if (!files.length) return;
      var ext = "." + extOf(files[0].name);
      var found = $$("#tool li[data-accept]").filter(function (li) {
        return li.getAttribute("data-accept").split(",").indexOf(ext) !== -1 && $("a", li);
      });
      out.textContent = "";
      var note = document.createElement("p");
      note.textContent = found.length
        ? files[0].name + (files.length > 1 ? " (+" + (files.length - 1) + " file)" : "") + ": pilih tool"
        : "Belum ada tool untuk " + files[0].name + ". Coba cari di daftar tool.";
      out.appendChild(note);
      found.slice(0, 8).forEach(function (li) {
        var link = $("a", li), a = document.createElement("a");
        a.href = link.getAttribute("href"); a.textContent = $(".t", li).textContent;
        a.addEventListener("click", function (e) {
          if (e.ctrlKey || e.metaKey || e.shiftKey || !window.indexedDB) return;
          e.preventDefault();
          var slug = a.getAttribute("href").split("/")[1];
          var go = function () { location.href = a.href; };
          handoff("readwrite", function (s) { return s.put({ slug: slug, files: files, at: Date.now() }, "next"); }).then(go, go);
        });
        out.appendChild(a);
      });
      if (found.length > 8) {
        var all = document.createElement("a");
        all.href = "#tool"; all.textContent = "Lainnya (" + (found.length - 8) + ")";
        all.addEventListener("click", function () {
          var q = $("#q"); q.value = ext.slice(1); q.dispatchEvent(new Event("input"));
        });
        out.appendChild(all);
      }
    }
    input.addEventListener("change", function () { show(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("over"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("over"); });
    });
    zone.addEventListener("drop", function (e) { if (e.dataTransfer) show(e.dataTransfer.files); });
    // file yang meleset dari kotak tidak boleh membuka file itu di tab ini
    ["dragover", "drop"].forEach(function (ev) { window.addEventListener(ev, function (e) { e.preventDefault(); }); });
  }
  function initHome() {
    var q = $("#q");
    if (!q) return;
    var items = $$("[data-search]");
    var root = $("#tool"), tabs = $$(".cat-tab");
    // Tab kategori: satu kategori tampil per kali. Tanpa JS semua kategori tetap terlihat.
    function pickTab(id) {
      tabs.forEach(function (b) {
        var on = b.getAttribute("data-cat-tab") === id;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      $$(".cat").forEach(function (c) { c.classList.toggle("is-active", c.getAttribute("data-cat") === id); });
    }
    if (root && tabs.length) {
      pickTab(tabs[0].getAttribute("data-cat-tab"));
      root.classList.add("tabs-on");
      tabs.forEach(function (b) {
        b.addEventListener("click", function () {
          pickTab(b.getAttribute("data-cat-tab"));
          // daftar tool bisa jatuh di bawah layar (grid tile di desktop): gulir ke sana
          var list = $(".cat.is-active");
          if (list && list.getBoundingClientRect().top > window.innerHeight * 0.6) {
            var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            list.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
          }
        });
      });
    }
    // Daftar ringkas: audio/video dipilah per format hasil, kategori lain tampil 8 dulu.
    // Hanya menambah kelas; CSS mengabaikannya saat mencari.
    var LIMIT = 8;
    $$("#tool .cat").forEach(function (c) {
      var lis = $$("li[data-search]", c), chips = $$("[data-to-chip]", c);
      if (chips.length) {
        var pick = function (to) {
          chips.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-to-chip") === to ? "true" : "false"); });
          lis.forEach(function (li) {
            var v = li.getAttribute("data-to");
            li.classList.toggle("is-extra", !!v && v !== to);
          });
        };
        chips.forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-to-chip")); }); });
        pick(chips[0].getAttribute("data-to-chip"));
      } else if (lis.length > LIMIT + 2) {
        var open = false, more = document.createElement("button");
        more.type = "button"; more.className = "more-tools";
        var draw = function () {
          lis.forEach(function (li, i) { li.classList.toggle("is-extra", !open && i >= LIMIT); });
          more.textContent = open ? "Tampilkan lebih sedikit" : "Lihat semua (" + lis.length + ")";
          more.setAttribute("aria-expanded", open ? "true" : "false");
        };
        more.addEventListener("click", function () { open = !open; draw(); });
        c.appendChild(more);
        draw();
      }
    });
    var vocab = Object.create(null);
    items.forEach(function (li) {
      li.getAttribute("data-search").split(/[^a-z0-9]+/).forEach(function (w) {
        if (w.length > 1) vocab[w] = (vocab[w] || 0) + 1;
      });
    });
    // Cocok kalau frasa utuh ada. Kalau tidak ada satu pun, cukup semua katanya ada (urutan bebas).
    function matcher(v) {
      var phrase = function (text) { return text.indexOf(v) !== -1; };
      if (!v || items.some(function (li) { return phrase(li.getAttribute("data-search")); })) return phrase;
      var words = v.split(/\s+/);
      return function (text) { return words.every(function (w) { return text.indexOf(w) !== -1; }); };
    }
    var empty = $("#empty"), suggestion = null;
    function showSuggestion(text) {
      if (suggestion) { suggestion.remove(); suggestion = null; }
      if (!text) return;
      suggestion = document.createElement("span");
      suggestion.className = "search-suggest";
      suggestion.appendChild(document.createTextNode(t("didYouMean") + " "));
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.addEventListener("click", function () { q.value = text; run(); q.focus(); });
      suggestion.appendChild(button);
      suggestion.appendChild(document.createTextNode("?"));
      empty.appendChild(suggestion);
    }
    function run() {
      var v = q.value.trim().toLowerCase(), shown = 0;
      var match = matcher(v);
      if (root) root.classList.toggle("searching", !!v);
      items.forEach(function (li) {
        var m = !v || match(li.getAttribute("data-search"));
        li.style.display = m ? "" : "none";
        if (m) shown++;
      });
      $$(".cat").forEach(function (c) {
        var any = $$("[data-search]", c).some(function (li) { return li.style.display !== "none"; });
        c.style.display = any ? "" : "none";
      });
      empty.style.display = shown ? "none" : "block";
      var fixed = shown ? "" : suggestQuery(v, vocab);
      // saran hanya ditampilkan kalau memang ada hasilnya
      if (fixed && !items.some(function (li) { return matcher(fixed)(li.getAttribute("data-search")); })) fixed = "";
      showSuggestion(fixed);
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
    // File teks dikenali dari ekstensi (tidak ada tanda tangan khusus).
    var TEXT_EXTS = { csv: 1, txt: 1, tsv: 1, json: 1, jsonl: 1, ndjson: 1, xml: 1, html: 1, htm: 1, md: 1, markdown: 1, srt: 1, vtt: 1, ass: 1, ssa: 1, sbv: 1, yaml: 1, yml: 1, toml: 1, ini: 1, cfg: 1, env: 1, obj: 1, rtf: 1, gpx: 1, kml: 1, geojson: 1 };
    if (TEXT_EXTS[extension]) return Promise.resolve(extension);
    // FB2 itu XML teks. Dikenali dari ekstensi, parser yang memastikan isinya benar.
    if (extension === "fb2") return Promise.resolve("fb2");
    // Opus dalam Ogg. Dikenali dari ekstensi, ffmpeg yang memastikan isinya.
    if (extension === "opus") return Promise.resolve("opus");
    // STL bisa biner, jadi dikenali dari ekstensi. Parser yang memastikan isinya benar.
    if (extension === "stl") return Promise.resolve("stl");
    // GLTF itu JSON teks. Dikenali dari ekstensi, parser yang memastikan isinya benar.
    if (extension === "gltf") return Promise.resolve("gltf");
    // SVG itu teks XML. Dikenali dari ekstensi. Decoder yang memastikan isinya benar.
    if (extension === "svg") return Promise.resolve("svg");
    // TAR tidak punya tanda di awal file. Dikenali dari ekstensi, parser yang memastikan checksum header.
    if (extension === "tar") return Promise.resolve("tar");
    return file.slice(0, 16).arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf);
      function at(i, str) { for (var k = 0; k < str.length; k++) if (b[i + k] !== str.charCodeAt(k)) return false; return true; }
      if (b[0] === 0x1f && b[1] === 0x8b) return "gz";
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
      if (b[0] === 0x89 && at(1, "PNG")) return "png";
      if (at(0, "BM")) return "bmp";
      // AIFF dan AIFC: FORM lalu AIFF atau AIFC
      if (at(0, "FORM") && (at(8, "AIFF") || at(8, "AIFC"))) return "aiff";
      if (at(0, "GIF8")) return "gif";
      if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return "ico";
      if (at(0, "RIFF") && at(8, "WEBP")) return "webp";
      if (at(0, "RIFF") && at(8, "WAVE")) return "wav";
      if (at(0, "RIFF") && at(8, "AVI ")) return "avi";
      if (at(0, "%PDF")) return "pdf";
      // GLB: header diawali "glTF"
      if (at(0, "glTF")) return "glb";
      if (at(0, "OggS")) return "ogg";
      if (at(0, "FLV")) return "flv";
      // ASF (WMV): GUID 3026B275
      if (b[0] === 0x30 && b[1] === 0x26 && b[2] === 0xb2 && b[3] === 0x75) return "wmv";
      // MPEG program stream (MPEG, MPG, VOB): 00 00 01 BA
      if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0xba) return "mpg";
      if (at(0, "fLaC")) return "flac";
      // AAC ADTS: sync 0xFFF1 atau 0xFFF9 (layer 00, jadi bukan MP3)
      if (b[0] === 0xff && (b[1] === 0xf1 || b[1] === 0xf9)) return "aac";
      if (at(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)) return "mp3";
      if (at(4, "ftyp")) {
        var brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
        if (brand === "avif" || brand === "avis") return "avif";
        if (/^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|heif)/.test(brand)) return "heic";
        // Video MP4, MOV, M4V, 3GP punya brand yang sama dengan M4A. Dibedakan dari ekstensi. Decoder yang memastikan isinya.
        if (["mp4", "mov", "m4v", "3gp"].indexOf(extension) >= 0) return extension;
        return "m4a"; // M4A, isom, dll
      }
      // Matroska dan WebM (EBML). Dibedakan dari ekstensi.
      if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return extension === "webm" ? "webm" : "mkv";
      if (b[0] === 0x50 && b[1] === 0x4b) return extension === "ods" || extension === "odt" || extension === "odp" || extension === "epub" ? extension : "zip"; // docx, pptx, xlsx, ods, ODF
      if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return "ole"; // terenkripsi atau format lama
      // MPEG-TS: paket diawali 0x47. Dikenali dari ekstensi, demuxer ffmpeg yang memastikan isinya.
      if (extension === "ts" && b[0] === 0x47) return "ts";
      return "";
    });
  }
  var KIND_LABEL = { jpg: "JPG", png: "PNG", webp: "WEBP", heic: "HEIC", wav: "WAV", pdf: "PDF", ogg: "OGG", flac: "FLAC", mp3: "MP3", aac: "AAC", m4a: "M4A", zip: "dokumen Office", ole: "dokumen lama atau terenkripsi", csv: "CSV", txt: "TXT", ods: "ODS", yaml: "YAML", yml: "YAML", toml: "TOML", ini: "INI", cfg: "INI", env: ".env", obj: "OBJ", stl: "STL", glb: "GLB", gltf: "GLTF",odt: "ODT", odp: "ODP", rtf: "RTF", bmp: "BMP", gif: "GIF", svg: "SVG", ico: "ICO", avif: "AVIF", gpx: "GPX", kml: "KML", geojson: "GeoJSON", gz: "GZIP", tar: "TAR", epub: "EPUB", fb2: "FB2", mp4: "MP4", mov: "MOV", m4v: "M4V", "3gp": "3GP", webm: "WEBM", mkv: "MKV", avi: "AVI", wmv: "WMV", flv: "FLV", mpg: "MPG", ts: "TS", aiff: "AIFF", opus: "Opus" };
  function allowedKinds(accept) {
    var out = {};
    accept.split(",").forEach(function (e) {
      e = e.replace(".", "");
      var map = { jpeg: "jpg", heif: "heic", docx: "zip", pptx: "zip", xlsx: "zip", aac: "aac", mpeg: "mpg", vob: "mpg", aif: "aiff" };
      out[map[e] || e] = true;
      if (e === "m4a" || e === "aac") { out.m4a = true; out.aac = true; }
      if (e === "m4a") out.mp4 = true; // audio M4A bisa dibungkus MP4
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
  // SVG tidak selalu bisa lewat createImageBitmap, jadi digambar lewat <img>.
  function decodeSvg(file) {
    return file.text().then(function (src) {
      var url = URL.createObjectURL(new Blob([src], { type: "image/svg+xml" }));
      return new Promise(function (res, rej) {
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(url);
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) {
            var vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(src);
            w = vb ? Math.round(+vb[1]) : 1024;
            h = vb ? Math.round(+vb[2]) : 1024;
          }
          var k = Math.min(1, 8192 / Math.max(w, h));
          w = Math.max(1, Math.round(w * k));
          h = Math.max(1, Math.round(h * k));
          var c = document.createElement("canvas");
          c.width = w; c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          res(c);
        };
        img.onerror = function () { URL.revokeObjectURL(url); rej(KError(t("imgDecode"))); };
        img.src = url;
      });
    });
  }
  function decodeImage(file, kind) {
    if (kind === "svg") return decodeSvg(file);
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
    "image-info": function (item, o, ctx) {
      return decodeImage(item.file, item.kind).then(function (bmp) {
        var lines = [
          "Nama file   : " + item.file.name,
          "Jenis       : " + (KIND_LABEL[item.kind] || item.file.type || "tidak dikenal"),
          "Dimensi     : " + bmp.width + " x " + bmp.height + " piksel",
          "Rasio       : " + (bmp.width / bmp.height).toFixed(3),
          "Ukuran file : " + fmtSize(item.file.size)
        ];
        if (bmp.close) bmp.close();
        ctx.progress(1);
        return textOut(item, "txt", lines.join("\n") + "\n", "text/plain;charset=utf-8", "Info gambar diambil dari file asli.");
      });
    },
    "strip-metadata": function (item, o, ctx) {
      var fmt = o.format === "png" ? "png" : o.format === "webp" ? "webp" : "jpg";
      return decodeImage(item.file, item.kind).then(function (bmp) {
        ctx.progress(0.5);
        return encode(bmp, fmt, o.quality / 100, 1).then(function (b) {
          ctx.progress(1);
          return {
            blob: b,
            name: baseName(item.file.name) + "-bersih." + fmt,
            note: "EXIF dihapus (" + fmtSize(item.file.size) + " → " + fmtSize(b.size) + "). Lokasi GPS dan info kamera tidak ikut tersimpan."
          };
        });
      });
    },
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
  // ---- kompres PDF di browser: gambar di dalam PDF diperkecil lalu ditulis ulang sebagai JPEG (meniru server) ----
  var PDF_LEVELS = { light: [80, 150], medium: [60, 120], max: [40, 90] }; // [kualitas JPEG, dpi target]
  var PDF_MAX_PIXELS = 30e6;
  function pdfNum(v) { return v && typeof v.asNumber === "function" ? v.asNumber() : NaN; }
  function pdfNameOf(v) { return v instanceof window.PDFLib.PDFName ? String(v).replace(/^\//, "") : ""; }
  function pdfResolve(ctxPdf, v) { return ctxPdf.lookup(v); }
  // Ruang warna gambar: "rgb", "gray", atau "" kalau tidak didukung (CMYK, Indexed, dll).
  function pdfColorKind(ctxPdf, cs) {
    var P = window.PDFLib;
    cs = pdfResolve(ctxPdf, cs);
    if (cs instanceof P.PDFArray && pdfNameOf(cs.get(0)) === "ICCBased") {
      var icc = pdfResolve(ctxPdf, cs.get(1));
      var n = icc && icc.dict ? pdfNum(pdfResolve(ctxPdf, icc.dict.get(P.PDFName.of("N")))) : NaN;
      return n === 3 ? "rgb" : n === 1 ? "gray" : "";
    }
    var name = pdfNameOf(cs);
    return name === "DeviceRGB" ? "rgb" : name === "DeviceGray" ? "gray" : "";
  }
  // Predictor PNG (Predictor 10-15) dibalik per baris. Dipakai untuk 8 bit per komponen.
  function pdfUnpredict(src, rowLen, bpp) {
    var rows = Math.floor(src.length / (rowLen + 1)), out = new Uint8Array(rows * rowLen);
    for (var y = 0; y < rows; y++) {
      var f = src[y * (rowLen + 1)], s = y * (rowLen + 1) + 1, o = y * rowLen;
      for (var x = 0; x < rowLen; x++) {
        var raw = src[s + x], a = x >= bpp ? out[o + x - bpp] : 0, b = y > 0 ? out[o - rowLen + x] : 0;
        var c = x >= bpp && y > 0 ? out[o - rowLen + x - bpp] : 0, v = raw;
        if (f === 1) v = raw + a;
        else if (f === 2) v = raw + b;
        else if (f === 3) v = raw + ((a + b) >> 1);
        else if (f === 4) {
          var p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
        out[o + x] = v & 255;
      }
    }
    return out;
  }
  // Gambar sumber jadi canvas. Gagal decode berarti null, dan gambar itu dibiarkan.
  function pdfDecodeImage(stream, info) {
    if (info.dct) {
      return createImageBitmap(new Blob([stream.contents], { type: "image/jpeg" })).catch(function () { return null; });
    }
    var raw = info.flate
      ? new Response(new Blob([stream.contents]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer().then(function (b) { return new Uint8Array(b); })
      : Promise.resolve(stream.contents);
    return raw.then(function (bytes) {
      var rowLen = info.w * info.comps;
      var samples = info.predictor >= 10 ? pdfUnpredict(bytes, rowLen, info.comps) : bytes;
      if (samples.length < rowLen * info.h) return null;
      var cv = document.createElement("canvas");
      cv.width = info.w; cv.height = info.h;
      var g = cv.getContext("2d"), img = g.createImageData(info.w, info.h), px = img.data;
      for (var i = 0, n = info.w * info.h; i < n; i++) {
        var si = i * info.comps, r = samples[si], gr = info.comps === 3 ? samples[si + 1] : r, bl = info.comps === 3 ? samples[si + 2] : r;
        px[i * 4] = r; px[i * 4 + 1] = gr; px[i * 4 + 2] = bl; px[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      return cv;
    }).catch(function () { return null; });
  }
  // Satu gambar: diturunkan ke dpi target, di-encode ulang JPEG, lalu diganti hanya kalau lebih kecil.
  function pdfRecodeImage(ctxPdf, stream, quality, dpi) {
    var P = window.PDFLib, d = stream.dict, K = function (k) { return P.PDFName.of(k); };
    if (d.get(K("SMask")) || d.get(K("Mask")) || d.get(K("Decode")) || d.get(K("ImageMask"))) return Promise.resolve();
    var w = pdfNum(pdfResolve(ctxPdf, d.get(K("Width")))), h = pdfNum(pdfResolve(ctxPdf, d.get(K("Height"))));
    if (!(w > 0 && h > 0) || w * h > PDF_MAX_PIXELS) return Promise.resolve();
    var filt = pdfResolve(ctxPdf, d.get(K("Filter")));
    if (filt instanceof P.PDFArray) filt = filt.size() === 1 ? pdfResolve(ctxPdf, filt.get(0)) : null;
    var fname = filt === undefined || filt === null ? "" : pdfNameOf(filt);
    if (fname !== "" && fname !== "FlateDecode" && fname !== "DCTDecode") return Promise.resolve();
    var dct = fname === "DCTDecode";
    var bpc = pdfNum(pdfResolve(ctxPdf, d.get(K("BitsPerComponent"))));
    if (!dct && bpc !== 8) return Promise.resolve();
    var kind = pdfColorKind(ctxPdf, d.get(K("ColorSpace")));
    if (!kind) return Promise.resolve();
    var parms = pdfResolve(ctxPdf, d.get(K("DecodeParms")));
    if (parms instanceof P.PDFArray) parms = parms.size() ? pdfResolve(ctxPdf, parms.get(0)) : null;
    var predictor = parms instanceof P.PDFDict ? pdfNum(pdfResolve(ctxPdf, parms.get(K("Predictor")))) : 1;
    if (predictor > 1 && predictor < 10) return Promise.resolve(); // predictor TIFF tidak didukung
    var comps = kind === "rgb" ? 3 : 1;
    var targetW = Math.round(w * dpi / 300);
    var tw = targetW < w ? targetW : w, th = tw < w ? Math.max(1, Math.round(h * tw / w)) : h;
    return pdfDecodeImage(stream, { w: w, h: h, comps: comps, dct: dct, flate: fname === "FlateDecode", predictor: predictor >= 10 ? predictor : 1 })
      .then(function (src) {
        if (!src) return null;
        var cv = document.createElement("canvas");
        cv.width = tw; cv.height = th;
        var g = cv.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, tw, th);
        g.drawImage(src, 0, 0, tw, th);
        return new Promise(function (res) { cv.toBlob(res, "image/jpeg", quality / 100); });
      }).then(function (blob) {
        return blob ? blob.arrayBuffer() : null;
      }).then(function (ab) {
        if (!ab) return;
        var bytes = new Uint8Array(ab);
        if (bytes.length >= stream.contents.length) return;
        stream.contents = bytes; // Length ditulis ulang otomatis saat disimpan
        d.set(K("Filter"), K("DCTDecode"));
        d.delete(K("DecodeParms"));
        d.set(K("Width"), P.PDFNumber.of(tw));
        d.set(K("Height"), P.PDFNumber.of(th));
        d.set(K("BitsPerComponent"), P.PDFNumber.of(8));
        d.set(K("ColorSpace"), K("DeviceRGB"));
      });
  }
  function pdfCompress(item, o, ctx) {
    var base = baseName(item.file.name), lv = PDF_LEVELS[(o.server && o.server.level) || "medium"] || PDF_LEVELS.medium;
    return loadPdfLib().then(function () { return openPdf(item.file); }).then(function (doc) {
      var P = window.PDFLib, cx = doc.context, all = cx.enumerateIndirectObjects();
      // Mask alpha (SMask/Mask) harus tetap gray; jangan ditulis ulang sebagai RGB.
      var masks = {};
      all.forEach(function (pair) {
        if (!(pair[1] instanceof P.PDFRawStream)) return;
        ["SMask", "Mask"].forEach(function (k) {
          var m = pair[1].dict.get(P.PDFName.of(k));
          if (m instanceof P.PDFRef) masks[m.objectNumber] = true;
        });
      });
      var imgs = all.filter(function (pair) {
        var s = pair[1];
        return s instanceof P.PDFRawStream && !masks[pair[0].objectNumber] && pdfNameOf(s.dict.get(P.PDFName.of("Subtype"))) === "Image";
      }).map(function (pair) { return pair[1]; });
      return imgs.reduce(function (p, s, i) {
        return p.then(function () {
          ctx.progress(0.05 + 0.85 * i / (imgs.length || 1));
          return pdfRecodeImage(cx, s, lv[0], lv[1]);
        });
      }, Promise.resolve()).then(function () {
        ctx.progress(0.95);
        return doc.save();
      });
    }).then(function (bytes) {
      ctx.progress(1);
      var blob = new Blob([bytes], { type: "application/pdf" });
      if (blob.size >= item.file.size) return { blob: item.file, name: item.file.name, compare: true, note: t("alreadySmall") };
      return { blob: blob, name: base + "-kompres.pdf", compare: true };
    });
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
    "pdf-info": function (item, o, ctx) {
      return loadPdfLib().then(function () { return openPdf(item.file); }).then(function (doc) {
        var tgl = function (d) { return d && !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : ""; };
        var rows = [
          ["Jumlah halaman", doc.getPageCount()],
          ["Judul", doc.getTitle()],
          ["Penulis", doc.getAuthor()],
          ["Subjek", doc.getSubject()],
          ["Pembuat", doc.getCreator()],
          ["Aplikasi PDF", doc.getProducer()],
          ["Tanggal dibuat", tgl(doc.getCreationDate())],
          ["Terakhir diubah", tgl(doc.getModificationDate())],
          ["Ukuran file", fmtSize(item.file.size)]
        ];
        ctx.progress(1);
        var text = rows.map(function (r) { return r[0] + ": " + (r[1] || "-"); }).join("\n") + "\n";
        return textOut(item, "txt", text, "text/plain;charset=utf-8", "Info PDF diambil dari file asli.");
      });
    },
    "pdf-compress": pdfCompress,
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

  // ---------- TAR (tanpa kompresi). Dibaca dan ditulis di browser, tanpa pustaka tambahan ----------
  function safeTarName(n) {
    return n.replace(/\\/g, "/").split("/").filter(function (p) { return p && p !== "." && p !== ".."; }).join("/");
  }
  // Baca arsip TAR (ustar, GNU, PAX). Setiap header dicek checksum-nya.
  function tarRead(b) {
    var dec = new TextDecoder("utf-8"), out = [], pos = 0, longName = "";
    function str(off, len) { var e = off; while (e < off + len && b[e]) e++; return dec.decode(b.subarray(off, e)); }
    function num(off, len) { var v = parseInt(str(off, len).replace(/\s/g, "") || "0", 8); return isNaN(v) ? -1 : v; }
    while (pos + 512 <= b.length && b[pos] !== 0) {
      var hdr = pos, sum = 0;
      for (var i = 0; i < 512; i++) sum += (i >= 148 && i < 156) ? 32 : b[hdr + i];
      if (sum !== num(hdr + 148, 8)) throw KError("TAR ini rusak: checksum header tidak cocok.");
      var size = num(hdr + 124, 12), type = b[hdr + 156];
      if (size < 0) throw KError("TAR ini memakai format ukuran yang belum didukung.");
      var start = hdr + 512;
      if (start + size > b.length) throw KError("TAR ini terpotong. File mungkin tidak lengkap.");
      var data = b.subarray(start, start + size);
      pos = start + Math.ceil(size / 512) * 512;
      if (type === 76) { longName = dec.decode(data).replace(/\0[\s\S]*$/, ""); continue; } // nama panjang (GNU)
      if (type === 120) { var m = /(?:^|\n)\d+ path=([^\n]*)/.exec(dec.decode(data)); if (m) longName = m[1]; continue; } // nama panjang (PAX)
      if (type === 103) continue; // PAX global, dilewati
      var name = longName;
      longName = "";
      if (!name) {
        name = str(hdr, 100);
        if (str(hdr + 257, 5) === "ustar") { var pre = str(hdr + 345, 155); if (pre) name = pre + "/" + name; }
      }
      if (type === 0 || type === 48) out.push({ name: name, data: data });
      else if (type === 53) out.push({ name: name, dir: true });
    }
    return out;
  }
  // Tulis arsip TAR (ustar) dari daftar { name, data, mtime }. Nama maksimal 100 byte.
  function tarWrite(files) {
    var enc = new TextEncoder(), parts = [], total = 0;
    function oct(n, len) { return n.toString(8).padStart(len - 1, "0") + "\0"; }
    files.forEach(function (f) {
      var nb = enc.encode(f.name);
      if (nb.length > 100) throw KError("Nama file terlalu panjang untuk TAR: " + f.name.slice(0, 40) + "...");
      var h = new Uint8Array(512), dsz = f.data.length;
      h.set(nb, 0);
      h.set(enc.encode(oct(420, 8)), 100);                        // mode 0644
      h.set(enc.encode(oct(0, 8)), 108);                          // uid
      h.set(enc.encode(oct(0, 8)), 116);                          // gid
      h.set(enc.encode(oct(dsz, 12)), 124);                       // ukuran
      h.set(enc.encode(oct(Math.floor(f.mtime || 0), 12)), 136);  // waktu ubah
      h.fill(32, 148, 156);                                       // checksum sementara: spasi
      h[156] = 48;                                                // tipe: file biasa
      h.set(enc.encode("ustar\0"), 257);
      h.set(enc.encode("00"), 263);
      h.set(enc.encode(oct(0, 8)), 329);
      h.set(enc.encode(oct(0, 8)), 337);
      var sum = 0;
      for (var i = 0; i < 512; i++) sum += h[i];
      h.set(enc.encode(sum.toString(8).padStart(6, "0") + "\0 "), 148);
      parts.push(h); total += 512;
      var padded = new Uint8Array(Math.ceil(dsz / 512) * 512);
      padded.set(f.data);
      parts.push(padded); total += padded.length;
    });
    parts.push(new Uint8Array(1024)); total += 1024; // dua blok kosong = akhir arsip
    var out = new Uint8Array(total), p = 0;
    parts.forEach(function (u) { out.set(u, p); p += u.length; });
    return new Blob([out], { type: "application/x-tar" });
  }

  // Tool batch: semua file masuk, satu file keluar. Urutan daftar = urutan hasil.
  var A4 = { w: 595.28, h: 841.89, m: 24 };
  var batchOps = {
    "to-tar": function (queue, o, ctx) {
      var used = {}, files = [];
      return queue.reduce(function (p, it, k) {
        return p.then(function () {
          var base = it.file.name || ("file-" + (k + 1)), n = base, m = 1;
          while (used[n]) {
            m++;
            n = base.replace(/(\.[^.]*)?$/, function (ext) { return "-" + m + (ext || ""); });
          }
          used[n] = true;
          return it.file.arrayBuffer().then(function (buf) {
            files.push({ name: n, data: new Uint8Array(buf), mtime: Math.floor(it.file.lastModified / 1000) });
            ctx.progress((k + 1) / (queue.length + 1));
          });
        });
      }, Promise.resolve()).then(function () {
        ctx.progress(1);
        return { blob: tarWrite(files), name: "hasil-konvertin.tar", note: queue.length + " file dikemas jadi TAR. Tidak dikompres." };
      });
    },
    "to-zip": function (queue, o, ctx) {
      return loadJSZip().then(function () {
        var zip = new window.JSZip(), used = {};
        queue.forEach(function (it, k) {
          var base = it.file.name || ("file-" + (k + 1)), n = base, m = 1;
          while (used[n]) {
            m++;
            n = base.replace(/(\.[^.]*)?$/, function (ext) { return "-" + m + (ext || ""); });
          }
          used[n] = true;
          zip.file(n, it.file);
          ctx.progress((k + 1) / (queue.length + 1));
        });
        return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
      }).then(function (b) {
        ctx.progress(1);
        return { blob: b, name: "hasil-konvertin.zip", note: queue.length + " file dikemas jadi ZIP." };
      });
    },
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
    aac: { codec: "aac", mime: "audio/aac", br: true },
    ogg: { codec: "libvorbis", mime: "audio/ogg", br: true },
    flac: { codec: "flac", mime: "audio/flac", br: false },
    opus: { codec: "libopus", mime: "audio/ogg", br: true, ext: "ogg" } // Opus dalam kontainer Ogg
  };
  // Durasi dibaca dari header lewat log ffmpeg. Perintah tanpa output sengaja gagal, log tetap memuat "Duration".
  function probeSeconds(ff, name) {
    var sec = 0, re = /Duration: (\d+):(\d+):([\d.]+)/;
    function onLog(e) { var m = re.exec(e.message); if (m && !sec) sec = +m[1] * 3600 + +m[2] * 60 + +m[3]; }
    function done() { ff.off("log", onLog); return sec; }
    ff.on("log", onLog);
    return ff.exec(["-i", name]).then(done, done);
  }
  function audioConvert(item, o, ctx) {
    var spec = AUDIO[o.format], dur = 0;
    return audioDuration(item.file).then(function (d) {
      dur = d;
      if (!paidPlan() && d > 600) throw KError(t("audioTooLong", { min: Math.round(d / 60) }));
      return getFFmpeg(ctx.note);
    }).then(function (ff) {
      ctx.note("");
      ctx.setCancel(function () { ff.terminate(); ffState.ff = null; ffState.loading = null; });
      ffState.onProgress = ctx.progress;
      var inName = "in." + (extOf(item.file.name) || "bin"), outName = "out." + (spec.ext || o.format);
      return item.file.arrayBuffer().then(function (buf) {
        return ff.writeFile(inName, new Uint8Array(buf));
      }).then(function () {
        // Browser tidak membaca durasi AVI, WMV, FLV, MPEG, VOB, dan TS. Batas 10 menit dicek lewat ffmpeg.
        if (dur > 0) return;
        return probeSeconds(ff, inName).then(function (sec) {
          if (!paidPlan() && sec > 600) throw KError(t("audioTooLong", { min: Math.round(sec / 60) }));
        });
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

  // ---------- video (ffmpeg.wasm) ----------
  // Satu tujuan per tool. Video di-encode ulang. Hanya jalur video pertama dan audio pertama yang diambil.
  var VIDEO = {
    mp4: { mime: "video/mp4", args: ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"] },
    mkv: { mime: "video/x-matroska", args: ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k"] },
    webm: { mime: "video/webm", args: ["-c:v", "libvpx", "-b:v", "0", "-crf", "34", "-deadline", "realtime", "-cpu-used", "5", "-c:a", "libopus", "-b:a", "128k"] },
    avi: { mime: "video/x-msvideo", args: ["-c:v", "mpeg4", "-q:v", "5", "-c:a", "libmp3lame", "-b:a", "192k"] }
  };
  function videoConvert(item, o, ctx) {
    var spec = VIDEO[o.format], dur = 0;
    return audioDuration(item.file).then(function (d) {
      dur = d;
      if (!paidPlan() && d > 600) throw KError(t("videoTooLong", { min: Math.round(d / 60) }));
      return getFFmpeg(ctx.note);
    }).then(function (ff) {
      ctx.note("");
      ctx.setCancel(function () { ff.terminate(); ffState.ff = null; ffState.loading = null; });
      ffState.onProgress = ctx.progress;
      var inName = "in." + (extOf(item.file.name) || "bin"), outName = "out." + o.format;
      return item.file.arrayBuffer().then(function (buf) {
        return ff.writeFile(inName, new Uint8Array(buf));
      }).then(function () {
        if (dur > 0) return;
        return probeSeconds(ff, inName).then(function (sec) {
          if (!paidPlan() && sec > 600) throw KError(t("videoTooLong", { min: Math.round(sec / 60) }));
        });
      }).then(function () {
        var args = ["-i", inName];
        if (o.ts > 0) args.push("-ss", String(o.ts));
        if (o.te > 0) args.push("-to", String(o.te));
        args.push("-map", "0:v:0", "-map", "0:a:0?");
        args = args.concat(spec.args, [outName]);
        return ff.exec(args);
      }).then(function (code) {
        if (code !== 0) throw KError(t("videoFail"));
        return ff.readFile(outName);
      }).then(function (data) {
        ff.deleteFile(inName).catch(function () {});
        ff.deleteFile(outName).catch(function () {});
        if (!data || !data.length) throw KError(t("videoFail"));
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
  // Tabel DOCX (tabel level atas saja): tiap baris jadi daftar sel, tiap sel teks paragrafnya.
  function docxTables(zip) {
    var entry = zip.file("word/document.xml");
    if (!entry) throw KError("File ini bukan DOCX yang valid.");
    return entry.async("string").then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "application/xml");
      if (doc.querySelector("parsererror")) throw KError("Isi DOCX rusak.");
      var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
      var kids = function (el, name) {
        return Array.prototype.filter.call(el.childNodes, function (c) { return c.nodeType === 1 && c.localName === name && c.namespaceURI === W; });
      };
      var cellText = function (tc) {
        return kids(tc, "p").map(function (p) {
          return Array.prototype.filter.call(p.getElementsByTagNameNS(W, "*"), function (e) { return /^(t|br|tab)$/.test(e.localName); }).map(function (e) {
            return e.localName === "t" ? e.textContent : e.localName === "br" ? "\n" : "\t";
          }).join("");
        }).filter(function (x) { return x.trim(); }).join("\n");
      };
      var nested = function (tbl) {
        for (var n = tbl.parentNode; n; n = n.parentNode) if (n.localName === "tc" && n.namespaceURI === W) return true;
        return false;
      };
      var tables = Array.prototype.filter.call(doc.getElementsByTagNameNS(W, "tbl"), function (t) { return !nested(t); });
      return tables.map(function (tbl) {
        return kids(tbl, "tr").map(function (tr) { return kids(tr, "tc").map(cellText); });
      }).filter(function (rows) { return rows.length; });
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
  // ---- PPTX ke PDF: slide digambar ulang di browser (bentuk, teks, gambar, tabel) ----
  var PX_E = 12700, PX_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    PX_SERIF = /times|georgia|cambria|garamond|palatino|antiqua|century|minion/i,
    PX_DEF_TABLE = "{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}",
    PX_PRST = { black: "000000", white: "FFFFFF", red: "FF0000", green: "00B050", blue: "0070C0", yellow: "FFFF00", gray: "808080", grey: "808080" };
  function pxKids(el, name) {
    return Array.prototype.filter.call(el ? el.childNodes : [], function (c) { return c.nodeType === 1 && c.localName === name; });
  }
  function pxKid(el, name) { return pxKids(el, name)[0] || null; }
  function pxFirst(el) { return el ? el.firstElementChild : null; }
  function pxRid(el, name) { return el ? el.getAttributeNS(PX_R, name) || el.getAttribute("r:" + name) || "" : ""; }
  function pxInset(el, name, def) { return el && el.hasAttribute(name) ? +el.getAttribute(name) / PX_E : def; }
  function pxPhOf(sp) { return pxKid(pxKid(pxKid(sp, "nvSpPr"), "nvPr"), "ph"); }
  function pxSafe(s) {
    return String(s).replace(/[\u0000-\u001F\u007F]/g, "").replace(/[^\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, "?");
  }
  // Warna: hex 6 digit, dengan konversi ke RGB 0-255 untuk pengubahan (lumMod, tint, dan sebagainya).
  function pxRgb(hex) {
    var P = window.PDFLib;
    return P.rgb(parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255);
  }
  function pxToArr(hex) { return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]; }
  function pxToHex(a) {
    return a.map(function (v) { var n = Math.max(0, Math.min(255, Math.round(v))); return (n < 16 ? "0" : "") + n.toString(16); }).join("").toUpperCase();
  }
  function pxTint(hex, t) { return pxToHex(pxToArr(hex).map(function (c) { return c * t + 255 * (1 - t); })); }
  function pxRgb2Hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function pxHsl2Rgb(hsl) {
    var h = hsl[0], s = hsl[1], l = hsl[2];
    if (s === 0) return [l * 255, l * 255, l * 255];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    var f = function (t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  // Pengubahan warna dari anak elemen (lumMod, lumOff, tint, shade).
  function pxMods(rgb, el) {
    var lm = null, lo = null, tint = null, shade = null;
    Array.prototype.forEach.call(el.childNodes, function (c) {
      if (c.nodeType !== 1) return;
      var v = parseFloat(c.getAttribute("val")) / 100000;
      if (c.localName === "lumMod") lm = v;
      else if (c.localName === "lumOff") lo = v;
      else if (c.localName === "tint") tint = v;
      else if (c.localName === "shade") shade = v;
    });
    if (tint !== null) rgb = rgb.map(function (c) { return c * tint + 255 * (1 - tint); });
    if (shade !== null) rgb = rgb.map(function (c) { return c * shade; });
    if (lm !== null || lo !== null) {
      var hsl = pxRgb2Hsl(rgb);
      hsl[2] = Math.max(0, Math.min(1, hsl[2] * (lm === null ? 1 : lm) + (lo || 0)));
      rgb = pxHsl2Rgb(hsl);
    }
    return rgb;
  }
  // Warna dari srgbClr, schemeClr, sysClr, atau prstClr. Mengembalikan hex atau null.
  function pxColor(el, th) {
    if (!el) return null;
    var n = el.localName, hex = "";
    if (n === "srgbClr") hex = el.getAttribute("val") || "";
    else if (n === "sysClr") hex = el.getAttribute("lastClr") || "000000";
    else if (n === "prstClr") hex = PX_PRST[el.getAttribute("val")] || "808080";
    else if (n === "schemeClr") { var key = th.map[el.getAttribute("val")] || el.getAttribute("val"); hex = th.colors[key] || ""; }
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return pxToHex(pxMods(pxToArr(hex), el));
  }
  // Tema: warna, font, dan peta warna dari master (bg1, tx1, bg2, tx2).
  function pxTheme(tdom, mdom) {
    var th = {
      colors: { dk1: "000000", lt1: "FFFFFF", dk2: "1F497D", lt2: "EEECE1", accent1: "4F81BD", accent2: "C0504D", accent3: "9BBB59", accent4: "8064A2", accent5: "4BACC6", accent6: "F79646", hlink: "0000FF", folHlink: "800080" },
      map: { bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2" }, major: "", minor: ""
    };
    var root = tdom ? tdom.documentElement : null, te = pxKid(root, "themeElements");
    var cs = pxKid(te, "clrScheme");
    if (cs) Array.prototype.forEach.call(cs.childNodes, function (c) {
      if (c.nodeType !== 1) return;
      var v = pxFirst(c), hex = v ? (v.localName === "sysClr" ? v.getAttribute("lastClr") : v.getAttribute("val")) : null;
      if (hex && /^[0-9a-f]{6}$/i.test(hex)) th.colors[c.localName] = hex.toUpperCase();
    });
    var fs = pxKid(te, "fontScheme");
    var latin = function (el) { var l = pxKid(el, "latin"); return l ? l.getAttribute("typeface") || "" : ""; };
    th.major = latin(pxKid(fs, "majorFont"));
    th.minor = latin(pxKid(fs, "minorFont"));
    var cm = mdom ? pxKid(mdom.documentElement, "clrMap") : null;
    if (cm) ["bg1", "tx1", "bg2", "tx2"].forEach(function (k) { if (cm.getAttribute(k)) th.map[k] = cm.getAttribute(k); });
    return th;
  }
  function pxFace(name, th) {
    if (/^\+mj/.test(name)) return th.major;
    if (/^\+mn/.test(name)) return th.minor;
    return name || "";
  }
  // Bagian paket XML dibaca sekali dan disimpan, karena layout dan master dipakai banyak slide.
  function pxPart(G, path) {
    if (!path) return Promise.resolve(null);
    if (!G.parts[path]) {
      var f = G.zip.file(path);
      G.parts[path] = f ? f.async("string").then(function (xml) {
        var dom = new DOMParser().parseFromString(xml, "application/xml");
        if (dom.querySelector("parsererror")) throw KError("Isi PPTX rusak.");
        return dom;
      }) : Promise.resolve(null);
    }
    return G.parts[path];
  }
  function pxResolve(part, target) {
    if (target.charAt(0) === "/") return target.slice(1);
    var segs = part.split("/");
    segs.pop();
    target.split("/").forEach(function (seg) {
      if (seg === "..") segs.pop();
      else if (seg && seg !== ".") segs.push(seg);
    });
    return segs.join("/");
  }
  function pxRelsPath(part) {
    var i = part.lastIndexOf("/");
    return part.slice(0, i + 1) + "_rels/" + part.slice(i + 1) + ".rels";
  }
  function pxRelMap(dom, part) {
    var map = {};
    if (dom) Array.prototype.forEach.call(dom.getElementsByTagName("Relationship"), function (r) {
      var t = r.getAttribute("Target") || "";
      map[r.getAttribute("Id")] = { type: r.getAttribute("Type") || "", path: /^[a-z]+:/i.test(t) ? "" : pxResolve(part, t) };
    });
    return map;
  }
  function pxRelsOf(G, part) {
    if (!part) return Promise.resolve({});
    return pxPart(G, pxRelsPath(part)).then(function (d) { return pxRelMap(d, part); });
  }
  function pxRelPath(map, re) {
    var k = Object.keys(map).filter(function (id) { return re.test(map[id].type); })[0];
    return k ? map[k].path : "";
  }
  // Rantai bagian untuk satu slide: slide, layout, master, dan tema.
  function pxChain(G, slidePath) {
    var ch = {};
    return Promise.all([pxPart(G, slidePath), pxRelsOf(G, slidePath)]).then(function (a) {
      ch.sdom = a[0]; ch.srels = a[1];
      ch.layPath = pxRelPath(a[1], /\/slideLayout$/);
      return Promise.all([pxPart(G, ch.layPath), pxRelsOf(G, ch.layPath)]);
    }).then(function (a) {
      ch.ldom = a[0]; ch.lrels = a[1];
      ch.masPath = pxRelPath(a[1], /\/slideMaster$/);
      return Promise.all([pxPart(G, ch.masPath), pxRelsOf(G, ch.masPath)]);
    }).then(function (a) {
      ch.mdom = a[0]; ch.mrels = a[1];
      var tp = pxRelPath(a[1], /\/theme$/) || "ppt/theme/theme1.xml";
      return pxPart(G, tp).then(function (tdom) { ch.th = pxTheme(tdom, ch.mdom); return ch; });
    });
  }
  // Gambar: PNG dan JPG langsung ditanam, format lain (GIF, BMP, WEBP, TIFF) diubah dulu ke PNG lewat canvas.
  function pxToPng(bytes, ext) {
    var mime = { gif: "image/gif", bmp: "image/bmp", webp: "image/webp", tif: "image/tiff", tiff: "image/tiff", jpg: "image/jpeg", jpeg: "image/jpeg" }[ext];
    if (!mime) return Promise.reject(new Error("format"));
    return createImageBitmap(new Blob([bytes], { type: mime })).then(function (bmp) {
      var c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      c.getContext("2d").drawImage(bmp, 0, 0);
      return new Promise(function (res, rej) {
        c.toBlob(function (b) {
          if (!b) return rej(new Error("png"));
          b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }, rej);
        }, "image/png");
      });
    });
  }
  function pxImage(G, path) {
    if (!path) return Promise.resolve(null);
    if (!G.imgs[path]) {
      var f = G.zip.file(path);
      G.imgs[path] = f ? f.async("uint8array").then(function (bytes) {
        var ext = (path.split(".").pop() || "").toLowerCase();
        var first = ext === "png" ? G.doc.embedPng(bytes) : (ext === "jpg" || ext === "jpeg") ? G.doc.embedJpg(bytes) : Promise.reject(new Error("format"));
        return first.catch(function () {
          return pxToPng(bytes, ext).then(function (png) { return G.doc.embedPng(png); });
        });
      }).catch(function () { return null; }) : Promise.resolve(null);
    }
    return G.imgs[path];
  }
  // Layout dan master: cari placeholder yang cocok dengan placeholder slide (berdasarkan idx, lalu tipe).
  function pxType(t) { return t === "ctrTitle" ? "title" : (t === "subTitle" || t === "obj" || t === "") ? "body" : t; }
  function pxFindPh(tree, info, byIdx) {
    if (!tree) return null;
    var list = pxKids(tree, "sp").filter(function (sp) { return pxPhOf(sp); });
    if (byIdx && info.idx) {
      var m = list.filter(function (sp) { return (pxPhOf(sp).getAttribute("idx") || "") === info.idx; })[0];
      if (m) return m;
    }
    var want = pxType(info.type);
    return list.filter(function (sp) { return pxType(pxPhOf(sp).getAttribute("type") || "obj") === want; })[0] || null;
  }
  // Geometri kotak dari xfrm, sudah dikonversi ke pt dengan transform grup (T).
  function pxBox(T, xf) {
    var off = pxKid(xf, "off"), ext = pxKid(xf, "ext");
    if (!off || !ext) return null;
    return {
      x: (T.ox + (+off.getAttribute("x") || 0) * T.sx) / PX_E,
      t: (T.oy + (+off.getAttribute("y") || 0) * T.sy) / PX_E,
      w: (+ext.getAttribute("cx") || 0) * T.sx / PX_E,
      h: (+ext.getAttribute("cy") || 0) * T.sy / PX_E,
      fh: xf.getAttribute("flipH") === "1",
      fv: xf.getAttribute("flipV") === "1"
    };
  }
  function pxFill(spPr, style, th) {
    if (pxKid(spPr, "noFill")) return null;
    var sf = pxKid(spPr, "solidFill");
    if (sf) return pxColor(pxFirst(sf), th);
    var gf = pxKid(spPr, "gradFill");
    if (gf) { var gs = pxFirst(pxKid(gf, "gsLst")); return gs ? pxColor(pxFirst(gs), th) : null; }
    if (pxKid(spPr, "blipFill")) return null;
    var ref = pxKid(style, "fillRef");
    return ref && +ref.getAttribute("idx") > 0 ? pxColor(pxFirst(ref), th) : null;
  }
  function pxLine(spPr, style, th) {
    var ln = pxKid(spPr, "ln");
    if (ln && pxKid(ln, "noFill")) return null;
    var w = ln && ln.getAttribute("w") ? +ln.getAttribute("w") / PX_E : 0.75;
    var sf = ln ? pxKid(ln, "solidFill") : null;
    if (sf) return { color: pxColor(pxFirst(sf), th), w: w };
    var ref = pxKid(style, "lnRef");
    if (ref && +ref.getAttribute("idx") > 0) return { color: pxColor(pxFirst(ref), th), w: w };
    return null;
  }
  function pxFontRef(style, th) {
    var fr = pxKid(style, "fontRef");
    return fr ? pxColor(pxFirst(fr), th) : null;
  }
  // Gambar bentuk: persegi, atau elips. Bentuk lain disederhanakan jadi persegi.
  function pxPaint(S, box, prst, fill, ln) {
    var y = S.H - box.t - box.h;
    var color = fill ? pxRgb(fill) : undefined, borderColor = ln ? pxRgb(ln.color) : undefined, borderWidth = ln ? ln.w : 0;
    if (prst === "ellipse") S.page.drawEllipse({ x: box.x + box.w / 2, y: y + box.h / 2, xScale: box.w / 2, yScale: box.h / 2, color: color, borderColor: borderColor, borderWidth: borderWidth });
    else S.page.drawRectangle({ x: box.x, y: y, width: box.w, height: box.h, color: color, borderColor: borderColor, borderWidth: borderWidth });
  }
  function pxLabel(S, box, text) {
    var f = S.F.sans.i, size = 11, w = f.widthOfTextAtSize(text, size);
    S.page.drawRectangle({ x: box.x, y: S.H - box.t - box.h, width: box.w, height: box.h, borderColor: pxRgb("BFBFBF"), borderWidth: 0.6 });
    S.page.drawText(text, { x: box.x + Math.max(0, (box.w - w) / 2), y: S.H - box.t - box.h / 2 - 4, size: size, font: f, color: pxRgb("7F7F7F") });
  }
  // Teks: daftar sumber gaya per level (pPr paragraf, lstStyle bentuk, layout, master, txStyles, lalu default).
  function pxLvl(c, lvl) { return c ? pxKid(c, "lvl" + (lvl + 1) + "pPr") : null; }
  function pxSrcFn(S, lstShape, info) {
    var lay = info.ph && info.lay ? pxKid(pxKid(info.lay, "txBody"), "lstStyle") : null;
    var mas = info.ph && info.mas ? pxKid(pxKid(info.mas, "txBody"), "lstStyle") : null;
    var tst = info.ph ? (/^(title|ctrTitle)$/.test(info.type) ? S.txTitle : S.txBody) : null;
    return function (lvl) {
      var out = [pxLvl(lstShape, lvl)];
      if (info.ph) out.push(pxLvl(lay, lvl), pxLvl(mas, lvl), pxLvl(tst, lvl));
      else out.push({ fb: info.fb || {} });
      out.push(pxLvl(S.presDef, lvl));
      return out.filter(Boolean);
    };
  }
  function pxChild(list, name) {
    for (var i = 0; i < list.length; i++) { var c = pxKid(list[i], name); if (c) return c; }
    return null;
  }
  function pxAttr(list, name) {
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].hasAttribute(name)) return list[i].getAttribute(name);
    return null;
  }
  // Gaya run: sz, b, i, u, baseline, font latin, dan warna. fb = cadangan dari gaya bentuk atau tabel.
  function pxRunStyle(S, rPr, defs) {
    var list = [rPr].concat(defs || []);
    var sz = null, b = null, it = null, u = null, base = null, face = null, color = null;
    list.forEach(function (e) {
      if (!e) return;
      if (e.fb) {
        if (color === null && e.fb.color) color = e.fb.color;
        if (b === null && e.fb.b) b = e.fb.b;
        return;
      }
      if (sz === null && e.hasAttribute("sz")) sz = e.getAttribute("sz");
      if (b === null && e.hasAttribute("b")) b = e.getAttribute("b");
      if (it === null && e.hasAttribute("i")) it = e.getAttribute("i");
      if (u === null && e.hasAttribute("u")) u = e.getAttribute("u");
      if (base === null && e.hasAttribute("baseline")) base = e.getAttribute("baseline");
      if (face === null) { var lat = pxKid(e, "latin"); if (lat && lat.getAttribute("typeface")) face = lat.getAttribute("typeface"); }
      if (color === null) { var sf = pxKid(e, "solidFill"); if (sf) color = pxColor(pxFirst(sf), S.th); }
    });
    var size0 = sz ? +sz / 100 : 18, bs = base !== null ? +base / 100000 : 0;
    var size = size0 * S.fs * (bs ? 0.65 : 1), dy = bs ? bs * size0 * S.fs : 0;
    var bold = b === "1" || b === "true", ital = it === "1" || it === "true";
    var fam = PX_SERIF.test(pxFace(face || "", S.th)) ? S.F.serif : S.F.sans;
    var key = bold && ital ? "bi" : bold ? "b" : ital ? "i" : "r";
    return { font: fam[key], size: size, color: color || "000000", u: !!u && u !== "none", dy: dy };
  }
  function pxPiece(tk, txt, w) {
    return { kind: tk.kind, txt: txt, font: tk.font, size: tk.size, color: tk.color, u: tk.u, dy: tk.dy, w: w };
  }
  function pxText(S, out, text, st) {
    pxSafe(String(text).replace(/\t/g, "    ")).split(/( +)/).forEach(function (part) {
      if (!part) return;
      var sp = /^ +$/.test(part);
      out.push(pxPiece({ kind: sp ? "space" : "word", font: st.font, size: st.size, color: st.color, u: st.u, dy: st.dy }, part, st.font.widthOfTextAtSize(part, st.size)));
    });
  }
  // Isi paragraf: run, field, dan pemisah baris.
  function pxRuns(S, p, defs, out) {
    Array.prototype.forEach.call(p.childNodes, function (c) {
      if (c.nodeType !== 1) return;
      if (c.localName === "r" || c.localName === "fld") {
        var st = pxRunStyle(S, pxKid(c, "rPr"), defs), t = pxKid(c, "t");
        pxText(S, out, t ? t.textContent : "", st);
      } else if (c.localName === "br") out.push({ br: true });
    });
  }
  // Bungkus token jadi baris. Kata yang lebih lebar dari baris dipecah per karakter.
  function pxWrap(toks, width) {
    var lines = [], cur = { toks: [], w: 0, size: 0 };
    var flush = function () {
      while (cur.toks.length && cur.toks[cur.toks.length - 1].kind === "space") cur.w -= cur.toks.pop().w;
      lines.push(cur);
      cur = { toks: [], w: 0, size: 0 };
    };
    var add = function (tk) { cur.toks.push(tk); cur.w += tk.w; cur.size = Math.max(cur.size, tk.size); };
    toks.forEach(function (tk) {
      if (tk.br) { flush(); return; }
      if (tk.kind === "space") { if (cur.toks.length) add(tk); return; }
      if (tk.w > width) {
        Array.prototype.forEach.call(tk.txt, function (ch) {
          var cw = tk.font.widthOfTextAtSize(ch, tk.size);
          if (cur.w + cw > width && cur.toks.length) flush();
          add(pxPiece(tk, ch, cw));
        });
        return;
      }
      if (cur.w + tk.w > width && cur.toks.length) flush();
      add(tk);
    });
    flush();
    return lines;
  }
  function pxSpace(list, name, size) {
    var el = pxChild(list, name);
    if (!el) return 0;
    var pts = pxKid(el, "spcPts"), pct = pxKid(el, "spcPct");
    if (pts) return +pts.getAttribute("val") / 100;
    if (pct) return (+pct.getAttribute("val") / 100000) * size * 1.2;
    return 0;
  }
  function pxNumText(type, n) {
    var num = /alphaLc/.test(type) ? String.fromCharCode(96 + ((n - 1) % 26) + 1) : /alphaUc/.test(type) ? String.fromCharCode(64 + ((n - 1) % 26) + 1) : String(n);
    return /ParenBoth/.test(type) ? "(" + num + ")" : /ParenR/.test(type) ? num + ")" : /Plain/.test(type) ? num : num + ".";
  }
  function pxBulletGlyph(ch, bf) {
    var face = bf ? bf.getAttribute("typeface") || "" : "";
    if (/wingdings|symbol/i.test(face)) return "\u2022";
    var g = pxSafe(ch);
    return /\?/.test(g) || !g.trim() ? "\u2022" : g;
  }
  // Susun paragraf dalam satu txBody. Mengembalikan baris dan tinggi total (pt).
  function pxLayout(S, tx, srcOf, width, wrapW) {
    var paras = [], autoN = 0, autoLvl = -1;
    pxKids(tx, "p").forEach(function (p, idx) {
      var pPr = pxKid(p, "pPr");
      var lvl = Math.min(8, parseInt((pPr && pPr.getAttribute("lvl")) || "0", 10) || 0);
      var srcs = srcOf(lvl);
      var pl = [pPr].concat(srcs.filter(function (e) { return e && !e.fb; }));
      var defs = srcs.map(function (e) { return e && e.fb ? e : (e ? pxKid(e, "defRPr") : null); });
      var endSt = pxRunStyle(S, pxKid(p, "endParaRPr"), defs);
      var toks = [];
      pxRuns(S, p, defs, toks);
      var first = toks.filter(function (t) { return !t.br; })[0];
      var proto = first || endSt, dsz = proto.size;
      var algn = pxAttr(pl, "algn") || "l";
      var mv = pxAttr(pl, "marL"), iv = pxAttr(pl, "indent");
      var marL = mv !== null ? +mv / PX_E : 0, indent = iv !== null ? +iv / PX_E : 0;
      var lnEl = pxChild(pl, "lnSpc"), factor = 1, exact = 0;
      var lp = lnEl ? pxKid(lnEl, "spcPct") : null, lpt = lnEl ? pxKid(lnEl, "spcPts") : null;
      if (lp) factor = Math.max(0.3, +lp.getAttribute("val") / 100000 - S.lnRed);
      else if (lpt) exact = +lpt.getAttribute("val") / 100;
      var bNone = false, bChar = null, bAuto = null, bFont = null;
      for (var i = 0; i < pl.length; i++) {
        var e = pl[i];
        if (!e) continue;
        if (pxKid(e, "buNone")) { bNone = true; break; }
        var bc = pxKid(e, "buChar");
        if (bc) { bChar = bc.getAttribute("char") || "\u2022"; bFont = pxKid(e, "buFont"); break; }
        var ba = pxKid(e, "buAutoNum");
        if (ba) { bAuto = ba; break; }
      }
      var bullet = null;
      if (bAuto) {
        autoN = autoLvl === lvl ? autoN + 1 : (+bAuto.getAttribute("startAt") || 1);
        autoLvl = lvl;
        bChar = pxNumText(bAuto.getAttribute("type") || "", autoN);
      } else autoLvl = -1;
      if (!bNone && bChar !== null) {
        var g = bAuto ? bChar : pxBulletGlyph(bChar, bFont);
        bullet = { kind: "word", txt: g, font: proto.font, size: proto.size, color: proto.color, u: false, dy: 0, w: proto.font.widthOfTextAtSize(g, proto.size) };
      }
      var firstOff = bullet ? marL : Math.max(0, marL + indent), restOff = marL;
      var lines = pxWrap(toks, Math.max((wrapW || width) - restOff, 10));
      var lout = lines.map(function (ln, li) {
        var off = li === 0 ? firstOff : restOff, avail = Math.max(width - off, 0);
        var x = off + (algn === "ctr" ? (avail - ln.w) / 2 : algn === "r" ? avail - ln.w : 0);
        var sz = ln.size || dsz;
        return { toks: ln.toks, x: Math.max(0, x), size: sz, lh: exact || sz * 1.2 * factor };
      });
      paras.push({
        lines: lout, bullet: bullet, bx: Math.max(0, marL + indent),
        bef: idx === 0 ? 0 : pxSpace(pl, "spcBef", dsz), aft: pxSpace(pl, "spcAft", dsz)
      });
    });
    var h = 0;
    paras.forEach(function (pa) {
      h += pa.bef;
      pa.lines.forEach(function (l) { h += l.lh; });
      h += pa.aft;
    });
    return { paras: paras, height: h };
  }
  // Gambar layout ke halaman. x dan t dalam pt dari kiri atas, boxH tinggi area isi.
  function pxDrawLayout(S, lay, x, t, boxH, anchor) {
    var off = anchor === "ctr" ? (boxH - lay.height) / 2 : anchor === "b" ? boxH - lay.height : 0;
    var y = t + off;
    lay.paras.forEach(function (pa) {
      y += pa.bef;
      pa.lines.forEach(function (ln, li) {
        var base = y + ln.size * 0.95;
        if (li === 0 && pa.bullet) pxDrawTok(S, pa.bullet, x + pa.bx, base);
        var cx = x + ln.x;
        ln.toks.forEach(function (tk) {
          if (tk.kind !== "space") pxDrawTok(S, tk, cx, base);
          cx += tk.w;
        });
        y += ln.lh;
      });
      y += pa.aft;
    });
  }
  function pxDrawTok(S, tk, x, base) {
    var y = S.H - (base - (tk.dy || 0));
    S.page.drawText(tk.txt, { x: x, y: y, size: tk.size, font: tk.font, color: pxRgb(tk.color) });
    if (tk.u) S.page.drawLine({ start: { x: x, y: y - 1.5 }, end: { x: x + tk.w, y: y - 1.5 }, thickness: 0.6, color: pxRgb(tk.color) });
  }
  // Kotak teks: inset dari bodyPr, autofit (fontScale dan lnSpcReduction), dan anchor.
  function pxTextBox(S, tx, box, info) {
    var bp = pxKid(tx, "bodyPr");
    var ins = { l: pxInset(bp, "lIns", 7.2), t: pxInset(bp, "tIns", 3.6), r: pxInset(bp, "rIns", 7.2), b: pxInset(bp, "bIns", 3.6) };
    var na = pxKid(bp, "normAutofit");
    S.fs = na && na.getAttribute("fontScale") ? +na.getAttribute("fontScale") / 100000 : 1;
    S.lnRed = na && na.getAttribute("lnSpcReduction") ? +na.getAttribute("lnSpcReduction") / 100000 : 0;
    var nowrap = !!bp && bp.getAttribute("wrap") === "none";
    var width = Math.max(box.w - ins.l - ins.r, 10);
    var lay = pxLayout(S, tx, pxSrcFn(S, pxKid(tx, "lstStyle"), info), width, nowrap ? 1e6 : width);
    pxDrawLayout(S, lay, box.x + ins.l, box.t + ins.t, box.h - ins.t - ins.b, bp ? bp.getAttribute("anchor") : "");
    S.fs = 1;
    S.lnRed = 0;
  }
  function pxSp(S, G, sp, T, rels, mode) {
    var phEl = pxPhOf(sp);
    if (phEl && mode === "deco") return null;
    var info = phEl ? { ph: true, type: phEl.getAttribute("type") || "obj", idx: phEl.getAttribute("idx") || "" } : { ph: false };
    if (info.ph) { info.lay = pxFindPh(S.lay, info, true); info.mas = pxFindPh(S.mas, info, false); }
    var spPr = pxKid(sp, "spPr"), style = pxKid(sp, "style");
    var xf = pxKid(spPr, "xfrm") || (info.lay ? pxKid(pxKid(info.lay, "spPr"), "xfrm") : null) || (info.mas ? pxKid(pxKid(info.mas, "spPr"), "xfrm") : null);
    var box = xf ? pxBox(T, xf) : null;
    if (!box) return null;
    var fill = pxFill(spPr, style, S.th), ln = pxLine(spPr, style, S.th);
    var geo = pxKid(spPr, "prstGeom");
    if (fill || (ln && ln.color)) pxPaint(S, box, geo ? geo.getAttribute("prst") : "rect", fill, ln && ln.color ? ln : null);
    var tx = pxKid(sp, "txBody");
    if (tx) pxTextBox(S, tx, box, info.ph ? info : { ph: false, fb: { color: pxFontRef(style, S.th) } });
    return null;
  }
  function pxCxn(S, el, T) {
    var spPr = pxKid(el, "spPr"), style = pxKid(el, "style");
    var box = pxBox(T, pxKid(spPr, "xfrm"));
    if (!box) return;
    var ln = pxLine(spPr, style, S.th);
    if (!ln || !ln.color) return;
    var x1 = box.x + (box.fh ? box.w : 0), x2 = box.x + (box.fh ? 0 : box.w);
    var t1 = box.t + (box.fv ? box.h : 0), t2 = box.t + (box.fv ? 0 : box.h);
    S.page.drawLine({ start: { x: x1, y: S.H - t1 }, end: { x: x2, y: S.H - t2 }, thickness: ln.w, color: pxRgb(ln.color) });
  }
  // Gambar: crop (srcRect) dibuat dengan clipping ke bingkai.
  function pxPlace(S, img, box, c) {
    var y = S.H - box.t - box.h;
    if (!(c.l || c.r || c.t || c.b)) { S.page.drawImage(img, { x: box.x, y: y, width: box.w, height: box.h }); return; }
    var fw = box.w / Math.max(0.01, 1 - c.l - c.r), fh = box.h / Math.max(0.01, 1 - c.t - c.b);
    var P = window.PDFLib;
    S.page.pushOperators(P.pushGraphicsState(), P.rectangle(box.x, y, box.w, box.h), P.clipEvenOdd(), P.endPath());
    S.page.drawImage(img, { x: box.x - c.l * fw, y: y - c.b * fh, width: fw, height: fh });
    S.page.pushOperators(P.popGraphicsState());
  }
  function pxPic(S, G, pic, T, rels) {
    var box = pxBox(T, pxKid(pxKid(pic, "spPr"), "xfrm"));
    var bf = pxKid(pic, "blipFill"), blip = pxKid(bf, "blip");
    var rid = blip ? pxRid(blip, "embed") : "";
    var path = rid && rels[rid] ? rels[rid].path : "";
    var src = pxKid(bf, "srcRect"), num = function (n) { return src && src.getAttribute(n) ? +src.getAttribute(n) / 100000 : 0; };
    if (!box) return Promise.resolve();
    var crop = { l: num("l"), t: num("t"), r: num("r"), b: num("b") };
    return pxImage(G, path).then(function (img) {
      if (!img) pxLabel(S, box, "[gambar]");
      else pxPlace(S, img, box, crop);
    });
  }
  // Tabel: lebar kolom dari tblGrid, tinggi baris minimal dari tr, dan baris tumbuh mengikuti isi.
  function pxCellFill(tcPr, th, defStyle, head, bi) {
    if (pxKid(tcPr, "noFill")) return null;
    var sf = pxKid(tcPr, "solidFill");
    if (sf) return pxColor(pxFirst(sf), th);
    if (!defStyle) return null;
    if (head) return th.colors.accent1;
    return pxTint(th.colors.accent1, bi % 2 === 0 ? 0.4 : 0.2);
  }
  function pxCellBorder(tcPr, th, defStyle) {
    var ln = tcPr ? (pxKid(tcPr, "lnL") || pxKid(tcPr, "lnT")) : null;
    if (ln) {
      if (pxKid(ln, "noFill")) return null;
      var sf = pxKid(ln, "solidFill"), col = sf ? pxColor(pxFirst(sf), th) : null;
      if (col) return { color: col, w: (+ln.getAttribute("w") || 6350) / PX_E };
    }
    return defStyle ? { color: "FFFFFF", w: 1 } : { color: "BFBFBF", w: 0.5 };
  }
  function pxTable(S, box, tbl, T) {
    var tp = pxKid(tbl, "tblPr");
    var firstRow = !!tp && tp.getAttribute("firstRow") === "1", band = !!tp && tp.getAttribute("bandRow") === "1";
    var sidEl = pxKid(tp, "tableStyleId"), sid = sidEl ? sidEl.textContent.trim().toUpperCase() : "";
    var defStyle = sid === PX_DEF_TABLE;
    var grid = pxKids(pxKid(tbl, "tblGrid"), "gridCol").map(function (g) { return +g.getAttribute("w") || 0; });
    var gsum = grid.reduce(function (a, b) { return a + b; }, 0);
    if (!grid.length || !gsum) return;
    var cols = grid.map(function (w) { return box.w * w / gsum; });
    var white = S.th.colors.lt1 || "FFFFFF";
    var rows = pxKids(tbl, "tr").map(function (tr, r) {
      var c = 0;
      var cells = pxKids(tr, "tc").map(function (tc) {
        var start = c, span = Math.max(1, parseInt(tc.getAttribute("gridSpan") || "1", 10) || 1);
        c += span;
        if (tc.getAttribute("hMerge") === "1" || tc.getAttribute("vMerge") === "1") return null;
        var x = box.x + cols.slice(0, start).reduce(function (a, b) { return a + b; }, 0);
        var w = cols.slice(start, start + span).reduce(function (a, b) { return a + b; }, 0);
        var tcPr = pxKid(tc, "tcPr");
        var mL = pxInset(tcPr, "marL", 7.2), mR = pxInset(tcPr, "marR", 7.2), mT = pxInset(tcPr, "marT", 3.6), mB = pxInset(tcPr, "marB", 3.6);
        var head = defStyle && firstRow && r === 0;
        var fb = head ? { color: white, b: "1" } : {};
        var srcOf = function (lvl) { return [{ fb: fb }, pxLvl(S.presDef, lvl)].filter(Boolean); };
        var lay = pxLayout(S, pxKid(tc, "txBody"), srcOf, Math.max(w - mL - mR, 10));
        return {
          x: x, w: w, mL: mL, mR: mR, mT: mT, mB: mB, lay: lay, h: lay.height + mT + mB,
          anchor: tcPr ? tcPr.getAttribute("anchor") || "" : "",
          fill: pxCellFill(tcPr, S.th, defStyle, head, r - (firstRow ? 1 : 0)),
          border: pxCellBorder(tcPr, S.th, defStyle)
        };
      });
      return { h: (+tr.getAttribute("h") || 0) * T.sy / PX_E, cells: cells };
    });
    var heights = rows.map(function (row) {
      return Math.max(row.h, row.cells.reduce(function (m, c) { return c ? Math.max(m, c.h) : m; }, 0));
    });
    var y = box.t;
    rows.forEach(function (row, r) {
      var rh = heights[r];
      row.cells.forEach(function (c) {
        if (!c) return;
        if (c.fill || c.border) S.page.drawRectangle({
          x: c.x, y: S.H - y - rh, width: c.w, height: rh,
          color: c.fill ? pxRgb(c.fill) : undefined,
          borderColor: c.border ? pxRgb(c.border.color) : undefined,
          borderWidth: c.border ? c.border.w : 0
        });
        pxDrawLayout(S, c.lay, c.x + c.mL, y + c.mT, rh - c.mT - c.mB, c.anchor);
      });
      y += rh;
    });
  }
  function pxFrame(S, G, gf, T) {
    var box = pxBox(T, pxKid(gf, "xfrm"));
    var gd = gf.getElementsByTagNameNS("*", "graphicData")[0] || null;
    if (!box || !gd) return null;
    var tbl = pxKid(gd, "tbl");
    if (tbl) return pxTable(S, box, tbl, T);
    var uri = gd.getAttribute("uri") || "";
    if (/chart/i.test(uri)) pxLabel(S, box, "[bagan]");
    else if (/diagram/i.test(uri)) pxLabel(S, box, "[diagram]");
    return null;
  }
  // Grup: transform anak diturunkan dari off, ext, chOff, dan chExt.
  function pxGroup(S, G, el, T, rels, mode) {
    var xf = pxKid(pxKid(el, "grpSpPr"), "xfrm"), nT = T;
    var off = pxKid(xf, "off"), ext = pxKid(xf, "ext"), co = pxKid(xf, "chOff"), ce = pxKid(xf, "chExt");
    if (off && ext && co && ce) {
      var gsx = (+ce.getAttribute("cx") ? +ext.getAttribute("cx") / +ce.getAttribute("cx") : 1);
      var gsy = (+ce.getAttribute("cy") ? +ext.getAttribute("cy") / +ce.getAttribute("cy") : 1);
      var gox = +off.getAttribute("x") - (+co.getAttribute("x")) * gsx, goy = +off.getAttribute("y") - (+co.getAttribute("y")) * gsy;
      nT = { ox: T.ox + gox * T.sx, oy: T.oy + goy * T.sy, sx: gsx * T.sx, sy: gsy * T.sy };
    }
    return pxTree(S, G, el, nT, rels, mode);
  }
  function pxNode(S, G, el, T, rels, mode) {
    switch (el.localName) {
      case "sp": return pxSp(S, G, el, T, rels, mode);
      case "pic": return pxPic(S, G, el, T, rels);
      case "cxnSp": return pxCxn(S, el, T);
      case "grpSp": return pxGroup(S, G, el, T, rels, mode);
      case "graphicFrame": return pxFrame(S, G, el, T);
      default: return null;
    }
  }
  function pxTree(S, G, tree, T, rels, mode) {
    if (!tree) return Promise.resolve();
    return Array.prototype.filter.call(tree.childNodes, function (c) { return c.nodeType === 1; })
      .reduce(function (p, el) { return p.then(function () { return pxNode(S, G, el, T, rels, mode); }); }, Promise.resolve());
  }
  function pxTreeOf(root) { return root ? pxKid(pxKid(root, "cSld"), "spTree") : null; }
  // Latar: warna solid, gradien (warna pertama), atau gambar.
  function pxDrawBg(S, G, bgEl, rels) {
    if (!bgEl) return Promise.resolve();
    var pr = pxKid(bgEl, "bgPr"), ref = pxKid(bgEl, "bgRef");
    var color = null, imgPath = "";
    if (pr) {
      var sf = pxKid(pr, "solidFill");
      if (sf) color = pxColor(pxFirst(sf), S.th);
      var gf = pxKid(pr, "gradFill");
      if (gf) { var gs = pxFirst(pxKid(gf, "gsLst")); color = gs ? pxColor(pxFirst(gs), S.th) : null; }
      var bf = pxKid(pr, "blipFill");
      if (bf) { var rid = pxRid(pxKid(bf, "blip"), "embed"); imgPath = rels[rid] ? rels[rid].path : ""; }
    } else if (ref) color = pxColor(pxFirst(ref), S.th);
    if (imgPath) return pxImage(G, imgPath).then(function (img) { if (img) S.page.drawImage(img, { x: 0, y: 0, width: S.W, height: S.H }); });
    if (color) S.page.drawRectangle({ x: 0, y: 0, width: S.W, height: S.H, color: pxRgb(color) });
    return Promise.resolve();
  }
  function pxRenderSlide(G, path) {
    return pxChain(G, path).then(function (ch) {
      var sRoot = ch.sdom ? ch.sdom.documentElement : null, lRoot = ch.ldom ? ch.ldom.documentElement : null, mRoot = ch.mdom ? ch.mdom.documentElement : null;
      var tx = pxKid(mRoot, "txStyles");
      var S = {
        doc: G.doc, page: G.doc.addPage([G.W, G.H]), W: G.W, H: G.H, F: G.F, th: ch.th, fs: 1, lnRed: 0, presDef: G.presDef,
        txTitle: pxKid(tx, "titleStyle"), txBody: pxKid(tx, "bodyStyle"),
        lay: pxTreeOf(lRoot), mas: pxTreeOf(mRoot)
      };
      var T = { ox: 0, oy: 0, sx: 1, sy: 1 };
      var showSlide = sRoot.getAttribute("showMasterSp") !== "0";
      var showLay = !lRoot || lRoot.getAttribute("showMasterSp") !== "0";
      var bgSrc = [[sRoot, ch.srels], [lRoot, ch.lrels], [mRoot, ch.mrels]].filter(function (x) {
        return x[0] && pxKid(pxKid(x[0], "cSld"), "bg");
      })[0];
      return pxDrawBg(S, G, bgSrc ? pxKid(pxKid(bgSrc[0], "cSld"), "bg") : null, bgSrc ? bgSrc[1] : {})
        .then(function () { if (showSlide && showLay) return pxTree(S, G, S.mas, T, ch.mrels, "deco"); })
        .then(function () { if (showSlide) return pxTree(S, G, S.lay, T, ch.lrels, "deco"); })
        .then(function () { return pxTree(S, G, pxTreeOf(sRoot), T, ch.srels, "slide"); });
    });
  }
  // Fungsi utama: baca presentasi, lalu render setiap slide ke satu halaman PDF.
  function pptxToPdf(item, o, ctx) {
    var base = baseName(item.file.name);
    return readZip(item.file, "PPTX").then(function (zip) {
      var G = { zip: zip, parts: {}, imgs: {}, doc: null, W: 960, H: 540, F: null, presDef: null, slides: [] };
      return pxPart(G, "ppt/presentation.xml").then(function (pres) {
        if (!pres) throw KError("File ini bukan PPTX yang valid.");
        var root = pres.documentElement, sz = pxKid(root, "sldSz");
        if (sz) {
          var cx = +sz.getAttribute("cx") / PX_E, cy = +sz.getAttribute("cy") / PX_E;
          if (cx > 100 && cy > 100) { G.W = cx; G.H = cy; }
        }
        G.presDef = pxKid(root, "defaultTextStyle");
        return pxRelsOf(G, "ppt/presentation.xml").then(function (prels) {
          G.slides = pxKids(pxKid(root, "sldIdLst"), "sldId").map(function (s) {
            var rid = pxRid(s, "id");
            return prels[rid] ? prels[rid].path : "";
          }).filter(function (p) { return p && zip.file(p); });
          if (!G.slides.length) throw KError("Tidak ada slide yang bisa dibaca dari PPTX ini.");
          ctx.progress(0.1);
          return loadPdfLib();
        });
      }).then(function () {
        var P = window.PDFLib;
        return P.PDFDocument.create().then(function (doc) {
          G.doc = doc;
          var names = ["Helvetica", "HelveticaBold", "HelveticaOblique", "HelveticaBoldOblique", "TimesRoman", "TimesRomanBold", "TimesRomanItalic", "TimesRomanBoldItalic"];
          return Promise.all(names.map(function (n) { return doc.embedFont(P.StandardFonts[n]); })).then(function (f) {
            G.F = { sans: { r: f[0], b: f[1], i: f[2], bi: f[3] }, serif: { r: f[4], b: f[5], i: f[6], bi: f[7] } };
            return G.slides.reduce(function (p, path, idx) {
              return p.then(function () { return pxRenderSlide(G, path); }).then(function () {
                ctx.progress(0.1 + 0.8 * (idx + 1) / G.slides.length);
              });
            }, Promise.resolve());
          }).then(function () { return doc.save(); });
        });
      });
    }).then(function (bytes) {
      ctx.progress(1);
      return {
        blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf",
        note: "Teks, bentuk sederhana, gambar, dan tabel ikut. Animasi, transisi, video, dan catatan presenter tidak ikut. Bagan dan SmartArt jadi label. Font Helvetica atau Times."
      };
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
  // TXT ke DOCX: tiap baris jadi paragraf. Paket OOXML minimal, dibuat dengan JSZip.
  function buildDocx(lines) {
    // Baris: string biasa, atau { text, bold: true } untuk paragraf tebal (judul Markdown).
    var paras = lines.map(function (ln) {
      var bold = typeof ln === "object";
      var t = (bold ? ln.text : ln).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
      if (!t) return "<w:p/>";
      var rpr = bold ? "<w:rPr><w:b/></w:rPr>" : "";
      return '<w:p><w:r>' + rpr + '<w:t xml:space="preserve">' + escXml(t) + "</w:t></w:r></w:p>";
    }).join("");
    var XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var files = {
      "[Content_Types].xml": XH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      "_rels/.rels": XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      "word/document.xml": XH + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + paras + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>'
    };
    return loadJSZip().then(function () {
      var zip = new window.JSZip();
      Object.keys(files).forEach(function (k) { zip.file(k, files[k]); });
      return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
    });
  }
  // ---- DOCX ke PDF di browser: paragraf, gaya dasar, daftar, tabel, dan gambar JPG/PNG ----
  var W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  var A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main";
  var R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  var WP_NS = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
  var DOCX_SERIF = /times|georgia|cambria|garamond|palatino|antiqua|century|minion/i;
  function wEls(el, name) {
    return Array.prototype.filter.call(el ? el.childNodes : [], function (c) { return c.nodeType === 1 && c.localName === name && c.namespaceURI === W_NS; });
  }
  function wEl(el, name) { return wEls(el, name)[0] || null; }
  function wVal(el, name) { var k = wEl(el, name); return k ? k.getAttributeNS(W_NS, "val") || "" : null; }
  function wFlag(rpr, name) {
    var k = wEl(rpr, name);
    if (!k) return false;
    var v = k.getAttributeNS(W_NS, "val");
    return !(v === "0" || v === "false" || v === "off");
  }
  function wTwips(s) { var n = parseFloat(s); return isFinite(n) ? n / 20 : 0; }
  function wAttr(el, name) { return el ? el.getAttributeNS(W_NS, name) || "" : ""; }
  function docxSafe(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[^\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, "?");
  }
  function hexRgb(h) {
    var p = window.PDFLib.rgb;
    return p(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
  }
  // Isi run: teks, tab, pemisah baris/halaman, dan gambar inline. Teks kotak (text box) tidak ikut.
  function docxRunContent(el, st, out) {
    Array.prototype.forEach.call(el.childNodes, function (c) {
      if (c.nodeType !== 1) return;
      if (c.namespaceURI === W_NS) {
        var n = c.localName;
        if (n === "t") out.push({ t: c.textContent, st: st });
        else if (n === "tab") out.push({ t: "    ", st: st });
        else if (n === "noBreakHyphen") out.push({ t: "-", st: st });
        else if (n === "br" || n === "cr") out.push({ br: c.getAttributeNS(W_NS, "type") === "page" ? "page" : "line" });
        else if (n === "drawing") {
          var blip = c.getElementsByTagNameNS(A_NS, "blip")[0], ext = c.getElementsByTagNameNS(WP_NS, "extent")[0];
          out.push({ img: blip ? blip.getAttributeNS(R_NS, "embed") : "", cx: ext ? +ext.getAttribute("cx") : 0, cy: ext ? +ext.getAttribute("cy") : 0 });
        }
      } else if (c.localName === "AlternateContent") {
        var choice = Array.prototype.filter.call(c.childNodes, function (x) { return x.nodeType === 1 && x.localName === "Choice"; })[0];
        if (choice) docxRunContent(choice, st, out);
      }
    });
  }
  // Paragraf dan pembungkusnya (hyperlink, ins, sdt). Bagian yang dihapus (del) dilewati.
  function docxInline(el, out) {
    Array.prototype.forEach.call(el.childNodes, function (c) {
      if (c.nodeType !== 1 || c.namespaceURI !== W_NS) return;
      if (c.localName === "r") {
        var rpr = wEl(c, "rPr"), u = wVal(rpr, "u");
        var sz = parseInt(wVal(rpr, "sz") || "0", 10) / 2;
        var col = wVal(rpr, "color");
        var st = {
          b: wFlag(rpr, "b"), i: wFlag(rpr, "i"), u: u !== null && u !== "none",
          sz: sz || 0, color: col && col !== "auto" && /^[0-9a-f]{6}$/i.test(col) ? col : ""
        };
        docxRunContent(c, st, out);
      } else if (/^(hyperlink|ins|smartTag|sdt|sdtContent|fldSimple|customXml)$/.test(c.localName)) {
        docxInline(c, out);
      }
    });
  }
  // Gaya dasar paragraf: judul (Heading1-6, Title), rata, indent, jarak, dan daftar.
  function docxParaInfo(p) {
    var ppr = wEl(p, "pPr"), style = wVal(ppr, "pStyle") || "";
    var head = /^Heading\s?(\d)$/i.exec(style), title = /^(Title|Judul)$/i.test(style);
    var size = 11, bold = false;
    if (head) { size = [0, 16, 14, 12.5, 11, 11, 11][Math.min(+head[1], 6)]; bold = true; }
    if (title) { size = 22; bold = true; }
    var jc = wVal(ppr, "jc") || "left";
    var align = /^(center)$/.test(jc) ? "center" : /^(right|end)$/.test(jc) ? "right" : "left";
    var ind = wEl(ppr, "ind"), sp = wEl(ppr, "spacing");
    var left = ind ? wTwips(wAttr(ind, "left") || wAttr(ind, "start")) : 0;
    var first = ind ? wTwips(wAttr(ind, "firstLine")) - wTwips(wAttr(ind, "hanging")) : 0;
    var list = !!wEl(ppr, "numPr") || /^List(Bullet|Number)/i.test(style);
    if (list && !ind) { left = 18; first = -12; } // butir: bullet menggantung
    var before = sp && wAttr(sp, "before") ? wTwips(wAttr(sp, "before")) : (head || title ? 10 : 0);
    var after = sp && wAttr(sp, "after") ? wTwips(wAttr(sp, "after")) : 6;
    var lineVal = sp && wAttr(sp, "line") && wAttr(sp, "lineRule") !== "exact" ? +wAttr(sp, "line") / 240 : 1;
    return {
      base: { size: size, b: bold, i: false }, align: align, left: left, first: first, list: list,
      before: before, after: after, factor: Math.max(0.8, Math.min(lineVal, 3)), pageBefore: !!wEl(ppr, "pageBreakBefore")
    };
  }
  // Token: spasi, kata (dengan font dan ukuran), atau penanda baris, halaman, dan gambar.
  function docxTokens(items, base, F) {
    var toks = [];
    items.forEach(function (it) {
      if (it.br) { toks.push({ kind: it.br === "page" ? "page" : "br" }); return; }
      if (it.img !== undefined) {
        if (F.images[it.img]) toks.push({ kind: "img", id: it.img, cx: it.cx, cy: it.cy });
        else toks.push({ kind: "word", txt: "[gambar]", font: F.bi, size: base.size, color: "", u: false, w: F.bi.widthOfTextAtSize("[gambar]", base.size) });
        return;
      }
      var st = it.st || {}, size = st.sz || base.size;
      var bold = st.b || base.b, ital = st.i || base.i;
      var font = F[bold && ital ? "bi" : bold ? "b" : ital ? "i" : "r"];
      (docxSafe(it.t).match(/ +|[^ ]+/g) || []).forEach(function (part) {
        toks.push({ kind: part.charAt(0) === " " ? "space" : "word", txt: part, font: font, size: size, color: st.color, u: st.u, w: font.widthOfTextAtSize(part, size) });
      });
    });
    return toks;
  }
  // Token dibungkus jadi baris dengan lebar tetap. Kata yang lebih lebar dari baris dipecah per karakter.
  function docxWrap(toks, width, base) {
    var lines = [], cur = null;
    width = Math.max(width, 40); // indent yang terlalu besar tidak boleh membuat lebar negatif
    function newLine() { cur = { kind: "text", toks: [], w: 0, size: base.size }; lines.push(cur); }
    function trim() {
      while (cur.toks.length && cur.toks[cur.toks.length - 1].kind === "space") { cur.w -= cur.toks.pop().w; }
    }
    function add(tk) { cur.toks.push(tk); cur.w += tk.w; if (tk.size > cur.size) cur.size = tk.size; }
    newLine();
    toks.forEach(function (tk) {
      if (tk.kind === "page" || tk.kind === "img") {
        if (!cur.toks.length && lines[lines.length - 1] === cur) lines.pop();
        lines.push(tk.kind === "page" ? { kind: "page" } : { kind: "img", tk: tk });
        newLine();
        return;
      }
      if (tk.kind === "br") { newLine(); return; }
      if (tk.kind === "space") { if (cur.toks.length) add(tk); return; }
      if (tk.w > width) {
        tk.txt.split("").forEach(function (ch) {
          var cw = tk.font.widthOfTextAtSize(ch, tk.size);
          if (cur.w + cw > width && cur.toks.length) { trim(); newLine(); }
          add({ kind: "word", txt: ch, font: tk.font, size: tk.size, color: tk.color, u: tk.u, w: cw });
        });
        return;
      }
      if (cur.w + tk.w > width && cur.toks.length) { trim(); newLine(); }
      add(tk);
    });
    trim();
    return lines;
  }
  // Satu baris teks digambar di posisi top (dari atas halaman). Mengembalikan tinggi baris.
  function docxDrawLine(L, line, x0, width, align, top) {
    var size = line.size || 11, lh = size * 1.2 * L.factor, baseY = L.pageH - (top + size * 0.95);
    var w = 0;
    line.toks.forEach(function (t) { w += t.w; });
    var x = x0 + (align === "center" ? (width - w) / 2 : align === "right" ? width - w : 0);
    line.toks.forEach(function (t) {
      if (t.kind !== "space") {
        var opts = { x: x, y: baseY, size: t.size, font: t.font };
        if (t.color) opts.color = hexRgb(t.color);
        L.page.drawText(t.txt, opts);
        if (t.u) L.page.drawLine({ start: { x: x, y: baseY - 1.5 }, end: { x: x + t.w, y: baseY - 1.5 }, thickness: 0.6 });
      }
      x += t.w;
    });
    return lh;
  }
  function docxNewPage(L) { L.page = L.doc.addPage([L.pageW, L.pageH]); L.top = L.mT; }
  function docxEnsure(L, h) { if (L.top + h > L.pageH - L.mB && L.top > L.mT) docxNewPage(L); }
  function docxDrawImage(L, tk, x0, width, align) {
    var img = L.images[tk.id];
    var wpt = tk.cx / 12700, hpt = tk.cy / 12700;
    if (!(wpt > 0 && hpt > 0)) { wpt = img.width * 0.75; hpt = img.height * 0.75; }
    if (wpt > width) { hpt *= width / wpt; wpt = width; }
    var maxH = L.pageH - L.mT - L.mB;
    if (hpt > maxH) { wpt *= maxH / hpt; hpt = maxH; }
    docxEnsure(L, hpt);
    var x = x0 + (align === "center" ? (width - wpt) / 2 : align === "right" ? width - wpt : 0);
    L.page.drawImage(img, { x: x, y: L.pageH - L.top - hpt, width: wpt, height: hpt });
    L.top += hpt;
  }
  // Paragraf biasa di body atau di dalam sel tabel. Dalam sel, gambar dan pemisah halaman dilewati.
  function docxLayoutPara(L, p, width) {
    var info = docxParaInfo(p), items = [];
    docxInline(p, items);
    var toks = docxTokens(items, info.base, L);
    if (info.list) {
      toks.unshift({ kind: "space", txt: " ", font: L.r, size: info.base.size, w: L.r.widthOfTextAtSize(" ", info.base.size) });
      toks.unshift({ kind: "word", txt: "\u2022", font: L.r, size: info.base.size, color: "", u: false, w: L.r.widthOfTextAtSize("\u2022", info.base.size) });
    }
    var lines = docxWrap(toks, width - info.left, info.base);
    return { info: info, lines: lines };
  }
  function docxPara(L, p) {
    var lay = docxLayoutPara(L, p, L.contentW);
    var info = lay.info;
    if (info.pageBefore && L.top > L.mT) docxNewPage(L);
    L.top += info.before;
    L.factor = info.factor;
    lay.lines.forEach(function (line, idx) {
      if (line.kind === "page") { docxNewPage(L); return; }
      if (line.kind === "img") { docxDrawImage(L, line.tk, L.mL + info.left, L.contentW - info.left, info.align); return; }
      var x0 = L.mL + info.left + (idx === 0 ? info.first : 0);
      var lh = (line.toks.length ? line.size : info.base.size) * 1.2 * info.factor;
      docxEnsure(L, lh);
      docxDrawLine(L, line, x0, L.contentW - info.left - (idx === 0 ? info.first : 0), info.align, L.top);
      L.top += lh;
    });
    L.factor = 1;
    L.top += info.after;
  }
  function docxFill(tc) {
    var tcpr = wEl(tc, "tcPr"), shd = wEl(tcpr, "shd"), f = shd ? shd.getAttributeNS(W_NS, "fill") : "";
    return f && f !== "auto" && /^[0-9a-f]{6}$/i.test(f) ? f : "";
  }
  // Tabel: lebar kolom dari tblGrid, gridSpan, warna sel, dan garis tipis. Baris tidak dipecah di tengah.
  function docxTable(L, tbl) {
    var grid = wEls(wEl(tbl, "tblGrid"), "gridCol").map(function (g) { return wTwips(g.getAttributeNS(W_NS, "w")); });
    var total = grid.reduce(function (a, b) { return a + b; }, 0);
    var widths = grid.length && total > 0 ? grid.map(function (w) { return total > L.contentW ? w * L.contentW / total : w; }) : [L.contentW];
    var PAD = 4;
    wEls(tbl, "tr").forEach(function (tr) {
      var col = 0, cells = wEls(tr, "tc").map(function (tc) {
        var tcpr = wEl(tc, "tcPr"), span = Math.max(1, parseInt(wVal(tcpr, "gridSpan") || "1", 10) || 1);
        var x = 0, w = 0;
        for (var k = 0; k < col && k < widths.length; k++) x += widths[k];
        for (var j = col; j < col + span && j < widths.length; j++) w += widths[j];
        if (!w) w = widths[widths.length - 1];
        col += span;
        var inner = w - 2 * PAD, lines = [], h = 0;
        wEls(tc, "p").forEach(function (p) {
          var lay = docxLayoutPara(L, p, inner);
          h += lay.info.before;
          lay.lines.forEach(function (line) {
            if (line.kind !== "text") return;
            var lh = (line.toks.length ? line.size : lay.info.base.size) * 1.2 * lay.info.factor;
            lines.push({ line: line, x: lay.info.left, align: lay.info.align, lh: lh, factor: lay.info.factor });
            h += lh;
          });
          h += lay.info.after;
        });
        return { x: x, w: w, fill: docxFill(tc), lines: lines, h: h };
      });
      var rowH = Math.max(12, Math.max.apply(null, cells.map(function (c) { return c.h; }).concat([0]))) + 2 * PAD;
      docxEnsure(L, rowH);
      cells.forEach(function (c) {
        var x = L.mL + c.x, y = L.pageH - L.top - rowH;
        L.page.drawRectangle({ x: x, y: y, width: c.w, height: rowH, color: c.fill ? hexRgb(c.fill) : undefined, borderColor: window.PDFLib.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
        var ty = L.top + PAD;
        c.lines.forEach(function (ln) {
          L.factor = ln.factor;
          docxDrawLine(L, ln.line, x + PAD + ln.x, c.w - 2 * PAD - ln.x, ln.align, ty);
          L.factor = 1;
          ty += ln.lh;
        });
      });
      L.top += rowH;
    });
    L.top += 6;
  }
  function docxBody(L, parent) {
    Array.prototype.forEach.call(parent.childNodes, function (el) {
      if (el.nodeType !== 1 || el.namespaceURI !== W_NS) return;
      if (el.localName === "p") docxPara(L, el);
      else if (el.localName === "tbl") docxTable(L, el);
      else if (el.localName === "sdt") { var c = wEl(el, "sdtContent"); if (c) docxBody(L, c); }
    });
  }
  // Gambar JPG dan PNG di word/media ditanam ke PDF. Format lain (EMF, GIF, dll.) diganti teks [gambar].
  function docxEmbedImages(zip, dom, rels, pdfDoc) {
    var ids = {};
    Array.prototype.forEach.call(dom.getElementsByTagNameNS(A_NS, "blip"), function (b) {
      var id = b.getAttributeNS(R_NS, "embed");
      if (id) ids[id] = true;
    });
    var out = {};
    return Object.keys(ids).reduce(function (p, id) {
      return p.then(function () {
        var target = rels[id] || "", path = target.charAt(0) === "/" ? target.slice(1) : "word/" + target;
        var f = zip.file(path), ext = (target.split(".").pop() || "").toLowerCase();
        if (!f || !/^(png|jpe?g)$/.test(ext)) return;
        return f.async("uint8array").then(function (bytes) {
          return (ext === "png" ? pdfDoc.embedPng(bytes) : pdfDoc.embedJpg(bytes)).then(function (img) { out[id] = img; });
        }).catch(function () {});
      });
    }, Promise.resolve()).then(function () { return out; });
  }
  function docxToPdf(item, o, ctx) {
    var base = baseName(item.file.name);
    return readZip(item.file, "DOCX").then(function (zip) {
      var entry = zip.file("word/document.xml");
      if (!entry) throw KError("File ini bukan DOCX yang valid.");
      var textOf = function (name) { var f = zip.file(name); return f ? f.async("string") : Promise.resolve("<r/>"); };
      return Promise.all([entry.async("string"), textOf("word/_rels/document.xml.rels"), textOf("word/styles.xml")]).then(function (parts) {
        var dom = new DOMParser().parseFromString(parts[0], "application/xml");
        if (dom.querySelector("parsererror")) throw KError("Isi DOCX rusak.");
        var rdom = new DOMParser().parseFromString(parts[1], "application/xml"), rels = {};
        Array.prototype.forEach.call(rdom.getElementsByTagName("Relationship"), function (r) { rels[r.getAttribute("Id")] = r.getAttribute("Target"); });
        var body = dom.getElementsByTagNameNS(W_NS, "body")[0];
        if (!body) throw KError("File ini bukan DOCX yang valid.");
        var sect = wEls(body, "sectPr").pop() || null, pg = wEl(sect, "pgSz"), mg = wEl(sect, "pgMar");
        var pageW = pg ? wTwips(wAttr(pg, "w")) : 595.28, pageH = pg ? wTwips(wAttr(pg, "h")) : 841.89;
        if (!(pageW > 100 && pageH > 100)) { pageW = 595.28; pageH = 841.89; }
        var mT = mg ? wTwips(wAttr(mg, "top")) : 72, mB = mg ? wTwips(wAttr(mg, "bottom")) : 72;
        var mL = mg ? wTwips(wAttr(mg, "left")) : 72, mR = mg ? wTwips(wAttr(mg, "right")) : 72;
        // Font serif dipilih dari font isi dokumen, atau dari gaya Normal kalau isi tidak menyebut font.
        var sdom = new DOMParser().parseFromString(parts[2], "application/xml");
        var normal = Array.prototype.filter.call(sdom.getElementsByTagNameNS(W_NS, "style"), function (s) {
          return s.getAttributeNS(W_NS, "styleId") === "Normal";
        })[0];
        var face = wAttr(dom.getElementsByTagNameNS(W_NS, "rFonts")[0], "ascii") || wAttr(normal ? normal.getElementsByTagNameNS(W_NS, "rFonts")[0] : null, "ascii");
        var serif = DOCX_SERIF.test(face);
        if (!dom.getElementsByTagNameNS(W_NS, "p").length) throw KError("Tidak ada teks yang bisa diambil dari DOCX ini.");
        ctx.progress(0.1);
        return loadPdfLib().then(function () {
          var P = window.PDFLib;
          return P.PDFDocument.create().then(function (pdfDoc) {
            var fk = serif ? ["TimesRoman", "TimesRomanBold", "TimesRomanItalic", "TimesRomanBoldItalic"] : ["Helvetica", "HelveticaBold", "HelveticaOblique", "HelveticaBoldOblique"];
            return Promise.all([
              pdfDoc.embedFont(P.StandardFonts[fk[0]]), pdfDoc.embedFont(P.StandardFonts[fk[1]]),
              pdfDoc.embedFont(P.StandardFonts[fk[2]]), pdfDoc.embedFont(P.StandardFonts[fk[3]])
            ]).then(function (fonts) {
              return docxEmbedImages(zip, dom, rels, pdfDoc).then(function (images) {
                ctx.progress(0.3);
                var L = {
                  doc: pdfDoc, page: null, pageW: pageW, pageH: pageH, mT: mT, mB: mB, mL: mL,
                  contentW: pageW - mL - mR, top: mT, factor: 1, images: images,
                  r: fonts[0], b: fonts[1], i: fonts[2], bi: fonts[3]
                };
                docxNewPage(L);
                docxBody(L, body);
                ctx.progress(0.9);
                return pdfDoc.save();
              });
            });
          });
        });
      });
    }).then(function (bytes) {
      ctx.progress(1);
      return {
        blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf",
        note: "Teks, tebal, miring, judul, daftar, tabel, dan gambar JPG/PNG ikut. Header, footer, dan bagan tidak ikut. Font " + "Helvetica atau Times."
      };
    });
  }
  // ---- PDF teks: pdf.js dimuat dari vendor/ (modul ESM), tanpa server ----
  var pdfjsPromise = null;
  function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(APP_ROOT + "vendor/pdf.min.mjs").then(function (m) {
        m.GlobalWorkerOptions.workerSrc = APP_ROOT + "vendor/pdf.worker.min.mjs";
        return m;
      }).catch(function () {
        pdfjsPromise = null;
        throw KError("Gagal memuat pembaca PDF. Coba muat ulang halaman.");
      });
    }
    return pdfjsPromise;
  }
  // Item teks dikelompokkan per baris berdasarkan posisi y, lalu diurutkan dari atas.
  function itemsToLines(items) {
    var rows = [];
    items.forEach(function (it) {
      if (!it.str) return;
      var x = it.transform[4], y = it.transform[5], row = null;
      for (var i = 0; i < rows.length; i++) { if (Math.abs(rows[i].y - y) < 3) { row = rows[i]; break; } }
      if (!row) { row = { y: y, parts: [] }; rows.push(row); }
      row.parts.push({ x: x, w: it.width || 0, s: it.str });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (r) {
      r.parts.sort(function (a, b) { return a.x - b.x; });
      var line = "", end = null;
      r.parts.forEach(function (p) {
        if (end !== null && p.x - end > 2) line += " ";
        line += p.s;
        end = p.x + p.w;
      });
      return line.replace(/[ \t]+/g, " ").trim();
    }).filter(function (l) { return l.length; });
  }
  // Teks per halaman. Halaman tanpa teks (hasil scan) jadi array kosong.
  function pdfPageLines(file) {
    return loadPdfJs().then(function (pdfjs) {
      return file.arrayBuffer().then(function (buf) {
        return pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise.catch(function (e) {
          if (e && e.name === "PasswordException") throw KError("PDF ini dikunci password.");
          throw KError("Gagal membaca PDF. Pastikan file tidak rusak.");
        }).then(function (doc) {
          var pages = [];
          function next(n) {
            if (n > doc.numPages) return Promise.resolve(pages);
            return doc.getPage(n).then(function (page) { return page.getTextContent(); }).then(function (tc) {
              pages.push(itemsToLines(tc.items));
              return next(n + 1);
            });
          }
          return next(1);
        });
      });
    });
  }
  // Teks jadi PDF A4 dengan font Helvetica. Dipakai TXT, EPUB, dan FB2 ke PDF.
  function textToPdfBytes(text, ctx) {
    return loadPdfLib().then(function () {
      var P = window.PDFLib;
      return P.PDFDocument.create().then(function (doc) {
        return doc.embedFont(P.StandardFonts.Helvetica).then(function (font) {
          var size = 11, lineH = 15, margin = 56, W = 595.28, H = 841.89;
          var rows = wrapPdfLines(font, text, size, W - 2 * margin);
          var perPage = Math.floor((H - 2 * margin) / lineH);
          if (!rows.length) doc.addPage([W, H]);
          for (var i = 0; i < rows.length; i += perPage) {
            var page = doc.addPage([W, H]);
            rows.slice(i, i + perPage).forEach(function (row, j) {
              if (row) page.drawText(row, { x: margin, y: H - margin - size - j * lineH, size: size, font: font });
            });
          }
          ctx.progress(1);
          return doc.save();
        });
      });
    });
  }
  // Baris teks dibungkus sesuai lebar halaman. Karakter di luar WinAnsi (font Helvetica) diganti "?".
  function wrapPdfLines(font, text, size, maxW) {
    var out = [];
    function w(s) { return font.widthOfTextAtSize(s, size); }
    text.replace(/^﻿/, "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\t/g, "    ").replace(/[^\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, "?");
      if (!line.trim()) { out.push(""); return; }
      var cur = "";
      line.split(" ").forEach(function (word) {
        var t = cur ? cur + " " + word : word;
        if (w(t) <= maxW) { cur = t; return; }
        if (cur) out.push(cur);
        // kata yang lebih lebar dari baris dipotong per karakter
        while (w(word) > maxW && word.length > 1) {
          var k = word.length;
          while (k > 1 && w(word.slice(0, k)) > maxW) k--;
          out.push(word.slice(0, k));
          word = word.slice(k);
        }
        cur = word;
      });
      out.push(cur);
    });
    // Baris kosong di akhir tidak membuat halaman kosong.
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  }
  // ---- kompres DOCX/PPTX: gambar di word/media atau ppt/media diperkecil (meniru server) ----
  // Gambar diperkecil dengan canvas. PNG yang tidak perlu diperkecil dibiarkan.
  function shrinkImage(bytes, isPng, quality, maxSide) {
    var mime = isPng ? "image/png" : "image/jpeg";
    return createImageBitmap(new Blob([bytes], { type: mime })).then(function (bmp) {
      var closeBmp = function () { if (bmp.close) bmp.close(); };
      if (bmp.width * bmp.height > 60000000) { closeBmp(); return null; }
      var s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      if (isPng && s === 1) { closeBmp(); return null; }
      var w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
      var c = document.createElement("canvas");
      c.width = w; c.height = h;
      var g = c.getContext("2d");
      if (!isPng) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }
      g.drawImage(bmp, 0, 0, w, h);
      closeBmp();
      return new Promise(function (res) { c.toBlob(res, mime, isPng ? undefined : quality); }).then(function (b) {
        return b ? b.arrayBuffer().then(function (ab) { return new Uint8Array(ab); }) : null;
      });
    }).catch(function () { return null; });
  }
  function ooxmlCompress(item, o, ctx, prefix, ext, mime) {
    var base = baseName(item.file.name);
    var level = (o.server && o.server.level) || "medium";
    var lv = { light: [0.8, 2400], medium: [0.6, 1600], max: [0.4, 1024] }[level] || [0.6, 1600];
    return readZip(item.file, ext.toUpperCase()).then(function (zip) {
      var names = [];
      zip.forEach(function (rel, f) {
        var e = rel.split(".").pop().toLowerCase();
        if (!f.dir && rel.indexOf(prefix) === 0 && (e === "jpg" || e === "jpeg" || e === "png")) names.push(rel);
      });
      return names.reduce(function (p, name, i) {
        return p.then(function () {
          ctx.progress(0.1 + 0.7 * i / (names.length || 1));
          var isPng = /\.png$/i.test(name);
          return zip.file(name).async("uint8array").then(function (bytes) {
            return shrinkImage(bytes, isPng, lv[0], lv[1]).then(function (out) {
              if (out && out.byteLength < bytes.byteLength) zip.file(name, out, { createFolders: false });
            });
          });
        });
      }, Promise.resolve()).then(function () {
        ctx.progress(0.9);
        return zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 9 } });
      });
    }).then(function (bytes) {
      ctx.progress(1);
      return { blob: new Blob([bytes], { type: mime }), name: base + "-kompres." + ext, note: "Ukuran " + fmtSize(item.file.size) + " jadi " + fmtSize(bytes.byteLength) + ". Hanya gambar yang diperkecil." };
    });
  }
  // ---- ODT, ODP, RTF, dan Markdown: teks dan judul ----
  function odfText(node) {
    var s = "";
    node.childNodes.forEach(function (c) {
      if (c.nodeType === 3) { s += c.nodeValue; return; }
      if (c.nodeType !== 1 || c.namespaceURI === NS_DRAW) return; // kotak gambar dilewati
      if (c.namespaceURI === NS_TEXT && c.localName === "s") s += " ".repeat(parseInt(c.getAttributeNS(NS_TEXT, "c"), 10) || 1);
      else if (c.namespaceURI === NS_TEXT && c.localName === "tab") s += "\t";
      else if (c.namespaceURI === NS_TEXT && c.localName === "line-break") s += "\n";
      else s += odfText(c);
    });
    return s;
  }
  function odfXml(zip) {
    var f = zip.file("content.xml");
    if (!f) throw KError("Ini bukan file ODF yang valid. content.xml tidak ditemukan.");
    return f.async("string").then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "application/xml");
      if (doc.querySelector("parsererror")) throw KError("Isi dokumen ODF rusak.");
      return doc;
    });
  }
  function odfParas(zip) {
    return odfXml(zip).then(function (doc) {
      var out = [], els = doc.getElementsByTagNameNS(NS_TEXT, "*");
      for (var i = 0; i < els.length; i++) {
        var el = els[i], isH = el.localName === "h";
        if (el.localName !== "p" && !isH) continue;
        var text = odfText(el).replace(/\s+$/, "");
        if (text) out.push({ text: text, level: isH ? (parseInt(el.getAttributeNS(NS_TEXT, "outline-level"), 10) || 1) : 0 });
      }
      return out;
    });
  }
  // Catatan pembicara ada di dalam halaman, tapi tidak ikut.
  function inNotes(el, page) {
    for (var p = el.parentNode; p && p !== page; p = p.parentNode) {
      if (p.namespaceURI === NS_PRES && p.localName === "notes") return true;
    }
    return false;
  }
  function odpSlides(zip) {
    return odfXml(zip).then(function (doc) {
      var pages = doc.getElementsByTagNameNS(NS_DRAW, "page"), slides = [];
      for (var i = 0; i < pages.length; i++) {
        var page = pages[i], lines = [], els = page.getElementsByTagNameNS(NS_TEXT, "*");
        for (var j = 0; j < els.length; j++) {
          var el = els[j];
          if ((el.localName !== "p" && el.localName !== "h") || inNotes(el, page)) continue;
          var t = odfText(el).replace(/\s+$/, "");
          if (t) lines.push(t);
        }
        slides.push(lines);
      }
      return slides;
    });
  }
  // RTF: buang tabel font, warna, dan gambar. Kode Unicode dan \'hh dibaca.
  var RTF_SKIP = { fonttbl: 1, colortbl: 1, stylesheet: 1, info: 1, pict: 1, object: 1, header: 1, footer: 1, headerl: 1, headerr: 1, footerl: 1, footerr: 1, fldinst: 1, themedata: 1, colorschememapping: 1, listtable: 1, listoverridetable: 1, rsidtbl: 1, generator: 1, xmlnstbl: 1, filetbl: 1 };
  var CP1252_HI = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
  function cp1252(b) { return b >= 0x80 && b < 0xA0 ? (CP1252_HI[b - 0x80] || b) : b; }
  function rtfToText(src) {
    if (!/^\s*\{\\rtf/.test(src)) throw KError("Ini bukan file RTF yang valid.");
    var out = "", stack = [], skip = false, uc = 1, fallback = 0, first = false, i = 0;
    function emit(ch) {
      if (fallback > 0) { fallback--; return; } // karakter cadangan setelah \uN dibuang
      if (!skip) out += ch;
    }
    while (i < src.length) {
      var c = src.charAt(i);
      if (c === "{") { stack.push({ skip: skip, uc: uc }); first = true; i++; continue; }
      if (c === "}") { var st = stack.pop(); if (st) { skip = st.skip; uc = st.uc; } first = false; i++; continue; }
      if (c === "\r" || c === "\n") { i++; continue; }
      if (c !== "\\") { emit(c); first = false; i++; continue; }
      var wasFirst = first, nx = src.charAt(i + 1);
      first = false;
      if (/[a-zA-Z]/.test(nx)) {
        var m = /^\\([a-zA-Z]+)(-?\d+)? ?/.exec(src.substr(i, 64));
        var word = m[1], arg = m[2] === undefined ? null : parseInt(m[2], 10);
        i += m[0].length;
        if (wasFirst && RTF_SKIP[word]) skip = true;
        if (word === "par" || word === "line") emit("\n");
        else if (word === "tab") emit("\t");
        else if (word === "uc") uc = arg === null ? 1 : arg;
        else if (word === "u" && arg !== null) { emit(String.fromCharCode(arg < 0 ? arg + 65536 : arg)); fallback = uc; }
      } else if (nx === "'") {
        emit(String.fromCharCode(cp1252(parseInt(src.substr(i + 2, 2), 16)))); i += 4;
      } else if (nx === "*") { skip = true; i += 2; }
      else if (nx === "\\" || nx === "{" || nx === "}") { emit(nx); i += 2; }
      else if (nx === "\n" || nx === "\r") { emit("\n"); i += 2; }
      else if (nx === "~") { emit("\u00A0"); i += 2; }
      else if (nx === "_") { emit("\u2011"); i += 2; }
      else { i += 2; } // \- dan control symbol lain
    }
    return out;
  }
  function rtfLines(t) {
    var lines = rtfToText(needText(t, "File RTF ini kosong.")).split("\n").map(function (s) { return s.replace(/\s+$/, ""); });
    while (lines.length && !lines[lines.length - 1]) lines.pop(); // baris kosong di akhir dibuang
    return lines;
  }
  function rtfEscape(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i), code = s.charCodeAt(i);
      if (ch === "\\" || ch === "{" || ch === "}") out += "\\" + ch;
      else if (ch === "\t") out += "\\tab ";
      else if (code === 13) continue;
      else if (code < 128) out += ch;
      else out += "\\u" + (code > 32767 ? code - 65536 : code) + "?"; // UTF-16, '?' jadi cadangan
    }
    return out;
  }
  function buildRtf(paras) {
    var body = paras.map(function (p) {
      var t = rtfEscape(p.text);
      return p.bold && t ? "\\b " + t + "\\b0" : t;
    }).join("\\par\n");
    return "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs22\n" + body + "\n}";
  }
  // Markdown: judul dan daftar dipakai. Format lain jadi teks biasa.
  function mdPlainText(s) { return s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*([^*\s][^*]*?)\*/g, "$1").replace(/`([^`]+)`/g, "$1").trim(); }
  function mdToParas(src) {
    return needText(src, "File Markdown ini kosong.").replace(/\r/g, "").split("\n").map(function (ln) {
      var h = /^(#{1,6})\s+(.*)$/.exec(ln);
      if (h) return { text: mdPlainText(h[2]), level: h[1].length, bold: true };
      var li = /^\s*[-*+]\s+(.*)$/.exec(ln);
      if (li) return { text: "• " + mdPlainText(li[1]), level: 0 };
      return { text: mdPlainText(ln), level: 0 };
    });
  }
  // ---------- e-book: EPUB dan FB2 jadi daftar blok (judul dan paragraf) ----------
  var EBOOK_BLOCK = "p,div,li,h1,h2,h3,h4,h5,h6,blockquote,pre,dt,dd,figcaption,td,th,caption,tr,ul,ol,dl,table,section,article,header,footer,aside,figure,main";
  var EBOOK_SKIP = /^(script|style|noscript|template|head|img|svg|math|nav|button|select|input|textarea|iframe|video|audio|object)$/;
  var EBOOK_INLINE = /^(a|abbr|b|bdi|bdo|cite|code|data|dfn|em|font|i|ins|del|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|br)$/;
  function squish(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  // Byte XML dibaca sesuai deklarasi encoding (mis. windows-1251), default UTF-8.
  function xmlBytesText(u8) {
    var head = "";
    for (var i = 0; i < Math.min(u8.length, 200); i++) head += String.fromCharCode(u8[i]);
    var m = /encoding=["']([\w.-]+)["']/i.exec(head);
    try { return new TextDecoder(m ? m[1] : "utf-8").decode(u8); }
    catch (e) { return new TextDecoder("utf-8").decode(u8); }
  }
  // Teks mentah elemen: br jadi spasi, bagian yang dilewati dibuang.
  function rawText(el) {
    var s = "";
    (function g(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) s += c.nodeValue;
        else if (c.nodeType === 1 && !EBOOK_SKIP.test(c.localName.toLowerCase())) {
          if (c.localName.toLowerCase() === "br") s += " "; else g(c);
        }
      }
    })(el);
    return s;
  }
  // Blok dari HTML/XHTML. Elemen tanpa blok di dalamnya jadi satu paragraf (atau judul).
  // Teks langsung di antara blok, dan elemen inline, ikut jadi paragraf sendiri.
  function htmlBlocks(root, out) {
    var buf = "";
    function flush() { var t = squish(buf); if (t) out.push({ h: 0, t: t }); buf = ""; }
    Array.prototype.forEach.call(root.childNodes, function (n) {
      if (n.nodeType === 3) { buf += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      var tag = n.localName.toLowerCase();
      if (EBOOK_SKIP.test(tag)) return;
      if (EBOOK_INLINE.test(tag)) { buf += tag === "br" ? " " : rawText(n); return; }
      flush();
      if (n.querySelector(EBOOK_BLOCK)) { htmlBlocks(n, out); return; }
      var t = squish(rawText(n));
      if (t) out.push({ h: /^h[1-6]$/.test(tag) ? +tag.charAt(1) : 0, t: t });
    });
    flush();
    return out;
  }
  function normPath(p) {
    var st = [];
    p.split("/").forEach(function (s) { if (s === "..") st.pop(); else if (s && s !== ".") st.push(s); });
    return st.join("/");
  }
  function epubBlocks(file) {
    var title = "";
    return readZip(file, "EPUB").then(function (zip) {
      var cf = zip.file("META-INF/container.xml");
      if (!cf) throw KError("Ini bukan EPUB yang valid: META-INF/container.xml tidak ada.");
      return cf.async("uint8array").then(function (cb) {
        var cdoc = new DOMParser().parseFromString(xmlBytesText(cb), "application/xml");
        var rf = cdoc.getElementsByTagNameNS("*", "rootfile")[0];
        var opfPath = rf ? rf.getAttribute("full-path") : "";
        var opf = opfPath ? zip.file(opfPath) : null;
        if (!opf) throw KError("EPUB ini tidak punya file paket (OPF) yang bisa dibaca.");
        return opf.async("uint8array").then(function (ob) {
          var doc = new DOMParser().parseFromString(xmlBytesText(ob), "application/xml");
          var tEl = doc.getElementsByTagNameNS("*", "title")[0];
          title = tEl ? squish(tEl.textContent) : "";
          var dir = opfPath.indexOf("/") >= 0 ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1) : "";
          var manifest = {};
          Array.prototype.forEach.call(doc.getElementsByTagNameNS("*", "item"), function (it) { manifest[it.getAttribute("id")] = it.getAttribute("href"); });
          var spine = Array.prototype.map.call(doc.getElementsByTagNameNS("*", "itemref"), function (r) { return manifest[r.getAttribute("idref")]; }).filter(Boolean);
          if (!spine.length) throw KError("EPUB ini tidak punya isi (spine kosong).");
          var blocks = [];
          return spine.reduce(function (p, href) {
            return p.then(function () {
              var f = zip.file(normPath(dir + safeDecode(href)));
              if (!f) return null;
              return f.async("uint8array").then(function (b) {
                var d = new DOMParser().parseFromString(xmlBytesText(b), "text/html");
                htmlBlocks(d.body || d.documentElement, blocks);
              });
            });
          }, Promise.resolve()).then(function () {
            if (title) blocks.unshift({ h: 1, t: title });
            if (!blocks.length) throw KError("Tidak ada teks di EPUB ini. Mungkin isinya gambar saja, atau dikunci DRM.");
            return blocks;
          });
        });
      });
    });
  }
  // FB2: bagian (section) jadi judul bertingkat; p dan v jadi paragraf. Gambar dan binary dilewati.
  function fb2Blocks(file) {
    return file.arrayBuffer().then(function (buf) {
      var doc = new DOMParser().parseFromString(xmlBytesText(new Uint8Array(buf)), "application/xml");
      if (doc.querySelector("parsererror")) throw KError("FB2 ini tidak valid atau tidak lengkap.");
      var root = doc.documentElement;
      if (root.localName !== "FictionBook") throw KError("Ini bukan FB2 yang valid (elemen FictionBook tidak ada).");
      var ti = root.getElementsByTagNameNS("*", "title-info")[0], title = "", blocks = [];
      if (ti) { var bt = ti.getElementsByTagNameNS("*", "book-title")[0]; title = bt ? squish(bt.textContent) : ""; }
      var bodies = Array.prototype.filter.call(root.children, function (c) { return c.localName === "body"; });
      var main = bodies.filter(function (b) { return !b.getAttribute("name"); })[0] || bodies[0];
      if (!main) throw KError("FB2 ini tidak punya isi (elemen body tidak ada).");
      var fbText = function (el) {
        var parts = [];
        Array.prototype.forEach.call(el.children, function (k) { if (/^(p|v|text-author|subtitle)$/.test(k.localName)) parts.push(k.textContent); });
        return squish(parts.length ? parts.join(" ") : el.textContent);
      };
      var push = function (h, t) { if (t) blocks.push({ h: h, t: t }); };
      var walk = function (el, depth) {
        Array.prototype.forEach.call(el.children, function (c) {
          var t = c.localName;
          if (t === "section") walk(c, depth + 1);
          else if (t === "title") push(Math.min(Math.max(depth, 1), 6), fbText(c));
          else if (t === "subtitle") push(Math.min(depth + 1, 6), fbText(c));
          else if (t === "p" || t === "v" || t === "text-author") push(0, squish(c.textContent));
          else if (t === "epigraph" || t === "poem" || t === "stanza" || t === "cite") walk(c, depth);
        });
      };
      walk(main, 0);
      if (title) blocks.unshift({ h: 1, t: title });
      if (!blocks.length) throw KError("Tidak ada teks di FB2 ini.");
      return blocks;
    });
  }
  function blocksText(blocks) { return blocks.map(function (b) { return b.t; }).join("\n\n") + "\n"; }
  function blocksHtml(blocks) {
    return blocks.map(function (b) {
      if (!b.h) return "<p>" + escHtml(b.t) + "</p>";
      var n = Math.min(b.h, 6);
      return "<h" + n + ">" + escHtml(b.t) + "</h" + n + ">";
    }).join("\n");
  }
  function blocksDocx(blocks) {
    return buildDocx(blocks.map(function (b) { return b.h ? { text: b.t, bold: true } : b.t; }));
  }

  // ---------- EPUB 3 minimal: mimetype, container, paket OPF, nav, dan satu file per bab ----------
  // Blok { h, t } sama dengan e-book: h 0 jadi paragraf, h 1..6 jadi judul.
  function htmlParas(t) {
    var doc = new DOMParser().parseFromString(needText(t, "File HTML ini kosong."), "text/html");
    doc.querySelectorAll("script,style,noscript,template").forEach(function (el) { el.remove(); });
    var blocks = [];
    htmlBlocks(doc.body || doc.documentElement, blocks);
    return { title: squish(doc.title || ""), blocks: blocks };
  }
  function blocksXhtml(blocks) {
    return blocks.map(function (b) {
      if (!b.h) return "<p>" + escXml(b.t) + "</p>";
      var n = Math.min(b.h, 6);
      return "<h" + n + ">" + escXml(b.t) + "</h" + n + ">";
    }).join("\n");
  }
  function xhtmlPage(title, body) {
    return '<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="id" lang="id"><head><meta charset="utf-8"/><title>' + escXml(title) + "</title></head><body>" + body + "</body></html>";
  }
  // chapters: [{ title, blocks }]. Judul bab dipakai di daftar isi (nav).
  function buildEpub(title, chapters) {
    return loadJSZip().then(function () {
      var uid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      var now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
      var manifest = "", spine = "", toc = "";
      var zip = new window.JSZip();
      zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
      zip.file("META-INF/container.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
      chapters.forEach(function (ch, i) {
        var href = "text/ch" + (i + 1) + ".xhtml";
        zip.file("OEBPS/" + href, xhtmlPage(ch.title, blocksXhtml(ch.blocks)));
        manifest += '<item id="c' + (i + 1) + '" href="' + href + '" media-type="application/xhtml+xml"/>\n';
        spine += '<itemref idref="c' + (i + 1) + '"/>\n';
        toc += '<li><a href="' + href + '">' + escXml(ch.title) + "</a></li>\n";
      });
      zip.file("OEBPS/nav.xhtml", '<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="id" lang="id"><head><meta charset="utf-8"/><title>Daftar isi</title></head><body><nav epub:type="toc"><ol>\n' + toc + "</ol></nav></body></html>");
      zip.file("OEBPS/content.opf", '<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="id">\n' +
        '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">urn:uuid:' + uid + "</dc:identifier><dc:title>" + escXml(title) + "</dc:title><dc:language>id</dc:language><meta property=\"dcterms:modified\">" + now + "</meta></metadata>\n" +
        '<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>\n' + manifest + "</manifest>\n<spine>\n" + spine + "</spine>\n</package>");
      return zip.generateAsync({ type: "blob", mimeType: "application/epub+zip", compression: "DEFLATE" });
    });
  }

  var docOps = {
    "epub-to-txt": function (item, o, ctx) {
      return epubBlocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return textOut(item, "txt", blocksText(blocks), "text/plain;charset=utf-8", "Judul dan paragraf diambil. Gambar dan format tebal tidak ikut.");
      });
    },
    "epub-to-html": function (item, o, ctx) {
      return epubBlocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return textOut(item, "html", htmlDoc(blocksHtml(blocks)), "text/html;charset=utf-8", "Judul dan paragraf diambil. Gambar dan gaya asli tidak ikut.");
      });
    },
    "epub-to-docx": function (item, o, ctx) {
      return epubBlocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return blocksDocx(blocks).then(function (blob) {
          return { blob: blob, name: baseName(item.file.name) + ".docx", note: "Judul jadi teks tebal. Gambar dan gaya asli tidak ikut." };
        });
      });
    },
    "fb2-to-txt": function (item, o, ctx) {
      return fb2Blocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return textOut(item, "txt", blocksText(blocks), "text/plain;charset=utf-8", "Judul dan paragraf diambil. Gambar dan catatan kaki tidak ikut.");
      });
    },
    "fb2-to-html": function (item, o, ctx) {
      return fb2Blocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return textOut(item, "html", htmlDoc(blocksHtml(blocks)), "text/html;charset=utf-8", "Judul dan paragraf diambil. Gambar dan gaya asli tidak ikut.");
      });
    },
    "fb2-to-docx": function (item, o, ctx) {
      return fb2Blocks(item.file).then(function (blocks) {
        ctx.progress(1);
        return blocksDocx(blocks).then(function (blob) {
          return { blob: blob, name: baseName(item.file.name) + ".docx", note: "Judul jadi teks tebal. Gambar dan gaya asli tidak ikut." };
        });
      });
    },
    "odt-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "ODT").then(odfParas).then(function (paras) {
        var text = needText(paras.map(function (p) { return p.text; }).join("\n"), "Tidak ada teks yang bisa diambil dari dokumen ini.");
        return textToPdfBytes(text, ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Teks disalin ke PDF. Gambar, tabel bergaya, dan tata letak tidak ikut. Font Helvetica." };
      });
    },
    "odp-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "ODP").then(odpSlides).then(function (slides) {
        var parts = [];
        slides.forEach(function (lines, i) { if (lines.length) parts.push("Slide " + (i + 1) + "\n" + lines.join("\n")); });
        return textToPdfBytes(needText(parts.join("\n\n"), "Tidak ada teks yang bisa diambil dari presentasi ini."), ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Teks tiap slide disalin dan diberi nomor. Gambar, grafik, dan catatan pembicara tidak ikut. Font Helvetica." };
      });
    },
    "md-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        var lines = mdToParas(t).map(function (p) { return p.text; });
        return textToPdfBytes(needText(lines.join("\n"), "File Markdown ini kosong."), ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Judul dan daftar dipakai sebagai teks biasa. Tautan, tabel, dan gambar tidak ikut. Font Helvetica." };
      });
    },
    "html-to-epub": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        var p = htmlParas(t);
        if (!p.blocks.length) throw KError("Tidak ada teks di HTML ini.");
        return buildEpub(p.title || base, [{ title: p.title || base, blocks: p.blocks }]);
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".epub", note: "Judul dan paragraf diambil. Gambar, gaya, dan skrip tidak ikut." };
      });
    },
    "md-to-epub": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        var blocks = mdToParas(t).filter(function (p) { return p.text; }).map(function (p) { return { h: p.bold ? p.level : 0, t: p.text }; });
        if (!blocks.length) throw KError("File Markdown ini kosong.");
        return buildEpub(base, [{ title: base, blocks: blocks }]);
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".epub", note: "Judul dan daftar dipakai. Tautan, tabel, dan gambar jadi teks biasa." };
      });
    },
    "pdf-to-epub": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return pdfPageLines(item.file).then(function (pages) {
        needText(pages.map(function (p) { return p.join(""); }).join(""), "PDF ini tidak punya teks. Kemungkinan hasil scan, dan itu belum didukung karena butuh OCR.");
        var chapters = [];
        pages.forEach(function (lines, i) {
          if (!lines.length) return;
          chapters.push({ title: "Halaman " + (i + 1), blocks: lines.map(function (l) { return { h: 0, t: l }; }) });
        });
        return buildEpub(base, chapters);
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".epub", note: "Tiap halaman PDF jadi satu bab. Tiap baris jadi paragraf. Gambar dan tata letak tidak ikut." };
      });
    },
    "docx-excel": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "DOCX").then(function (zip) {
        return docxTables(zip).then(function (tables) {
          if (tables.length) return { sheets: tables.map(function (rows, i) { return { name: "Tabel " + (i + 1), rows: rows }; }), fromText: false };
          return docxParas(zip).then(function (paras) {
            if (!paras.length) return { sheets: [], fromText: false };
            return { sheets: [{ name: "Teks", rows: paras.map(function (p) { return [p.text]; }) }], fromText: true };
          });
        });
      }).then(function (res) {
        if (!res.sheets.length) throw KError("Tidak ada tabel atau teks yang bisa diambil dari DOCX ini.");
        return loadXlsx().then(function () {
          var wb = window.XLSX.utils.book_new();
          res.sheets.forEach(function (sh) { window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(sh.rows), sh.name); });
          ctx.progress(0.8);
          var buf = window.XLSX.write(wb, { type: "array", bookType: "xlsx" });
          ctx.progress(1);
          var note = res.fromText
            ? "Tidak ada tabel, jadi tiap paragraf jadi satu baris di lembar Teks."
            : res.sheets.length + " tabel jadi lembar terpisah. Teks di luar tabel tidak ikut. Gambar dan format sel tidak disalin.";
          return { blob: new Blob([buf], { type: XLSX_MIME }), name: base + ".xlsx", note: note };
        });
      });
    },
    "pptx-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "PPTX").then(pptxSlides).then(function (slides) {
        var lines = [];
        slides.forEach(function (texts, i) {
          if (!texts.length) return;
          if (lines.length) lines.push("");
          lines.push({ text: "Slide " + (i + 1), bold: true });
          texts.forEach(function (t) { lines.push(t); });
        });
        if (!lines.length) throw KError("Tidak ada teks yang bisa diambil dari presentasi ini.");
        ctx.progress(0.7);
        return buildDocx(lines).then(function (blob) {
          ctx.progress(1);
          return { blob: blob, name: base + ".docx", note: slides.length + " slide diambil. Gambar, animasi, dan catatan presenter tidak ikut." };
        });
      });
    },
    "odt-to-txt": function (item, o, ctx) {
      return readZip(item.file, "ODT").then(odfParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        return textOut(item, "txt", paras.map(function (p) { return p.text; }).join("\n") + "\n", "text/plain;charset=utf-8", paras.length + " paragraf diambil. Gambar tidak disalin. Tabel jadi baris teks.");
      });
    },
    "odt-to-html": function (item, o, ctx) {
      return readZip(item.file, "ODT").then(odfParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        var body = paras.map(function (p) {
          var t = escHtml(p.text);
          return p.level ? "<h" + Math.min(p.level, 6) + ">" + t + "</h" + Math.min(p.level, 6) + ">" : "<p>" + t + "</p>";
        }).join("\n");
        return textOut(item, "html", htmlDoc(body) + "\n", "text/html;charset=utf-8", "Judul ODT jadi h1 sampai h6 sesuai level. Gambar dan tata letak tidak disalin.");
      });
    },
    "odt-to-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "ODT").then(odfParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        ctx.progress(0.7);
        return buildDocx(paras.map(function (p) { return p.text; }));
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".docx", note: "Teks disalin. Judul jadi paragraf biasa. Gambar dan tata letak tidak disalin." };
      });
    },
    "odp-to-txt": function (item, o, ctx) {
      return readZip(item.file, "ODP").then(odpSlides).then(function (slides) {
        var parts = [];
        slides.forEach(function (lines, i) {
          if (lines.length) parts.push("Slide " + (i + 1) + "\n" + lines.join("\n"));
        });
        if (!parts.length) throw KError("Tidak ada teks yang bisa diambil dari presentasi ini.");
        return textOut(item, "txt", parts.join("\n\n") + "\n", "text/plain;charset=utf-8", slides.length + " slide dicek. Gambar, grafik, dan catatan pembicara tidak ikut.");
      });
    },
    "txt-to-odt": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        var lines = needText(t, "File teks ini kosong.").replace(/\r/g, "").replace(/\n$/, "").split("\n");
        return loadJSZip().then(function () { return buildOdt(lines.map(function (l) { return { text: l }; })); });
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: baseName(item.file.name) + ".odt", note: "Setiap baris jadi paragraf. Format teks asli tidak disalin." };
      });
    },
    "md-to-odt": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        return loadJSZip().then(function () { return buildOdt(mdToParas(t)); });
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: baseName(item.file.name) + ".odt", note: "Judul dan daftar dipakai. Tautan, tabel, dan gambar jadi teks biasa." };
      });
    },
    "rtf-to-txt": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        var lines = rtfLines(t);
        return textOut(item, "txt", lines.join("\n").replace(/\n+$/, "") + "\n", "text/plain;charset=utf-8", "Teks RTF diambil. Gambar dan format huruf tidak ikut.");
      });
    },
    "rtf-to-html": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        var paras = rtfLines(t).filter(function (l) { return l; });
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari file RTF ini.");
        return textOut(item, "html", htmlDoc(paras.map(function (l) { return "<p>" + escHtml(l) + "</p>"; }).join("\n")) + "\n", "text/html;charset=utf-8", "Setiap paragraf jadi p. Format huruf tidak ikut.");
      });
    },
    "rtf-to-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        var lines = rtfLines(t);
        ctx.progress(0.7);
        return buildDocx(lines);
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".docx", note: "Teks disalin. Format huruf dan gambar tidak ikut." };
      });
    },
    "txt-to-rtf": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        var lines = needText(t, "File teks ini kosong.").replace(/\r/g, "").replace(/\n$/, "").split("\n");
        return textOut(item, "rtf", buildRtf(lines.map(function (l) { return { text: l }; })), "application/rtf", "Setiap baris jadi paragraf. Karakter non-ASCII ditulis sebagai kode Unicode RTF.");
      });
    },
    "md-to-rtf": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        return textOut(item, "rtf", buildRtf(mdToParas(t)), "application/rtf", "Judul jadi tebal. Tautan, tabel, dan gambar jadi teks biasa.");
      });
    },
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
    "docx-html": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "DOCX").then(docxParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        var html = [], inList = false;
        paras.forEach(function (p) {
          if (p.list && !inList) { html.push("<ul>"); inList = true; }
          if (!p.list && inList) { html.push("</ul>"); inList = false; }
          var t = escHtml(p.text);
          html.push(p.level ? "<h" + p.level + ">" + t + "</h" + p.level + ">" : p.list ? "<li>" + t + "</li>" : "<p>" + t + "</p>");
        });
        if (inList) html.push("</ul>");
        ctx.progress(1);
        return { blob: new Blob([htmlDoc(html.join("\n"))], { type: "text/html" }), name: base + ".html", note: paras.length + " paragraf diambil. Gambar, header, dan footer tidak disalin." };
      });
    },
    "html-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        needText(t, "File HTML ini kosong.");
        var doc = new DOMParser().parseFromString(t, "text/html");
        doc.querySelectorAll("script,style,noscript,template").forEach(function (el) { el.remove(); });
        var BLOCK = /^(address|article|aside|blockquote|dd|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|td|th|tr|ul)$/;
        var lines = [], cur = "";
        function flush() { var s = cur.replace(/\s+/g, " ").trim(); if (s) lines.push(s); cur = ""; }
        function walk(node) {
          for (var c = node.firstChild; c; c = c.nextSibling) {
            if (c.nodeType === 3) { cur += c.nodeValue; continue; }
            if (c.nodeType !== 1) continue;
            var tag = c.tagName.toLowerCase();
            if (tag === "br") { flush(); continue; }
            var block = BLOCK.test(tag);
            if (block) flush();
            if (tag === "li") cur += "• ";
            walk(c);
            if (block) flush();
          }
        }
        walk(doc.body);
        flush();
        if (!lines.length) throw KError("Tidak ada teks di HTML ini.");
        ctx.progress(1);
        return buildDocx(lines).then(function (blob) {
          return { blob: blob, name: base + ".docx", note: "Tiap blok (paragraf, judul, item daftar, sel tabel) jadi satu paragraf. Format tebal, miring, gambar, dan tautan tidak ikut." };
        });
      });
    },
    "md-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (t) {
        var lines = mdToParas(t).map(function (p) { return p.bold ? { text: p.text, bold: true } : p.text; });
        ctx.progress(1);
        return buildDocx(lines).then(function (blob) {
          return { blob: blob, name: base + ".docx", note: "Judul Markdown jadi teks tebal. Miring, tautan, dan tabel tidak ikut." };
        });
      });
    },
    "zip-to-tar": function (item) {
      return readZip(item.file, "ZIP").then(function (zip) {
        var list = [];
        zip.forEach(function (path, entry) {
          var n = entry.dir ? "" : safeTarName(path);
          if (n) list.push({ name: n, entry: entry });
        });
        if (!list.length) throw KError("Tidak ada file di dalam ZIP ini.");
        return Promise.all(list.map(function (f) {
          return f.entry.async("uint8array").then(function (data) {
            return { name: f.name, data: data, mtime: Math.floor(f.entry.date.getTime() / 1000) };
          });
        }));
      }).then(function (files) {
        return { blob: tarWrite(files), name: baseName(item.file.name) + ".tar", note: files.length + " file dari ZIP dikemas jadi TAR. Struktur folder dipertahankan." };
      });
    },
    "tar-to-zip": function (item, o, ctx) {
      return item.file.arrayBuffer().then(function (buf) {
        var entries = tarRead(new Uint8Array(buf)), files = [], count = 0;
        entries.forEach(function (en) {
          var n = safeTarName(en.name);
          if (n) files.push({ name: n, dir: !!en.dir, data: en.data });
        });
        if (!files.length) throw KError("Tidak ada file di dalam TAR ini.");
        return loadJSZip().then(function () {
          var zip = new window.JSZip();
          files.forEach(function (f) {
            if (f.dir) { zip.folder(f.name); return; }
            zip.file(f.name, f.data.slice());
            count++;
          });
          ctx.progress(0.5);
          return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
        }).then(function (blob) {
          ctx.progress(1);
          return { blob: blob, name: baseName(item.file.name) + ".zip", note: count + " file dari TAR dikemas jadi ZIP. Struktur folder dipertahankan." };
        });
      });
    },
    "gz-compress": function (item, o, ctx) {
      if (typeof CompressionStream === "undefined") throw KError("Browser ini belum mendukung kompresi GZIP.");
      return new Response(item.file.stream().pipeThrough(new CompressionStream("gzip"))).blob().then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: item.file.name + ".gz", note: "File dikompres dengan GZIP. Buka dengan 7-Zip, Keka, atau perintah gunzip." };
      });
    },
    "gz-decompress": function (item, o, ctx) {
      if (typeof DecompressionStream === "undefined") throw KError("Browser ini belum mendukung GZIP.");
      var name = /\.gz$/i.test(item.file.name) ? item.file.name.replace(/\.gz$/i, "") : item.file.name + ".out";
      return new Response(item.file.stream().pipeThrough(new DecompressionStream("gzip"))).blob().then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: name, note: "GZIP dibuka. Kalau aslinya .tar.gz, hasilnya file .tar." };
      }, function () { throw KError("Gagal membuka GZIP. File mungkin rusak."); });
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
    "docx-txt": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return readZip(item.file, "DOCX").then(docxParas).then(function (paras) {
        if (!paras.length) throw KError("Tidak ada teks yang bisa diambil dari dokumen ini.");
        var txt = paras.map(function (p) { return (p.list ? "- " : "") + p.text; }).join("\n");
        return textOut(item, "txt", txt + "\n", "text/plain;charset=utf-8", paras.length + " paragraf diambil. Gambar, header, dan footer tidak disalin.");
      });
    },
    "txt-to-docx": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (text) {
        needText(text, "File teks ini kosong.");
        var lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
        if (lines.length && lines[lines.length - 1] === "") lines.pop();
        return buildDocx(lines);
      }).then(function (blob) {
        ctx.progress(1);
        return { blob: blob, name: base + ".docx", note: "Tiap baris jadi paragraf. Format tebal, gambar, dan tabel tidak ada di TXT." };
      });
    },
    "pdf-text": function (item, o, ctx) {
      return pdfPageLines(item.file).then(function (pages) {
        var text = pages.map(function (p) { return p.join("\n"); }).join("\n\n");
        needText(text, "PDF ini tidak punya teks. Kemungkinan hasil scan, dan itu belum didukung karena butuh OCR.");
        ctx.progress(1);
        return textOut(item, "txt", text + "\n", "text/plain;charset=utf-8", pages.length + " halaman diambil. Gambar di dalam PDF tidak ikut.");
      });
    },
    "pdf-html": function (item) {
      var base = baseName(item.file.name);
      return pdfPageLines(item.file).then(function (pages) {
        needText(pages.map(function (p) { return p.join(""); }).join(""), "PDF ini tidak punya teks. Kemungkinan hasil scan, dan itu belum didukung karena butuh OCR.");
        var body = pages.map(function (p, i) {
          return '<section><h2>Halaman ' + (i + 1) + "</h2>" + p.map(function (l) { return "<p>" + escHtml(l) + "</p>"; }).join("") + "</section>";
        }).join("\n");
        var html = '<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>' + escHtml(base) + "</title><body>" + body + "</body></html>";
        return textOut(item, "html", html, "text/html;charset=utf-8", pages.length + " halaman diambil. Tiap baris jadi paragraf. Gambar dan tata letak tidak ikut.");
      });
    },
    "pdf-md": function (item) {
      return pdfPageLines(item.file).then(function (pages) {
        needText(pages.map(function (p) { return p.join(""); }).join(""), "PDF ini tidak punya teks. Kemungkinan hasil scan, dan itu belum didukung karena butuh OCR.");
        // Awal baris yang bisa dibaca sebagai format Markdown di-escape.
        var md = pages.map(function (p) {
          return p.map(function (l) { return l.replace(/^(#+|>|[*+-])(?=\s)/, "\\$1").replace(/^(\d+)([.)])(?=\s)/, "$1\\$2"); }).join("\n\n");
        }).join("\n\n---\n\n");
        return textOut(item, "md", md + "\n", "text/markdown;charset=utf-8", pages.length + " halaman diambil. Pemisah --- menandai batas halaman. Gambar dan tata letak tidak ikut.");
      });
    },
    "txt-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return item.file.text().then(function (text) {
        return textToPdfBytes(needText(text, "File teks ini kosong."), ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Font Helvetica. Karakter di luar Latin standar diganti tanda tanya." };
      });
    },
    "epub-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return epubBlocks(item.file).then(function (blocks) {
        return textToPdfBytes(needText(blocksText(blocks), "EPUB ini tidak punya teks."), ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Judul dan paragraf diambil. Gambar tidak ikut. Font Helvetica." };
      });
    },
    "fb2-to-pdf": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return fb2Blocks(item.file).then(function (blocks) {
        return textToPdfBytes(needText(blocksText(blocks), "FB2 ini tidak punya teks."), ctx);
      }).then(function (bytes) {
        return { blob: new Blob([bytes], { type: "application/pdf" }), name: base + ".pdf", note: "Judul dan paragraf diambil. Gambar tidak ikut. Font Helvetica." };
      });
    },
    "pdf-word": function (item, o, ctx) {
      var base = baseName(item.file.name);
      return pdfPageLines(item.file).then(function (pages) {
        var lines = [];
        pages.forEach(function (p, i) { if (i) lines.push(""); lines = lines.concat(p); });
        needText(lines.join(""), "PDF ini tidak punya teks. Kemungkinan hasil scan, dan itu belum didukung karena butuh OCR.");
        return buildDocx(lines).then(function (blob) {
          ctx.progress(1);
          return { blob: blob, name: base + ".docx", note: pages.length + " halaman diambil. Layout, gambar, dan tabel tidak ikut." };
        });
      });
    },
    "docx-pdf": docxToPdf,
    "docx-compress": function (item, o, ctx) {
      return ooxmlCompress(item, o, ctx, "word/media/", "docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    },
    "pptx-pdf": pptxToPdf,
    "pptx-compress": function (item, o, ctx) {
      return ooxmlCompress(item, o, ctx, "ppt/media/", "pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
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

  // ---------- data, teks, subtitle di browser (tanpa library tambahan) ----------
  function parseDelim(text, delim) {
    var rows = [], row = [], field = "", q = false, s = String(text).replace(/^\uFEFF/, "");
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (q) {
        if (c === '"') { if (s.charAt(i + 1) === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(field); field = ""; }
      else if (c === "\r") { /* abaikan, \n yang memisah baris */ }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return !(r.length === 1 && r[0] === ""); });
  }
  function csvCell(v, delim) {
    var s = v == null ? "" : String(v);
    if (s.indexOf('"') !== -1 || s.indexOf(delim) !== -1 || /[\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvString(rows, delim) {
    return rows.map(function (r) { return r.map(function (v) { return csvCell(v, delim); }).join(delim); }).join("\n");
  }
  // Angka hanya kalau tulisannya sama persis setelah diubah (007 tetap teks).
  function cellVal(s) {
    if (s !== "" && /^-?\d+(\.\d+)?$/.test(s) && String(Number(s)) === s) return Number(s);
    return s;
  }
  // Baris pertama jadi kunci. Kunci kosong dan kembar dibuat unik.
  function rowsToObjects(rows) {
    if (!rows.length) return [];
    var seen = {}, head = rows[0].map(function (h, i) {
      var n = h || (i ? "__EMPTY_" + i : "__EMPTY"), k = 1, base = n;
      while (seen[n]) n = base + "_" + (k++);
      seen[n] = 1;
      return n;
    });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, i) { o[h] = cellVal(r[i] == null ? "" : r[i]); });
      return o;
    });
  }
  function objectsToRows(data) {
    var keys = [], seen = {};
    data.forEach(function (o) {
      if (o && typeof o === "object") Object.keys(o).forEach(function (k) { if (!seen[k]) { seen[k] = 1; keys.push(k); } });
    });
    var rows = [keys];
    data.forEach(function (o) {
      rows.push(keys.map(function (k) {
        var v = o ? o[k] : "";
        if (v == null) return "";
        return typeof v === "object" ? JSON.stringify(v) : v;
      }));
    });
    return rows;
  }
  function readJson(item) {
    return item.file.text().then(function (t) {
      try { return JSON.parse(t); } catch (e) { throw KError("Gagal membaca JSON."); }
    });
  }
  function readObjectArray(item) {
    return readJson(item).then(function (data) {
      if (!Array.isArray(data) || !data.length || typeof data[0] !== "object" || data[0] === null) {
        throw KError('JSON harus berupa array berisi objek, mis. [{"nama":"Budi"}].');
      }
      return data;
    });
  }
  function textOut(item, ext, text, mime, note) {
    return { blob: new Blob([text], { type: mime }), name: baseName(item.file.name) + "." + ext, note: note };
  }
  function needText(t, msg) { if (!t.trim()) throw KError(msg); return t; }
  function escHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function htmlTable(rows) {
    if (!rows.length) throw KError("Tidak ada baris data yang bisa dikonversi.");
    var head = rows[0].map(function (c) { return "<th>" + escHtml(c) + "</th>"; }).join("");
    var body = rows.slice(1, 500).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + escHtml(c) + "</td>"; }).join("") + "</tr>"; }).join("\n");
    return '<table border="1"><thead><tr>' + head + "</tr></thead>\n<tbody>\n" + body + "\n</tbody></table>";
  }
  function htmlDoc(body) { return '<!DOCTYPE html><html lang="id"><meta charset="utf-8"><body>' + body + "</body></html>"; }
  // Subtitle: waktu ASS jadi format SRT (HH:MM:SS,mmm)
  function assTimeToSrt(t) {
    var m = /(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})/.exec(String(t).trim());
    return m ? ("0" + m[1]).slice(-2) + ":" + m[2] + ":" + m[3] + "," + (m[4] + "00").slice(0, 3) : "";
  }
  function parseAssCues(text) {
    var section = /\[Events\]([\s\S]*?)(\n\[|$)/.exec(text), body = section ? section[1] : text;
    var fields = ["layer", "start", "end", "style", "name", "marginl", "marginr", "marginv", "effect", "text"], cues = [];
    body.split(/\r?\n/).forEach(function (line) {
      if (/^Format\s*:/i.test(line)) { fields = line.replace(/^Format\s*:\s*/i, "").split(",").map(function (f) { return f.trim().toLowerCase(); }); return; }
      if (!/^Dialogue\s*:/i.test(line)) return;
      var parts = line.replace(/^Dialogue\s*:\s*/i, "").split(","), rest = fields.length - 1;
      if (parts.length > rest) parts.splice(rest, parts.length - rest, parts.slice(rest).join(","));
      var get = function (name) { return parts[fields.indexOf(name)] || ""; };
      var txt = get("text").replace(/\{[^}]*\}/g, "").replace(/\\N|\\n/g, "\n").replace(/\\h/g, " ").trim();
      if (txt) cues.push({ start: assTimeToSrt(get("start")), end: assTimeToSrt(get("end")), text: txt });
    });
    return cues.filter(function (c) { return c.start && c.end; });
  }
  function parseSbvCues(text) {
    var cues = [];
    text.split(/\n{2,}/).forEach(function (block) {
      var lines = block.split(/\r?\n/).filter(Boolean);
      if (!lines.length) return;
      var m = /^(\d:\d{2}:\d{2}\.\d{3}),(\d:\d{2}:\d{2}\.\d{3})$/.exec(lines[0].trim());
      if (!m) return;
      var txt = lines.slice(1).join("\n").trim();
      if (!txt) return;
      var t = function (s) { return s.replace(/^(\d):/, "0$1:"); };
      cues.push({ start: t(m[1]).replace(".", ","), end: t(m[2]).replace(".", ","), text: txt });
    });
    return cues;
  }
  function cuesToSrt(item, cues) {
    if (!cues.length) throw KError("Tidak ada cue subtitle yang bisa dikonversi.");
    var txt = cues.map(function (c, i) { return (i + 1) + "\n" + c.start + " --> " + c.end + "\n" + c.text; }).join("\n\n") + "\n";
    return textOut(item, "srt", txt, "text/plain", cues.length + " cue dikonversi jadi SRT.");
  }
  function cuesToVtt(item, cues) {
    if (!cues.length) throw KError("Tidak ada cue subtitle yang bisa dikonversi.");
    var txt = "WEBVTT\n\n" + cues.map(function (c) { return c.start.replace(",", ".") + " --> " + c.end.replace(",", ".") + "\n" + c.text; }).join("\n\n") + "\n";
    return textOut(item, "vtt", txt, "text/vtt", cues.length + " cue dikonversi jadi WebVTT.");
  }
  // Subtitle SRT dan VTT: waktu apa pun dibaca ke format SRT (HH:MM:SS,mmm)
  function toSrtTime(s) {
    var m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})$/.exec(String(s).trim());
    if (!m) return "";
    return ("00" + (m[1] || "0")).slice(-2) + ":" + ("0" + m[2]).slice(-2) + ":" + m[3] + "," + (m[4] + "00").slice(0, 3);
  }
  function parseTimedCues(text) {
    var cues = [];
    String(text).replace(/^﻿/, "").split(/\r?\n[ \t]*\r?\n+/).forEach(function (block) {
      var lines = block.split(/\r?\n/), i = -1;
      for (var k = 0; k < lines.length; k++) if (lines[k].indexOf("-->") !== -1) { i = k; break; }
      if (i < 0) return;
      var m = /^\s*(\S+)\s+-->\s+(\S+)/.exec(lines[i]);
      if (!m) return;
      var s = toSrtTime(m[1]), e = toSrtTime(m[2]);
      var txt = lines.slice(i + 1).join("\n").replace(/<[^>]+>/g, "").trim();
      if (s && e && txt) cues.push({ start: s, end: e, text: txt });
    });
    return cues;
  }
  function parseAnyCues(kind, text) {
    if (kind === "ass" || kind === "ssa") return parseAssCues(text);
    if (kind === "sbv") return parseSbvCues(text);
    return parseTimedCues(text); // srt dan vtt
  }
  // Waktu SRT (HH:MM:SS,mmm) jadi waktu ASS/SSA (H:MM:SS.cc)
  function srtToAssTime(t) {
    var m = /^(\d+):(\d{2}):(\d{2})[,.](\d{3})$/.exec(t);
    return m ? (+m[1]) + ":" + m[2] + ":" + m[3] + "." + ("0" + Math.floor(+m[4] / 10)).slice(-2) : "0:00:00.00";
  }
  function assText(s) {
    return s.replace(/[{}]/g, function (c) { return c === "{" ? "(" : ")"; }).replace(/\r?\n/g, "\\N");
  }
  function cuesToAss(item, cues, ext) {
    if (!cues.length) throw KError("Tidak ada cue subtitle yang bisa dikonversi.");
    var ssa = ext === "ssa";
    var styles = ssa
      ? "[V4 Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, TertiaryColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, AlphaLevel, Encoding\nStyle: Default,Arial,20,16777215,65535,65535,-2147483640,0,0,1,2,2,2,10,10,10,0,1"
      : "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,40,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,1,2,20,20,30,1";
    var events = ssa
      ? "[Events]\nFormat: Marked, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"
      : "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text";
    var lines = cues.map(function (c) {
      var lead = ssa ? "Marked=0" : "0", pad = ssa ? "0000,0000,0000" : "0,0,0";
      return "Dialogue: " + lead + "," + srtToAssTime(c.start) + "," + srtToAssTime(c.end) + ",Default,," + pad + ",," + assText(c.text);
    });
    var txt = "[Script Info]\nScriptType: " + (ssa ? "v4.00" : "v4.00+") + "\nPlayResX: 1280\nPlayResY: 720\n\n" + styles + "\n\n" + events + "\n" + lines.join("\n") + "\n";
    return textOut(item, ext, txt, "text/plain", cues.length + " cue dikonversi jadi " + (ssa ? "SSA" : "ASS") + ".");
  }
  function cuesToSbv(item, cues) {
    if (!cues.length) throw KError("Tidak ada cue subtitle yang bisa dikonversi.");
    var sbvTime = function (t) { return t.replace(/^0(\d:)/, "$1").replace(",", "."); };
    var txt = cues.map(function (c) { return sbvTime(c.start) + "," + sbvTime(c.end) + "\n" + c.text; }).join("\n\n") + "\n";
    return textOut(item, "sbv", txt, "text/plain", cues.length + " cue dikonversi jadi SBV.");
  }
  // ---- data peta (GPX, KML, GeoJSON, CSV). Dibaca ke daftar fitur, lalu ditulis ulang ----
  // Fitur: { g: "Point" | "LineString" | "Polygon", c: koordinat [lon, lat, ele?], p: properti }
  function geoNum(v) { var n = typeof v === "number" ? v : parseFloat(v); return isFinite(n) ? n : null; }
  function validLatLon(lat, lon) {
    return typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  }
  function xmlRoot(text, label) {
    var doc = new DOMParser().parseFromString(String(text).replace(/^﻿/, ""), "text/xml");
    if (doc.getElementsByTagName("parsererror").length) throw KError("File " + label + " rusak atau bukan XML.");
    return doc;
  }
  function kidEls(el, name) {
    var out = [];
    for (var i = 0; i < el.children.length; i++) if (el.children[i].localName === name) out.push(el.children[i]);
    return out;
  }
  function kidText(el, name) { var k = kidEls(el, name)[0]; return k ? k.textContent.trim() : ""; }
  function gpxPoint(el) {
    var lat = geoNum(el.getAttribute("lat")), lon = geoNum(el.getAttribute("lon"));
    if (!validLatLon(lat, lon)) return null;
    var c = [lon, lat], ele = geoNum(kidText(el, "ele"));
    if (ele !== null) c.push(ele);
    return c;
  }
  function gpxFeatures(text) {
    var root = xmlRoot(text, "GPX").documentElement, out = [];
    kidEls(root, "wpt").forEach(function (w) {
      var c = gpxPoint(w);
      if (c) out.push({ g: "Point", c: c, p: { name: kidText(w, "name"), description: kidText(w, "desc") } });
    });
    kidEls(root, "trk").forEach(function (tr) {
      var p = { name: kidText(tr, "name"), description: kidText(tr, "desc") };
      kidEls(tr, "trkseg").forEach(function (seg) {
        var line = kidEls(seg, "trkpt").map(gpxPoint).filter(Boolean);
        if (line.length > 1) out.push({ g: "LineString", c: line, p: p });
      });
    });
    kidEls(root, "rte").forEach(function (rt) {
      var line = kidEls(rt, "rtept").map(gpxPoint).filter(Boolean);
      if (line.length > 1) out.push({ g: "LineString", c: line, p: { name: kidText(rt, "name"), description: kidText(rt, "desc") } });
    });
    return out;
  }
  function kmlCoords(el) {
    var co = el.getElementsByTagName("coordinates")[0];
    if (!co) return [];
    return co.textContent.trim().split(/\s+/).map(function (s) {
      var a = s.split(","), lon = geoNum(a[0]), lat = geoNum(a[1]);
      if (!validLatLon(lat, lon)) return null;
      var c = [lon, lat], ele = a.length > 2 ? geoNum(a[2]) : null;
      if (ele !== null) c.push(ele);
      return c;
    }).filter(Boolean);
  }
  function kmlFeatures(text) {
    var pms = xmlRoot(text, "KML").getElementsByTagName("Placemark"), out = [];
    for (var i = 0; i < pms.length; i++) {
      var pm = pms[i], p = { name: kidText(pm, "name"), description: kidText(pm, "description") };
      var all = pm.getElementsByTagName("*");
      for (var j = 0; j < all.length; j++) {
        var ln = all[j].localName;
        if (ln === "Point") { var pt = kmlCoords(all[j]); if (pt.length) out.push({ g: "Point", c: pt[0], p: p }); }
        else if (ln === "LineString") { var ls = kmlCoords(all[j]); if (ls.length > 1) out.push({ g: "LineString", c: ls, p: p }); }
        else if (ln === "Polygon") { var ring = kmlCoords(all[j]); if (ring.length > 2) out.push({ g: "Polygon", c: [ring], p: p }); }
      }
    }
    return out;
  }
  function geoJsonFeatures(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { throw KError("File GeoJSON tidak valid. Cek isi JSON-nya."); }
    var out = [];
    function geom(g, p) {
      if (!g || !g.type) return;
      var c = g.coordinates;
      if (g.type === "Point") { if (c && validLatLon(c[1], c[0])) out.push({ g: "Point", c: c, p: p }); }
      else if (g.type === "MultiPoint") (c || []).forEach(function (x) { geom({ type: "Point", coordinates: x }, p); });
      else if (g.type === "LineString") { if (c && c.length > 1) out.push({ g: "LineString", c: c, p: p }); }
      else if (g.type === "MultiLineString") (c || []).forEach(function (x) { geom({ type: "LineString", coordinates: x }, p); });
      else if (g.type === "Polygon") { if (c && c[0] && c[0].length > 2) out.push({ g: "Polygon", c: [c[0]], p: p }); }
      else if (g.type === "MultiPolygon") (c || []).forEach(function (x) { geom({ type: "Polygon", coordinates: x }, p); });
      else if (g.type === "GeometryCollection") (g.geometries || []).forEach(function (x) { geom(x, p); });
    }
    function feat(f) { if (f && f.type === "Feature") geom(f.geometry, f.properties || {}); }
    if (data && data.type === "FeatureCollection") (data.features || []).forEach(feat);
    else if (data && data.type === "Feature") feat(data);
    else if (data && data.type) geom(data, {});
    else throw KError("File GeoJSON tidak valid.");
    return out;
  }
  function csvFeatures(text) {
    var data = rowsToObjects(parseDelim(text, ","));
    if (!data.length) throw KError("Tidak ada baris data di CSV.");
    var keys = Object.keys(data[0]);
    var find = function (names) {
      for (var i = 0; i < keys.length; i++) if (names.indexOf(keys[i].trim().toLowerCase()) !== -1) return keys[i];
      return null;
    };
    var latK = find(["lat", "latitude", "lintang"]), lonK = find(["lon", "lng", "long", "longitude", "bujur"]);
    if (!latK || !lonK) throw KError("CSV butuh kolom lat dan lon (atau latitude dan longitude).");
    var out = [];
    data.forEach(function (row) {
      var lat = geoNum(row[latK]), lon = geoNum(row[lonK]);
      if (!validLatLon(lat, lon)) return;
      var p = {};
      keys.forEach(function (k) { if (k !== latK && k !== lonK) p[k] = row[k]; });
      out.push({ g: "Point", c: [lon, lat], p: p });
    });
    if (!out.length) throw KError("Tidak ada baris dengan lat dan lon yang valid.");
    return out;
  }
  function geoFeaturesFrom(kind, text) {
    if (kind === "gpx") return gpxFeatures(text);
    if (kind === "kml") return kmlFeatures(text);
    if (kind === "csv") return csvFeatures(text);
    return geoJsonFeatures(text); // geojson dan json
  }
  function pName(p) { return p.name != null ? String(p.name) : p.nama != null ? String(p.nama) : ""; }
  function pDesc(p) {
    var v = p.description != null ? p.description : p.desc != null ? p.desc : p.deskripsi;
    return v != null ? String(v) : "";
  }
  function geoToGeoJson(item, feats) {
    var features = feats.map(function (f) {
      var geometry = f.g === "Point" ? { type: "Point", coordinates: f.c }
        : f.g === "LineString" ? { type: "LineString", coordinates: f.c }
        : { type: "Polygon", coordinates: f.c };
      return { type: "Feature", properties: f.p, geometry: geometry };
    });
    var txt = JSON.stringify({ type: "FeatureCollection", features: features }, null, 2) + "\n";
    return textOut(item, "geojson", txt, "application/geo+json", feats.length + " fitur dikonversi jadi GeoJSON.");
  }
  function geoToGpx(item, feats) {
    var wpts = [], trks = [], skipped = 0;
    var pts = function (cs, tag) {
      return cs.map(function (c) {
        return "<" + tag + ' lat="' + c[1] + '" lon="' + c[0] + '">' + (c[2] != null ? "<ele>" + c[2] + "</ele>" : "") + "</" + tag + ">";
      }).join("");
    };
    feats.forEach(function (f) {
      var nm = pName(f.p) ? "<name>" + escXml(pName(f.p)) + "</name>" : "";
      var ds = pDesc(f.p) ? "<desc>" + escXml(pDesc(f.p)) + "</desc>" : "";
      if (f.g === "Point") wpts.push('  <wpt lat="' + f.c[1] + '" lon="' + f.c[0] + '">' + (f.c[2] != null ? "<ele>" + f.c[2] + "</ele>" : "") + nm + ds + "</wpt>");
      else if (f.g === "LineString") trks.push("  <trk>" + nm + ds + "<trkseg>" + pts(f.c, "trkpt") + "</trkseg></trk>");
      else skipped++;
    });
    if (!wpts.length && !trks.length) throw KError("Tidak ada titik atau jalur yang bisa dikonversi ke GPX.");
    var txt = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Konvertin" xmlns="http://www.topografix.com/GPX/1/1">\n' +
      wpts.concat(trks).join("\n") + (wpts.length || trks.length ? "\n" : "") + "</gpx>\n";
    var note = wpts.length + " titik dan " + trks.length + " jalur dikonversi jadi GPX." + (skipped ? " Poligon tidak ada di GPX, " + skipped + " dilewati." : "");
    return textOut(item, "gpx", txt, "application/gpx+xml", note);
  }
  function geoToKml(item, feats) {
    var coords = function (cs) { return cs.map(function (c) { return c.join(","); }).join(" "); };
    var pms = feats.map(function (f) {
      var geom = f.g === "Point" ? "<Point><coordinates>" + coords([f.c]) + "</coordinates></Point>"
        : f.g === "LineString" ? "<LineString><coordinates>" + coords(f.c) + "</coordinates></LineString>"
        : "<Polygon><outerBoundaryIs><LinearRing><coordinates>" + coords(f.c[0]) + "</coordinates></LinearRing></outerBoundaryIs></Polygon>";
      var nm = pName(f.p) ? "<name>" + escXml(pName(f.p)) + "</name>" : "";
      var ds = pDesc(f.p) ? "<description>" + escXml(pDesc(f.p)) + "</description>" : "";
      return "    <Placemark>" + nm + ds + geom + "</Placemark>";
    });
    var txt = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n' + pms.join("\n") + "\n  </Document>\n</kml>\n";
    return textOut(item, "kml", txt, "application/vnd.google-earth.kml+xml", feats.length + " fitur dikonversi jadi KML.");
  }
  function geoToCsv(item, feats) {
    var skip = { name: 1, nama: 1, description: 1, desc: 1, deskripsi: 1 }, extra = [], seen = {};
    feats.forEach(function (f) {
      Object.keys(f.p || {}).forEach(function (k) { if (!skip[k] && !seen[k]) { seen[k] = 1; extra.push(k); } });
    });
    var rows = [["name", "description", "lat", "lon", "ele"].concat(extra)];
    feats.forEach(function (f) {
      var pts = f.g === "Point" ? [f.c] : f.g === "LineString" ? f.c : f.c[0];
      pts.forEach(function (c) {
        var vals = extra.map(function (k) { var v = f.p[k]; return v == null ? "" : typeof v === "object" ? JSON.stringify(v) : v; });
        rows.push([pName(f.p), pDesc(f.p), c[1], c[0], c[2] != null ? c[2] : ""].concat(vals));
      });
    });
    return textOut(item, "csv", csvString(rows, ",") + "\n", "text/csv;charset=utf-8", "Setiap titik jadi satu baris. Jalur dan poligon jadi banyak baris.");
  }
  function geoOp(writer) {
    return function (item) {
      return item.file.text().then(function (t) {
        var feats = geoFeaturesFrom(item.kind, needText(t, "File ini kosong."));
        if (!feats.length) throw KError("Tidak ada titik atau jalur yang bisa dikonversi.");
        return writer(item, feats);
      });
    };
  }
  function mdInline(s) {
    return escHtml(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/`([^`]+)`/g, "<code>$1</code>");
  }
  // ---- YAML dan TOML: pustaka dimuat saat dipakai. INI dan .env: parser kecil di sini ----
  var tomlPromise = null;
  function loadYaml() {
    return window.jsyaml ? Promise.resolve(window.jsyaml) : loadScript(APP_ROOT + "vendor/js-yaml.min.js").then(function () { return window.jsyaml; });
  }
  function loadToml() {
    if (!tomlPromise) {
      tomlPromise = import(APP_ROOT + "vendor/smol-toml/index.js").catch(function () {
        tomlPromise = null;
        throw KError("Gagal memuat pembaca TOML. Coba muat ulang halaman.");
      });
    }
    return tomlPromise;
  }
  // Nilai dalam kutip dipakai sampai kutip penutup, komentar sesudahnya dibuang. Nilai tanpa kutip dibersihkan dari komentar.
  function unquoteVal(v, commentRe) {
    var q = v.charAt(0), end = (q === '"' || q === "'") ? v.indexOf(q, 1) : -1;
    if (end > 0) return v.slice(1, end);
    return v.replace(commentRe, "");
  }
  // TOML tidak punya null. Cek dulu supaya nilai null tidak hilang diam-diam.
  function hasNull(v) {
    if (v === null) return true;
    if (typeof v !== "object") return false;
    return Object.keys(v).some(function (k) { return hasNull(v[k]); });
  }
  // Objek tanpa prototype: kunci seperti __proto__ aman dipakai.
  function parseIni(text) {
    var out = Object.create(null), cur = out;
    text.replace(/^﻿/, "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line || line.charAt(0) === ";" || line.charAt(0) === "#") return;
      var sec = /^\[([^\]]+)\]$/.exec(line);
      if (sec) {
        var name = sec[1].trim();
        out[name] = out[name] || Object.create(null);
        cur = out[name];
        return;
      }
      var m = /^([^=:]+?)\s*[=:]\s*(.*)$/.exec(line);
      if (m) cur[m[1].trim()] = unquoteVal(m[2].trim(), /\s+[;#].*$/);
    });
    return out;
  }
  function parseEnv(text) {
    var out = Object.create(null);
    text.replace(/^﻿/, "").split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim().replace(/^export\s+/, "");
      var eq = line.indexOf("=");
      if (!line || line.charAt(0) === "#" || eq < 1) return;
      out[line.slice(0, eq).trim()] = unquoteVal(line.slice(eq + 1).trim(), /\s+#.*$/);
    });
    return out;
  }
  // XML jadi objek JS: elemen bersarang jadi objek, elemen berulang jadi array. Atribut tidak disalin.
  function xmlToData(t) {
    var doc = new DOMParser().parseFromString(t, "application/xml");
    if (doc.querySelector("parsererror")) throw KError("XML ini tidak valid atau tidak lengkap.");
    var node = function (el) {
      var kids = Array.prototype.slice.call(el.children);
      if (!kids.length) return el.textContent.trim();
      var obj = {};
      kids.forEach(function (c) {
        var key = c.tagName, val = node(c);
        if (key in obj) { if (!Array.isArray(obj[key])) obj[key] = [obj[key]]; obj[key].push(val); }
        else obj[key] = val;
      });
      return obj;
    };
    var root = doc.documentElement, data = {};
    data[root.tagName] = node(root);
    return data;
  }
  var textOps = {
    "json-to-yaml": function (item) {
      return Promise.all([readJson(item), loadYaml()]).then(function (r) {
        return textOut(item, "yaml", r[1].dump(r[0], { noRefs: true, lineWidth: -1 }), "text/yaml;charset=utf-8", "JSON jadi YAML. Urutan kunci sama dengan file asli.");
      });
    },
    "yaml-to-json": function (item) {
      return Promise.all([item.file.text(), loadYaml()]).then(function (r) {
        needText(r[0], "File YAML ini kosong.");
        var data;
        try { data = r[1].load(r[0]); } catch (e) { throw KError("YAML ini tidak valid, atau berisi lebih dari satu dokumen (---)."); }
        return textOut(item, "json", JSON.stringify(data === undefined ? null : data, null, 2), "application/json", "YAML jadi JSON. Tanggal jadi teks ISO.");
      });
    },
    "json-to-toml": function (item) {
      return Promise.all([readJson(item), loadToml()]).then(function (r) {
        if (!r[0] || typeof r[0] !== "object" || Array.isArray(r[0])) {
          throw KError('TOML butuh objek di akar, mis. {"nama":"Budi"}. Array langsung tidak bisa jadi TOML.');
        }
        if (hasNull(r[0])) throw KError("JSON ini berisi null. TOML tidak punya null, jadi hapus atau ganti nilai itu dulu.");
        var text;
        try { text = r[1].stringify(r[0]); } catch (e) { throw KError("JSON ini tidak bisa diubah jadi TOML."); }
        return textOut(item, "toml", text, "application/toml;charset=utf-8", "JSON jadi TOML.");
      });
    },
    "toml-to-json": function (item) {
      return Promise.all([item.file.text(), loadToml()]).then(function (r) {
        needText(r[0], "File TOML ini kosong.");
        var data;
        try { data = r[1].parse(r[0]); } catch (e) { throw KError("TOML ini tidak valid. Cek sintaksnya."); }
        return textOut(item, "json", JSON.stringify(data, null, 2), "application/json", "TOML jadi JSON. Tanggal TOML jadi teks ISO.");
      });
    },
    "ini-to-json": function (item) {
      return item.file.text().then(function (t) {
        var data = parseIni(needText(t, "File INI ini kosong."));
        if (!Object.keys(data).length) throw KError("Tidak ada baris kunci=nilai di file INI ini.");
        return textOut(item, "json", JSON.stringify(data, null, 2), "application/json", "INI jadi JSON. Semua nilai tetap teks.");
      });
    },
    "env-to-json": function (item) {
      return item.file.text().then(function (t) {
        var data = parseEnv(needText(t, "File .env ini kosong."));
        var n = Object.keys(data).length;
        if (!n) throw KError("Tidak ada baris KEY=nilai di file ini.");
        return textOut(item, "json", JSON.stringify(data, null, 2), "application/json", n + " variabel jadi JSON. Semua nilai tetap teks.");
      });
    },
    "csv-to-yaml": function (item) {
      return Promise.all([item.file.text(), loadYaml()]).then(function (r) {
        var rows = rowsToObjects(parseDelim(needText(r[0].replace(/^﻿/, ""), "CSV ini kosong."), ","));
        return textOut(item, "yaml", r[1].dump(rows, { noRefs: true, lineWidth: -1 }), "text/yaml;charset=utf-8", rows.length + " baris CSV jadi YAML. Baris pertama dipakai sebagai kunci.");
      });
    },
    "csv-to-json": function (item) {
      return item.file.text().then(function (t) {
        var rows = rowsToObjects(parseDelim(t, ","));
        return textOut(item, "json", JSON.stringify(rows, null, 2), "application/json", rows.length + " baris jadi JSON. Baris pertama CSV dipakai sebagai kunci.");
      });
    },
    "json-to-csv": function (item) {
      return readObjectArray(item).then(function (data) {
        return textOut(item, "csv", "\uFEFF" + csvString(objectsToRows(data), ","), "text/csv;charset=utf-8", data.length + " baris JSON jadi CSV UTF-8.");
      });
    },
    "csv-to-tsv": function (item) {
      return item.file.text().then(function (t) {
        return textOut(item, "tsv", csvString(parseDelim(t, ","), "\t"), "text/tab-separated-values", "CSV jadi TSV (pemisah tab).");
      });
    },
    "tsv-to-csv": function (item) {
      return item.file.text().then(function (t) {
        return textOut(item, "csv", "\uFEFF" + csvString(parseDelim(t, "\t"), ","), "text/csv;charset=utf-8", "TSV jadi CSV UTF-8.");
      });
    },
    "tsv-to-json": function (item) {
      return item.file.text().then(function (t) {
        var rows = rowsToObjects(parseDelim(t, "\t"));
        return textOut(item, "json", JSON.stringify(rows, null, 2), "application/json", rows.length + " baris jadi JSON; baris pertama dipakai sebagai kunci.");
      });
    },
    "csv-to-jsonl": function (item) {
      return item.file.text().then(function (t) {
        var rows = rowsToObjects(parseDelim(t, ","));
        return textOut(item, "jsonl", rows.map(function (r) { return JSON.stringify(r); }).join("\n"), "application/x-ndjson", rows.length + " baris jadi JSONL.");
      });
    },
    "jsonl-to-csv": function (item) {
      return item.file.text().then(function (t) {
        var rows = [], skipped = 0;
        t.split(/\r?\n/).forEach(function (l) {
          var s = l.trim();
          if (!s) return;
          try { rows.push(JSON.parse(s)); } catch (e) { skipped++; }
        });
        if (!rows.length || typeof rows[0] !== "object" || rows[0] === null) throw KError("Tidak ada baris JSON yang valid.");
        return textOut(item, "csv", "\uFEFF" + csvString(objectsToRows(rows), ","), "text/csv;charset=utf-8",
          rows.length + " baris jadi CSV" + (skipped ? ", " + skipped + " baris gagal dibaca dan dilewati" : "") + ".");
      });
    },
    "json-to-jsonl": function (item) {
      return readJson(item).then(function (data) {
        if (!Array.isArray(data)) throw KError("JSON harus berupa array agar bisa jadi JSONL.");
        return textOut(item, "jsonl", data.map(function (d) { return JSON.stringify(d); }).join("\n"), "application/x-ndjson", data.length + " baris JSONL.");
      });
    },
    "jsonl-to-json": function (item) {
      return item.file.text().then(function (t) {
        var rows = [], skipped = 0;
        t.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (l) {
          try { rows.push(JSON.parse(l)); } catch (e) { skipped++; }
        });
        if (!rows.length) throw KError("Tidak ada baris JSON yang valid.");
        return textOut(item, "json", JSON.stringify(rows, null, 2), "application/json",
          rows.length + " baris jadi array JSON" + (skipped ? ", " + skipped + " baris gagal dibaca dan dilewati" : "") + ".");
      });
    },
    "json-to-xml": function (item) {
      return readJson(item).then(function (data) {
        var build = function (key, v, depth) {
          var pad = "  ".repeat(depth);
          if (v === null || typeof v !== "object") return pad + "<" + key + ">" + escHtml(v) + "</" + key + ">";
          if (Array.isArray(v)) return v.map(function (x) { return build(key, x, depth); }).join("\n");
          var inner = Object.keys(v).map(function (k) { return build(k.replace(/[^\w.-]/g, "_"), v[k], depth + 1); }).join("\n");
          return pad + "<" + key + ">\n" + inner + "\n" + pad + "</" + key + ">";
        };
        var xmlData = Array.isArray(data) ? { item: data } : data; // satu elemen akar, array jadi <item> berulang
        return textOut(item, "xml", '<?xml version="1.0" encoding="UTF-8"?>\n' + build("root", xmlData, 0), "application/xml",
          "Objek jadi elemen bersarang; array jadi elemen berulang.");
      });
    },
    "xml-to-json": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File XML ini kosong.");
        return textOut(item, "json", JSON.stringify(xmlToData(t), null, 2), "application/json",
          "Elemen bersarang jadi objek; elemen berulang jadi array. Atribut tidak disalin.");
      });
    },
    "xml-to-yaml": function (item) {
      return Promise.all([item.file.text(), loadYaml()]).then(function (r) {
        needText(r[0], "File XML ini kosong.");
        return textOut(item, "yaml", r[1].dump(xmlToData(r[0]), { noRefs: true, lineWidth: -1 }), "text/yaml;charset=utf-8",
          "XML jadi YAML. Elemen berulang jadi daftar. Atribut tidak disalin.");
      });
    },
    "format-json": function (item) {
      return readJson(item).then(function (data) {
        return textOut(item, "json", JSON.stringify(data, null, 2), "application/json", "JSON dirapikan dengan indentasi 2 spasi, isinya sama.");
      });
    },
    "minify-json": function (item) {
      return readJson(item).then(function (data) {
        return textOut(item, "json", JSON.stringify(data), "application/json", "Spasi dan baris baru dibuang; isinya sama.");
      });
    },
    "csv-to-html": function (item) {
      return item.file.text().then(function (t) {
        var rows = parseDelim(t, ",");
        return textOut(item, "html", htmlDoc(htmlTable(rows)), "text/html", "Tabel HTML dari " + Math.max(rows.length - 1, 0) + " baris data.");
      });
    },
    "json-to-html": function (item) {
      return readObjectArray(item).then(function (data) {
        var keys = Object.keys(data[0]);
        var rows = [keys].concat(data.slice(0, 499).map(function (d) { return keys.map(function (k) { return d[k] == null ? "" : String(d[k]); }); }));
        return textOut(item, "html", htmlDoc(htmlTable(rows)), "text/html", "Tabel HTML dari " + (rows.length - 1) + " baris data.");
      });
    },
    "srt-to-vtt": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File subtitle ini kosong.");
        return textOut(item, "vtt", "WEBVTT\n\n" + t.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2"), "text/vtt", "Format waktu dikonversi jadi WebVTT (titik).");
      });
    },
    "vtt-to-srt": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File subtitle ini kosong.");
        var body = t.replace(/^WEBVTT.*\n?/i, "").replace(/^NOTE[\s\S]*?\n\n/gm, "");
        var cues = body.split(/\n{2,}/).map(function (b) { return b.trim(); }).filter(Boolean)
          .map(function (b) { return b.split("\n").filter(function (l) { return !/^\s*(align|position|line|size|vertical)/.test(l); }).join("\n"); })
          .map(function (b) { return b.replace(/(\d{2}:\d{2})\.(\d{3}) --> (\d{2}:\d{2})\.(\d{3})[^\n]*/g, "$1,$2 --> $3,$4"); })
          .filter(function (b) { return /-->/.test(b); });
        if (!cues.length) throw KError("Tidak ada cue subtitle yang bisa dikonversi.");
        var srt = cues.map(function (c, i) { return (i + 1) + "\n" + c; }).join("\n\n") + "\n";
        return textOut(item, "srt", srt, "text/plain", cues.length + " cue dikonversi jadi SRT.");
      });
    },
    "ass-to-srt": function (item) { return item.file.text().then(function (t) { return cuesToSrt(item, parseAssCues(t)); }); },
    "ass-to-vtt": function (item) { return item.file.text().then(function (t) { return cuesToVtt(item, parseAssCues(t)); }); },
    "sbv-to-srt": function (item) { return item.file.text().then(function (t) { return cuesToSrt(item, parseSbvCues(t)); }); },
    "sbv-to-vtt": function (item) { return item.file.text().then(function (t) { return cuesToVtt(item, parseSbvCues(t)); }); },
    "sub-to-ass": function (item) { return item.file.text().then(function (t) { return cuesToAss(item, parseAnyCues(item.kind, t), "ass"); }); },
    "sub-to-ssa": function (item) { return item.file.text().then(function (t) { return cuesToAss(item, parseAnyCues(item.kind, t), "ssa"); }); },
    "sub-to-sbv": function (item) { return item.file.text().then(function (t) { return cuesToSbv(item, parseAnyCues(item.kind, t)); }); },
    "geo-to-geojson": geoOp(geoToGeoJson),
    "geo-to-gpx": geoOp(geoToGpx),
    "geo-to-kml": geoOp(geoToKml),
    "geo-to-csv": geoOp(geoToCsv),
    "txt-to-html": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File teks ini kosong.");
        var body = t.split(/\r?\n/).map(function (l) { return l.trim() ? "<p>" + escHtml(l.trim()) + "</p>" : ""; }).filter(Boolean).join("\n");
        return textOut(item, "html", '<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>' + escHtml(baseName(item.file.name)) + "</title><body>" + body + "</body></html>", "text/html", "Setiap baris jadi paragraf HTML.");
      });
    },
    "txt-to-md": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File teks ini kosong.");
        return textOut(item, "md", t, "text/markdown", "Teks tersalin apa adanya sebagai Markdown. Tambahkan tanda # untuk judul atau ** untuk tebal bila perlu.");
      });
    },
    "md-to-html": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File Markdown ini kosong.");
        var out = [], inCode = false, listOpen = false;
        var closeList = function () { if (listOpen) { out.push("</ul>"); listOpen = false; } };
        t.split(/\r?\n/).forEach(function (raw) {
          var line = raw.replace(/\s+$/, "");
          if (/^```/.test(line)) { closeList(); out.push(inCode ? "</pre>" : "<pre>"); inCode = !inCode; return; }
          if (inCode) { out.push(escHtml(line)); return; }
          var h = /^(#{1,6})\s+(.*)$/.exec(line);
          if (h) { closeList(); out.push("<h" + h[1].length + ">" + mdInline(h[2]) + "</h" + h[1].length + ">"); return; }
          if (/^[-*]\s+/.test(line)) {
            if (!listOpen) { out.push("<ul>"); listOpen = true; }
            out.push("<li>" + mdInline(line.replace(/^[-*]\s+/, "")) + "</li>");
            return;
          }
          closeList();
          if (line.trim()) out.push("<p>" + mdInline(line) + "</p>");
        });
        closeList();
        var html = '<!DOCTYPE html><html lang="id"><meta charset="utf-8"><title>' + escHtml(baseName(item.file.name)) + "</title><body>" + out.join("\n") + "</body></html>";
        return textOut(item, "html", html, "text/html", "Judul, tebal/miring, kode, dan daftar dikonversi. Tabel dan gambar belum didukung.");
      });
    },
    "html-to-txt": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File HTML ini kosong.");
        var doc = new DOMParser().parseFromString(t, "text/html");
        doc.querySelectorAll("script,style").forEach(function (el) { el.remove(); });
        var html = doc.body.innerHTML.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6]|tr|pre|blockquote|td|th)>/gi, "\n");
        var text = html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
          .split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).join("\n");
        if (!text) throw KError("Tidak ada teks yang bisa diambil.");
        return textOut(item, "txt", text, "text/plain;charset=utf-8", "Teks diambil dari HTML; tag dan skrip dibuang.");
      });
    },
    "html-to-md": function (item) {
      return item.file.text().then(function (t) {
        needText(t, "File HTML ini kosong.");
        var doc = new DOMParser().parseFromString(t, "text/html");
        doc.querySelectorAll("script,style,nav,footer,header,svg,img").forEach(function (el) { el.remove(); });
        var inline = function (h) {
          return h.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**").replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
            .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`").replace(/<[^>]+>/g, "");
        };
        var out = [];
        Array.prototype.slice.call(doc.body.children).forEach(function (el) {
          var tag = el.tagName.toLowerCase();
          if (/^h[1-6]$/.test(tag)) out.push("#".repeat(+tag[1]) + " " + inline(el.innerHTML).trim());
          else if (tag === "p") { var s = inline(el.innerHTML).trim(); if (s) out.push(s); }
          else if (tag === "ul" || tag === "ol") Array.prototype.slice.call(el.querySelectorAll("li")).forEach(function (li) { out.push("- " + inline(li.innerHTML).trim()); });
          else if (tag === "pre") out.push("```\n" + el.textContent + "\n```");
          else if (tag === "blockquote") out.push("> " + inline(el.innerHTML).trim());
          else { var t2 = inline(el.innerHTML).trim(); if (t2) out.push(t2); }
        });
        var md = out.join("\n\n");
        if (!md.trim()) throw KError("Tidak ada konten yang bisa dikonversi.");
        return textOut(item, "md", md, "text/markdown", "Judul, paragraf, daftar, dan kode dikonversi. Tabel dan gambar belum didukung.");
      });
    }
  };

  // ---- model 3D: STL, OBJ, GLB, GLTF (geometri statis saja, di browser) ----
  // Format internal: pos = [x,y,z, ...] (datar), idx = [a,b,c, ...] (tiap 3 indeks satu segitiga).
  var MESH_MAX_VERTS = 3000000;
  var GLB_MAGIC = 0x46546c67, GLB_JSON = 0x4e4f534a, GLB_BIN = 0x004e4942;
  var GLTF_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  var GLTF_CSIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  var MESH_MIME = { stl: "model/stl", obj: "model/obj;charset=utf-8", glb: "model/gltf-binary", gltf: "model/gltf+json;charset=utf-8" };
  function meshCheck(m) {
    if (!m.idx.length) throw KError("Tidak ada segitiga di model ini. Pastikan file tidak rusak.");
    if (m.pos.length / 3 > MESH_MAX_VERTS) throw KError("Model terlalu besar. Maksimal 3 juta vertex.");
    return m;
  }
  // Segitiga STL: vertex yang sama digabung.
  function meshFromTris(tris) {
    var keys = new Map(), pos = [], idx = [];
    tris.forEach(function (tri) {
      tri.forEach(function (p) {
        if (!isFinite(p[0]) || !isFinite(p[1]) || !isFinite(p[2])) throw KError("STL ini berisi koordinat yang tidak valid.");
        var k = p[0] + " " + p[1] + " " + p[2];
        var i = keys.get(k);
        if (i === undefined) { i = pos.length / 3; keys.set(k, i); pos.push(p[0], p[1], p[2]); }
        idx.push(i);
      });
    });
    return meshCheck({ pos: pos, idx: idx });
  }
  function meshFromObj(text) {
    var m = parseObj(needText(text, "File OBJ ini kosong."));
    var pos = [], idx = [];
    m.verts.forEach(function (v) { pos.push(v[0], v[1], v[2]); });
    m.faces.forEach(function (f) { idx.push(f[0], f[1], f[2]); });
    return meshCheck({ pos: pos, idx: idx });
  }
  function gltfJson(bytes) {
    try { return JSON.parse(new TextDecoder("utf-8").decode(bytes)); }
    catch (e) { throw KError("File GLTF tidak valid. Isi JSON rusak."); }
  }
  // Data URI base64 (buffer tertanam). Aset eksternal tidak dimuat.
  function decodeDataUri(uri) {
    var comma = uri.indexOf(",");
    if (comma < 0 || uri.slice(0, comma).indexOf(";base64") < 0) throw KError("Buffer GLTF harus base64 tertanam.");
    var bin;
    try { bin = atob(uri.slice(comma + 1)); } catch (e) { throw KError("Buffer GLTF tidak valid."); }
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // Baca accessor jadi angka datar. want = { type, comp } untuk memastikan format.
  function gltfReadAccessor(json, buffers, ai, want) {
    var acc = json.accessors && json.accessors[ai];
    if (!acc) throw KError("Data GLTF tidak lengkap.");
    var n = GLTF_SIZE[acc.type], csz = GLTF_CSIZE[acc.componentType];
    if (!n || !csz || (want && ((want.type && acc.type !== want.type) || (want.comp && acc.componentType !== want.comp)))) {
      throw KError("Format data GLTF belum didukung.");
    }
    if (acc.normalized) throw KError("Data GLTF terkuantisasi belum didukung.");
    var view = json.bufferViews && json.bufferViews[acc.bufferView];
    var buf = view && buffers[view.buffer];
    if (!buf) throw KError("Data GLTF tidak lengkap.");
    var stride = view.byteStride || n * csz, base = (view.byteOffset || 0) + (acc.byteOffset || 0), count = acc.count || 0;
    if (count > 0 && base + stride * (count - 1) + n * csz > buf.byteLength) throw KError("Data GLTF melebihi ukuran buffer.");
    var dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), out = new Array(count * n), ct = acc.componentType;
    for (var i = 0; i < count; i++) {
      for (var c = 0; c < n; c++) {
        var off = base + i * stride + c * csz;
        out[i * n + c] = ct === 5120 ? dv.getInt8(off) : ct === 5121 ? dv.getUint8(off) : ct === 5122 ? dv.getInt16(off, true)
          : ct === 5123 ? dv.getUint16(off, true) : ct === 5125 ? dv.getUint32(off, true) : dv.getFloat32(off, true);
      }
    }
    return out;
  }
  // Matriks 4x4 kolom-major (format glTF). a dikali b.
  function matMul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function gltfNodeMatrix(n) {
    if (n.matrix) return n.matrix;
    var t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
    var x = q[0], y = q[1], z = q[2], w = q[3];
    return [
      (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
      2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
      t[0], t[1], t[2], 1
    ];
  }
  // GLB atau GLTF dengan buffer tertanam. Hierarki node diterapkan, mesh digabung jadi satu.
  function gltfMesh(buf, isGlb) {
    var json, bin = null, dv = new DataView(buf);
    if (isGlb) {
      if (buf.byteLength < 20 || dv.getUint32(0, true) !== GLB_MAGIC || dv.getUint32(4, true) !== 2) throw KError("File GLB tidak valid.");
      var jl = dv.getUint32(12, true);
      if (dv.getUint32(16, true) !== GLB_JSON || 20 + jl > buf.byteLength) throw KError("File GLB tidak valid.");
      json = gltfJson(new Uint8Array(buf, 20, jl));
      var off = 20 + jl;
      while (off + 8 <= buf.byteLength) {
        var cl = dv.getUint32(off, true);
        if (off + 8 + cl > buf.byteLength) break;
        if (dv.getUint32(off + 4, true) === GLB_BIN) { bin = new Uint8Array(buf, off + 8, cl); break; }
        off += 8 + cl;
      }
    } else {
      json = gltfJson(new Uint8Array(buf));
    }
    var buffers = (json.buffers || []).map(function (b, i) {
      if (!b.uri) {
        if (i === 0 && bin) return bin;
        throw KError("Buffer GLTF tidak tertanam.");
      }
      if (b.uri.indexOf("data:") !== 0) throw KError("Aset eksternal tidak dimuat. GLTF harus memakai buffer tertanam.");
      return decodeDataUri(b.uri);
    });
    var nodes = json.nodes || [], meshes = json.meshes || [], pos = [], idx = [], seen = new Array(nodes.length).fill(false);
    function addPrim(prim, world) {
      var mode = prim.mode === undefined ? 4 : prim.mode;
      if (mode < 4 || mode > 6) return; // titik dan garis dilewati
      var pa = prim.attributes && prim.attributes.POSITION;
      if (pa === undefined) return;
      var P = gltfReadAccessor(json, buffers, pa, { type: "VEC3", comp: 5126 });
      var base = pos.length / 3, nv = P.length / 3;
      if (base + nv > MESH_MAX_VERTS) throw KError("Model terlalu besar. Maksimal 3 juta vertex.");
      for (var i = 0; i < nv; i++) {
        var x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
        pos.push(
          world[0] * x + world[4] * y + world[8] * z + world[12],
          world[1] * x + world[5] * y + world[9] * z + world[13],
          world[2] * x + world[6] * y + world[10] * z + world[14]
        );
      }
      var I2;
      if (prim.indices !== undefined) {
        var ia = json.accessors && json.accessors[prim.indices];
        if (!ia || [5121, 5123, 5125].indexOf(ia.componentType) < 0) throw KError("Indeks GLTF tidak valid.");
        I2 = gltfReadAccessor(json, buffers, prim.indices, { type: "SCALAR" });
      } else {
        I2 = new Array(nv);
        for (i = 0; i < nv; i++) I2[i] = i;
      }
      var n = I2.length;
      function tri(a, b, c) {
        if (a >= nv || b >= nv || c >= nv) throw KError("Indeks GLTF di luar batas.");
        idx.push(base + a, base + b, base + c);
      }
      if (mode === 4) {
        for (i = 0; i + 2 < n; i += 3) tri(I2[i], I2[i + 1], I2[i + 2]);
      } else if (mode === 5) {
        for (i = 0; i + 2 < n; i++) {
          if (i % 2) tri(I2[i + 1], I2[i], I2[i + 2]); else tri(I2[i], I2[i + 1], I2[i + 2]);
        }
      } else {
        for (i = 1; i + 1 < n; i++) tri(I2[0], I2[i], I2[i + 1]);
      }
    }
    function visit(ni, parent) {
      var node = nodes[ni];
      if (!node) throw KError("Node GLTF tidak valid.");
      if (seen[ni]) throw KError("Hierarki node GLTF berulang.");
      seen[ni] = true;
      var world = matMul(parent, gltfNodeMatrix(node));
      if (node.mesh !== undefined) {
        var mesh = meshes[node.mesh];
        if (!mesh) throw KError("Mesh GLTF tidak valid.");
        (mesh.primitives || []).forEach(function (p) { addPrim(p, world); });
      }
      (node.children || []).forEach(function (c) { visit(c, world); });
    }
    var roots;
    if (json.scenes && json.scenes.length) {
      var sc = json.scenes[json.scene || 0];
      roots = sc ? sc.nodes || [] : [];
    } else {
      var isChild = {};
      nodes.forEach(function (n) { (n.children || []).forEach(function (c) { isChild[c] = true; }); });
      roots = nodes.map(function (n, i) { return i; }).filter(function (i) { return !isChild[i]; });
    }
    var identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    roots.forEach(function (r) { visit(r, identity); });
    return meshCheck({ pos: pos, idx: idx });
  }
  function meshStl(m) {
    var P = m.pos, I = m.idx, n = I.length / 3, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
    "Konvertin model ke STL".split("").forEach(function (ch, i) { dv.setUint8(i, ch.charCodeAt(0)); });
    dv.setUint32(80, n, true);
    for (var k = 0; k < n; k++) {
      var a = I[3 * k] * 3, b = I[3 * k + 1] * 3, c = I[3 * k + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      var vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      var vals = [nx / len, ny / len, nz / len, P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]];
      var off = 84 + 50 * k;
      for (var j = 0; j < 12; j++) dv.setFloat32(off + 4 * j, vals[j], true);
      dv.setUint16(off + 48, 0, true);
    }
    return buf;
  }
  function fmtNum(x) { return String(+x.toPrecision(7)); }
  function meshObjText(m) {
    var P = m.pos, I = m.idx, lines = ["# Dibuat Konvertin"], i;
    for (i = 0; i < P.length; i += 3) lines.push("v " + fmtNum(P[i]) + " " + fmtNum(P[i + 1]) + " " + fmtNum(P[i + 2]));
    for (i = 0; i < I.length; i += 3) lines.push("f " + (I[i] + 1) + " " + (I[i + 1] + 1) + " " + (I[i + 2] + 1));
    return lines.join("\n") + "\n";
  }
  // glTF dengan satu mesh, satu buffer: indeks uint32 lalu posisi float32. Normal tidak ditulis (viewer menghitung normal datar).
  function meshGltf(m) {
    var P = m.pos, I = m.idx, nv = P.length / 3, ni = I.length, ib = ni * 4, vb = nv * 12;
    var buf = new ArrayBuffer(ib + vb), dv = new DataView(buf), i, c;
    for (i = 0; i < ni; i++) dv.setUint32(i * 4, I[i], true);
    var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (i = 0; i < nv; i++) {
      for (c = 0; c < 3; c++) {
        var v = Math.fround(P[3 * i + c]);
        dv.setFloat32(ib + 12 * i + 4 * c, v, true);
        if (v < mn[c]) mn[c] = v;
        if (v > mx[c]) mx[c] = v;
      }
    }
    var maxIdx = 0;
    for (i = 0; i < ni; i++) if (I[i] > maxIdx) maxIdx = I[i];
    var json = {
      asset: { version: "2.0", generator: "Konvertin" },
      scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0, mode: 4 }] }],
      accessors: [
        { bufferView: 0, componentType: 5125, count: ni, type: "SCALAR", max: [maxIdx], min: [0] },
        { bufferView: 1, componentType: 5126, count: nv, type: "VEC3", min: mn, max: mx }
      ],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: ib, target: 34963 },
        { buffer: 0, byteOffset: ib, byteLength: vb, byteStride: 12, target: 34962 }
      ],
      buffers: [{ byteLength: buf.byteLength }]
    };
    return { json: json, bin: buf };
  }
  function encodeGlb(json, bin) {
    var js = new TextEncoder().encode(JSON.stringify(json)), jl = (js.length + 3) & ~3;
    var jsonBytes = new Uint8Array(jl).fill(0x20);
    jsonBytes.set(js);
    var total = 12 + 8 + jl + 8 + bin.byteLength;
    var out = new ArrayBuffer(total), dv = new DataView(out), u8 = new Uint8Array(out);
    dv.setUint32(0, GLB_MAGIC, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, jl, true); dv.setUint32(16, GLB_JSON, true); u8.set(jsonBytes, 20);
    var bo = 20 + jl;
    dv.setUint32(bo, bin.byteLength, true); dv.setUint32(bo + 4, GLB_BIN, true);
    u8.set(new Uint8Array(bin), bo + 8);
    return out;
  }
  function base64Of(buf) {
    var u8 = new Uint8Array(buf), s = "";
    for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function meshConvert(item, target, ctx) {
    var ext = extOf(item.file.name);
    return item.file.arrayBuffer().then(function (buf) {
      ctx.progress(0.3);
      var m;
      if (ext === "stl") m = meshFromTris(parseStl(buf));
      else if (ext === "obj") m = meshFromObj(new TextDecoder("utf-8").decode(buf));
      else if (ext === "glb" || ext === "gltf") m = gltfMesh(buf, ext === "glb");
      else throw KError(t("unknownType"));
      ctx.progress(0.7);
      var note = m.idx.length / 3 + " segitiga, " + m.pos.length / 3 + " vertex. Material, tekstur, rig, dan animasi tidak ikut.";
      var base = baseName(item.file.name);
      if (target === "stl") {
        return { blob: new Blob([meshStl(m)], { type: MESH_MIME.stl }), name: base + ".stl", note: note };
      }
      if (target === "obj") return textOut(item, "obj", meshObjText(m), MESH_MIME.obj, note);
      var g = meshGltf(m);
      if (target === "glb") {
        return { blob: new Blob([encodeGlb(g.json, g.bin)], { type: MESH_MIME.glb }), name: base + ".glb", note: note };
      }
      g.json.buffers[0].uri = "data:application/octet-stream;base64," + base64Of(g.bin);
      return textOut(item, "gltf", JSON.stringify(g.json), MESH_MIME.gltf, note);
    });
  }

  // ---- hash file: dihitung di browser lewat Web Crypto ----
  function hexOf(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  // ---- OBJ dan STL: geometri saja (vertex dan segitiga) ----
  function parseObj(text) {
    var verts = [], faces = [];
    text.split(/\r?\n/).forEach(function (raw) {
      var p = raw.trim().split(/\s+/);
      if (p[0] === "v" && p.length >= 4) {
        verts.push([+p[1], +p[2], +p[3]]);
      } else if (p[0] === "f" && p.length >= 4) {
        var idx = p.slice(1).map(function (s) {
          var n = parseInt(s.split("/")[0], 10);
          return n < 0 ? verts.length + n : n - 1; // indeks negatif dihitung dari vertex yang sudah ada
        });
        for (var i = 1; i < idx.length - 1; i++) faces.push([idx[0], idx[i], idx[i + 1]]); // face dipecah jadi segitiga
      }
    });
    if (verts.some(function (v) { return !isFinite(v[0]) || !isFinite(v[1]) || !isFinite(v[2]); })) {
      throw KError("OBJ ini berisi koordinat yang tidak valid.");
    }
    if (faces.some(function (f) { return f.some(function (k) { return !(k >= 0 && k < verts.length); }); })) {
      throw KError("Ada face di OBJ yang merujuk vertex yang tidak ada.");
    }
    return { verts: verts, faces: faces };
  }
  function parseStl(buf) {
    var dv = new DataView(buf), tris = [];
    var binary = buf.byteLength >= 84 && buf.byteLength === 84 + 50 * dv.getUint32(80, true);
    if (binary) {
      var n = dv.getUint32(80, true);
      for (var i = 0; i < n; i++) {
        var off = 84 + 50 * i, tri = [];
        for (var v = 0; v < 3; v++) {
          var b = off + 12 + 12 * v; // lewati normal 12 byte
          tri.push([dv.getFloat32(b, true), dv.getFloat32(b + 4, true), dv.getFloat32(b + 8, true)]);
        }
        tris.push(tri);
      }
    } else {
      var text = new TextDecoder("utf-8").decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, cur = [], m;
      while ((m = re.exec(text))) {
        cur.push([+m[1], +m[2], +m[3]]);
        if (cur.length === 3) { tris.push(cur); cur = []; }
      }
    }
    return tris;
  }
  var fileOps = {
    "obj-to-stl": function (item, o, ctx) {
      return item.file.text().then(function (t) {
        var m = parseObj(needText(t, "File OBJ ini kosong."));
        var n = m.faces.length;
        if (!n) throw KError("Tidak ada face di OBJ ini. Pastikan file berisi baris f.");
        var buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
        "Konvertin OBJ ke STL".split("").forEach(function (ch, i) { dv.setUint8(i, ch.charCodeAt(0)); });
        dv.setUint32(80, n, true);
        m.faces.forEach(function (f, k) {
          var a = m.verts[f[0]], b = m.verts[f[1]], c = m.verts[f[2]];
          var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
          var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
          var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          var vals = [nx / len, ny / len, nz / len, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]];
          var off = 84 + 50 * k;
          vals.forEach(function (x, j) { dv.setFloat32(off + 4 * j, x, true); });
          dv.setUint16(off + 48, 0, true);
        });
        ctx.progress(1);
        return { blob: new Blob([buf], { type: "model/stl" }), name: baseName(item.file.name) + ".stl", note: n + " segitiga jadi STL biner. Warna dan tekstur tidak ikut." };
      });
    },
    "stl-to-obj": function (item, o, ctx) {
      return item.file.arrayBuffer().then(function (buf) {
        var tris = parseStl(buf);
        if (!tris.length) throw KError("Tidak ada segitiga di STL ini. Pastikan file tidak rusak.");
        var keys = new Map(), verts = [];
        var faces = tris.map(function (tri) {
          return tri.map(function (p) {
            if (!isFinite(p[0]) || !isFinite(p[1]) || !isFinite(p[2])) throw KError("STL ini berisi koordinat yang tidak valid.");
            var q = p.map(function (x) { return +x.toPrecision(7); }); // 7 digit cukup untuk float 32-bit
            var k = q.join(" ");
            if (!keys.has(k)) { keys.set(k, verts.length + 1); verts.push(q); }
            return keys.get(k);
          });
        });
        var text = "# Dibuat Konvertin dari STL\n" +
          verts.map(function (p) { return "v " + p.join(" "); }).join("\n") + "\n" +
          faces.map(function (f) { return "f " + f.join(" "); }).join("\n") + "\n";
        ctx.progress(1);
        return textOut(item, "obj", text, "model/obj;charset=utf-8", faces.length + " segitiga jadi OBJ. Vertex yang sama digabung. Normal STL tidak ikut.");
      });
    },
    "file-hash": function (item, o, ctx) {
      ctx.progress(0.2);
      return item.file.arrayBuffer().then(function (buf) {
        ctx.progress(0.5);
        return Promise.all(["SHA-1", "SHA-256", "SHA-512"].map(function (algo) {
          return crypto.subtle.digest(algo, buf).then(function (d) {
            return (algo + "          ").slice(0, 10) + ": " + hexOf(d);
          });
        })).then(function (lines) {
          ctx.progress(1);
          var head = ["Nama file : " + item.file.name, "Ukuran    : " + fmtSize(item.file.size)];
          return {
            blob: new Blob([head.concat(lines).join("\n") + "\n"], { type: "text/plain;charset=utf-8" }),
            name: baseName(item.file.name) + "-hash.txt",
            note: "Hash dihitung di browser. File tidak diunggah ke server."
          };
        });
      });
    }
  };

  // ---- spreadsheet: SheetJS dimuat lokal dari vendor/ (tidak lewat CDN) ----
  var XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  var ODS_MIME = "application/vnd.oasis.opendocument.spreadsheet";
  function loadXlsx() {
    return window.XLSX ? Promise.resolve() : loadScript(APP_ROOT + "vendor/xlsx.full.min.js");
  }
  function readSheets(file, label) {
    return loadXlsx().then(function () {
      return file.arrayBuffer();
    }).then(function (buf) {
      return window.XLSX.read(buf, { type: "array" });
    }).catch(function (e) {
      if (e && e.user) throw e;
      throw KError("Gagal membaca " + label + ". Pastikan file tidak rusak atau terproteksi password.");
    });
  }
  // Pemisah CSV: pilih yang paling banyak muncul di baris pertama.
  function detectDelim(s) {
    var line = s.split(/\r?\n/)[0] || "", best = ",", n = -1;
    [",", ";", "\t", "|"].forEach(function (d) {
      var c = line.split(d).length - 1;
      if (c > n) { n = c; best = d; }
    });
    return best;
  }
  // CSV jadi workbook dengan semua sel bertipe teks (angka dan tanggal tidak diubah).
  function readCsvBook(file) {
    return loadXlsx().then(function () {
      return file.text();
    }).then(function (text) {
      var s = text.replace(/^﻿/, "");
      var rows = parseDelim(s, detectDelim(s));
      if (!rows.length) throw KError("CSV ini kosong.");
      var wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), "Sheet1");
      return wb;
    }).catch(function (e) {
      if (e && e.user) throw e;
      throw KError("Gagal membaca CSV. Pastikan formatnya teks CSV UTF-8.");
    });
  }
  // Batas baris per lembar untuk PDF (sisanya tidak dicetak).
  var PDF_MAX_ROWS = 2000;
  // Teks yang aman untuk Helvetica PDF (WinAnsi); karakter lain jadi "?".
  function pdfSafe(v) {
    return String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?").trim();
  }
  // Tiap lembar jadi satu halaman A4: 6 kolom pertama, 180 baris pertama.
  function sheetsToPdf(wb, outName, ctx) {
    var names = wb.SheetNames;
    if (!names.length) throw KError("Dokumen ini tidak berisi lembar kerja.");
    return loadPdfLib().then(function () {
      return window.PDFLib.PDFDocument.create();
    }).then(function (out) {
      var P = window.PDFLib;
      return Promise.all([out.embedFont(P.StandardFonts.Helvetica), out.embedFont(P.StandardFonts.HelveticaBold)]).then(function (fonts) {
        var A4 = [595.28, 841.89], M = 42, black = P.rgb(0, 0, 0);
        names.forEach(function (name, i) {
          ctx.progress(0.15 + 0.75 * i / names.length);
          var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: "" }).slice(0, PDF_MAX_ROWS);
          if (!rows.length) rows.push(["(lembar kosong)"]);
          var widest = 1;
          for (var k = 0; k < rows.length; k++) widest = Math.max(widest, (rows[k] || []).length);
          var cols = Math.min(6, widest);
          var colW = (A4[0] - 2 * M) / cols, maxChars = Math.floor(colW / 5.5);
          var page = null, y = 0;
          var newPage = function () {
            page = out.addPage(A4);
            y = A4[1] - M;
            page.drawText(pdfSafe(name).slice(0, 80), { x: M, y: y, size: 15, font: fonts[1], color: black });
            y -= 26;
          };
          newPage();
          for (var r = 0; r < rows.length; r++) {
            if (y < M + 16) newPage();
            var cells = (rows[r] || []).slice(0, cols).map(pdfSafe);
            if (!cells.some(Boolean)) { y -= 10; continue; }
            for (var c = 0; c < cells.length; c++) {
              if (!cells[c]) continue;
              page.drawText(cells[c].slice(0, maxChars), { x: M + c * colW, y: y, size: 10, font: fonts[0], color: black });
            }
            y -= 16;
          }
        });
        ctx.progress(0.95);
        return pdfBlob(out).then(function (blob) {
          ctx.progress(1);
          return { blob: blob, name: outName + ".pdf", note: "Tiap lembar kerja mulai di halaman baru dan bisa berlanjut ke banyak halaman. Format warna, grafik, dan merge sel tidak tersalin." };
        });
      });
    });
  }
  var sheetOps = {
    "json-to-xlsx": function (item, o, ctx) {
      return loadXlsx().then(function () { return readObjectArray(item); }).then(function (data) {
        var rows = data.map(function (obj) {
          var out = {};
          Object.keys(obj).forEach(function (k) {
            var v = obj[k];
            out[k] = v !== null && typeof v === "object" ? JSON.stringify(v) : v;
          });
          return out;
        });
        var wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rows), "Sheet1");
        var buf = window.XLSX.write(wb, { type: "array", bookType: "xlsx" });
        ctx.progress(1);
        return { blob: new Blob([buf], { type: XLSX_MIME }), name: baseName(item.file.name) + ".xlsx", note: rows.length + " objek JSON jadi satu lembar XLSX. Objek bertingkat ditulis sebagai teks." };
      });
    },
    "ods-to-csv": function (item, o, ctx) {
      return readSheets(item.file, "ODS").then(function (wb) {
        var first = wb.SheetNames[0];
        if (!first) throw KError("Workbook ini tidak berisi lembar kerja.");
        var text = window.XLSX.utils.sheet_to_csv(wb.Sheets[first]);
        ctx.progress(1);
        return {
          blob: new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }),
          name: baseName(item.file.name) + ".csv",
          note: "Lembar pertama (" + first + ") diekspor jadi CSV UTF-8."
        };
      });
    },
    "ods-to-xlsx": function (item, o, ctx) {
      return readSheets(item.file, "ODS").then(function (wb) {
        var buf = window.XLSX.write(wb, { type: "array", bookType: "xlsx" });
        ctx.progress(1);
        return { blob: new Blob([buf], { type: XLSX_MIME }), name: baseName(item.file.name) + ".xlsx", note: "Workbook ODS jadi XLSX, semua lembar kerja ikut." };
      });
    },
    "xlsx-to-json": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        var first = wb.SheetNames[0];
        if (!first) throw KError("Workbook ini tidak berisi lembar kerja.");
        var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[first], { defval: "" });
        ctx.progress(1);
        return {
          blob: new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
          name: baseName(item.file.name) + ".json",
          note: rows.length + " baris lembar pertama (" + first + ") jadi JSON. Baris pertama dipakai sebagai nama kunci."
        };
      });
    },
    "xlsx-to-html": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        var names = wb.SheetNames;
        if (!names.length) throw KError("Workbook ini tidak berisi lembar kerja.");
        var parts = names.map(function (name, i) {
          ctx.progress((i + 1) / names.length);
          var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: "" });
          rows = rows.map(function (r) { return (r || []).map(function (v) { return v == null ? "" : v; }); });
          var body = rows.length ? htmlTable(rows) : "<p>(lembar kosong)</p>";
          return "<h2>" + escHtml(name) + "</h2>\n" + body;
        });
        return {
          blob: new Blob([htmlDoc(parts.join("\n"))], { type: "text/html;charset=utf-8" }),
          name: baseName(item.file.name) + ".html",
          note: names.length + " lembar kerja jadi tabel HTML. Maksimal 500 baris per lembar."
        };
      });
    },
    "xlsx-to-tsv": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        var first = wb.SheetNames[0];
        if (!first) throw KError("Workbook ini tidak berisi lembar kerja.");
        var text = window.XLSX.utils.sheet_to_csv(wb.Sheets[first], { FS: "\t" });
        ctx.progress(1);
        return {
          blob: new Blob(["﻿" + text], { type: "text/tab-separated-values;charset=utf-8" }),
          name: baseName(item.file.name) + ".tsv",
          note: "Lembar pertama (" + first + ") diekspor jadi TSV UTF-8."
        };
      });
    },
    "xlsx-to-csv": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        var first = wb.SheetNames[0];
        if (!first) throw KError("Workbook ini tidak berisi lembar kerja.");
        var text = window.XLSX.utils.sheet_to_csv(wb.Sheets[first]);
        ctx.progress(1);
        return {
          blob: new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }),
          name: baseName(item.file.name) + ".csv",
          note: "Lembar pertama (" + first + ") diekspor jadi CSV UTF-8."
        };
      });
    },
    "csv-to-xlsx": function (item, o, ctx) {
      return readCsvBook(item.file).then(function (wb) {
        var buf = window.XLSX.write(wb, { type: "array", bookType: "xlsx" });
        ctx.progress(1);
        return { blob: new Blob([buf], { type: XLSX_MIME }), name: baseName(item.file.name) + ".xlsx", note: "CSV jadi workbook XLSX, satu lembar kerja." };
      });
    },
    "xlsx-to-ods": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        var buf = window.XLSX.write(wb, { type: "array", bookType: "ods" });
        ctx.progress(1);
        return { blob: new Blob([buf], { type: ODS_MIME }), name: baseName(item.file.name) + ".ods", note: "Workbook XLSX jadi ODS untuk LibreOffice, semua lembar kerja ikut." };
      });
    },
    "xlsx-to-pdf": function (item, o, ctx) {
      return readSheets(item.file, "XLSX").then(function (wb) {
        return sheetsToPdf(wb, baseName(item.file.name), ctx);
      });
    },
    "csv-to-pdf": function (item, o, ctx) {
      return readCsvBook(item.file).then(function (wb) {
        var title = baseName(item.file.name), sheets = {};
        sheets[title] = wb.Sheets["Sheet1"];
        return sheetsToPdf({ SheetNames: [title], Sheets: sheets }, title, ctx);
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
        if (jobId) fetch(api + "/api/jobs/" + jobId, { method: "DELETE", credentials: "include" }).catch(function () {});
        reject(KError(t("cancelled")));
      });
      var fd = new FormData();
      fd.append("type", cfg.job);
      fd.append("options", JSON.stringify(o.server || {}));
      fd.append("file", item.file, item.file.name);
      xhr.open("POST", api + "/api/jobs");
      xhr.withCredentials = true;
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
          fetch(api + "/api/jobs/" + jobId, { credentials: "include" }).then(function (r) { return r.json(); }).then(function (j) {
            if (aborted) return;
            if (j.status === "failed") return reject(KError(j.error || j.error_message || t("generic")));
            if (j.status === "done") {
              return fetch(api + "/api/jobs/" + jobId + "/download", { credentials: "include" }).then(function (r) {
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
          if (!paidPlan() && f.size > cfg.maxMB * 1048576) err = t("tooBig", { size: fmtSize(f.size), max: cfg.maxMB + " MB" });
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

    // file titipan dari beranda: sekali pakai, berlaku 5 menit
    if (window.indexedDB) {
      handoff("readwrite", function (s) {
        var req = s.get("next"); s.delete("next"); return req;
      }).then(function (d) {
        if (d && d.slug === cfg.slug && Date.now() - d.at < 300000) addFiles(d.files);
      }, function () {});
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
      if (textOps[cfg.op]) return textOps[cfg.op](it, o, ctx);
      if (fileOps[cfg.op]) return fileOps[cfg.op](it, o, ctx);
      if (sheetOps[cfg.op]) return sheetOps[cfg.op](it, o, ctx);
      if (cfg.op === "audio-convert") return audioConvert(it, o, ctx);
      if (cfg.op === "video-convert") return videoConvert(it, o, ctx);
      if (cfg.op === "mesh-convert") return meshConvert(it, cfg.out, ctx);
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
  initHeroDrop();
  initTool();
})();

// Iklan sementara sebelum unduhan. Tampil 10 detik untuk pengguna tanpa langganan aktif, bisa ditutup dengan tombol silang.
// Isinya slot iklan dan contoh QRIS untuk pemesanan.
(function () {
  var AD_MS = 10000;
  var AD_IMG = new URL("../img/qris-iklan.webp", document.currentScript.src).href;
  var adOpen = false;
  var replaying = false;

  function isPremium() {
    return document.body.classList.contains("premium-active");
  }

  function showDownloadAd(proceed) {
    adOpen = true;
    var previous = document.activeElement;
    var overlay = document.createElement("div");
    overlay.className = "ad-overlay";
    overlay.innerHTML =
      '<div class="ad-card" role="dialog" aria-modal="true" aria-label="Slot iklan Anda">' +
        '<button class="ad-close" type="button" aria-label="Tutup iklan">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button>' +
        '<span class="ad-label">Iklan</span>' +
        '<h2>Slot iklan Anda</h2>' +
        '<p>Bayar dengan QRIS di bawah untuk memesan slot.</p>' +
        '<img class="ad-qris" src="' + AD_IMG + '" width="680" height="958" alt="Kode QRIS untuk memesan slot iklan" decoding="async">' +
      '</div>';
    document.body.appendChild(overlay);
    var closeButton = overlay.querySelector(".ad-close");

    var timer = null;
    function finish() {
      if (!adOpen) return;
      adOpen = false;
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      if (previous && previous.focus) previous.focus();
      proceed();
    }
    function onKey(event) {
      if (event.key === "Escape") { event.preventDefault(); finish(); }
    }
    closeButton.addEventListener("click", finish);
    document.addEventListener("keydown", onKey, true);
    timer = setTimeout(finish, AD_MS);
    closeButton.focus();
  }

  document.addEventListener("click", function (event) {
    if (replaying || !window.KONVERTIN || window.KONVERTIN.downloadAd === false) return;
    var target = event.target;
    if (!target || !target.closest) return;
    var trigger = target.closest("#files a.dl") || target.closest("#zip");
    if (!trigger || isPremium()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (adOpen) return;
    showDownloadAd(function () {
      replaying = true;
      try { trigger.click(); } finally { replaying = false; }
    });
  }, true);
})();
