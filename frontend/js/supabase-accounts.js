// Login dan riwayat lewat Supabase. Dipakai build mode Supabase (SUPABASE_URL + SUPABASE_KEY).
// Hanya memakai publishable/anon key. Akses data dibatasi RLS di sisi Supabase.
(function () {
  "use strict";
  var cfg = window.KONVERTIN || {};
  if (!cfg.supabaseUrl || !cfg.supabaseKey || !window.supabase) return;

  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  function $(id) { return document.getElementById(id); }

  function message(text, bad) {
    var el = $("account-message");
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || "";
    el.classList.toggle("err", !!bad);
  }
  function errorText(error) {
    var m = (error && error.message) || "";
    if (/invalid login credentials/i.test(m)) return "Email atau password belum cocok. Cek lagi, atau daftar kalau belum punya akun.";
    if (/email not confirmed/i.test(m)) return "Email belum dikonfirmasi. Cek inbox kamu.";
    if (/already registered/i.test(m)) return "Email ini sudah terdaftar. Coba masuk.";
    if (/rate limit/i.test(m)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    return "Permintaan gagal. Coba lagi.";
  }
  function displayName(user) {
    var meta = user.user_metadata || {};
    return meta.display_name || meta.full_name || meta.name || user.email || "Akun";
  }
  function refreshNav(user) {
    if ($("account-login-item")) $("account-login-item").hidden = !!user;
    if ($("account-menu-item")) $("account-menu-item").hidden = !user;
    var summary = $("account-menu-name");
    if (summary && user) {
      var name = displayName(user);
      var avatar = document.createElement("span");
      avatar.className = "account-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = name.charAt(0).toUpperCase();
      var label = document.createElement("span");
      label.className = "account-name";
      label.textContent = name;
      summary.textContent = "";
      summary.append(avatar, label);
      summary.title = name;
    }
  }
  function dateLabel(iso) {
    return iso ? new Date(iso).toLocaleString("id-ID") : "—";
  }
  function setStat(id, text) {
    var node = $(id);
    if (node) node.textContent = text;
  }
  function el(tag, text, className) {
    var node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  // Batas paket gratis: 20 konversi per hari. Dihitung per klik Konversi, bukan per file.
  // Pengguna dengan langganan aktif tidak dibatasi. Tamu dihitung di browser, pengguna login dihitung dari tabel riwayat.
  // Ini aturan aplikasi, bukan aturan server: file diproses di browser, jadi server tidak melihat konversinya.
  // Lihat bagian "Batas paket gratis" di README.
  var FREE_DAILY_LIMIT = 20;
  var GUEST_USAGE_KEY = "konvertin-usage-harian";

  function localDay() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function startOfToday() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function guestUsageToday() {
    try {
      var saved = JSON.parse(localStorage.getItem(GUEST_USAGE_KEY) || "null");
      return saved && saved.day === localDay() ? saved.count : 0;
    } catch (error) {
      return 0;
    }
  }
  function addGuestUsage() {
    try {
      localStorage.setItem(GUEST_USAGE_KEY, JSON.stringify({ day: localDay(), count: guestUsageToday() + 1 }));
    } catch (error) {
      // Penyimpanan browser diblokir. Konversi tetap berjalan tanpa penghitungan.
    }
  }
  function limitReached() {
    var error = new Error("Batas paket gratis tercapai: " + FREE_DAILY_LIMIT + " konversi per hari. Pilih Langganan untuk konversi tanpa batas, atau coba lagi besok.");
    error.user = true;
    return error;
  }
  function hasActivePlan() {
    return sb.from("subscriptions").select("plan_id").eq("status", "active").gt("ends_at", new Date().toISOString()).limit(1)
      .then(function (result) { return !!(result.data && result.data.length); });
  }
  function convertedTodayCount() {
    return sb.from("riwayat").select("id", { count: "exact", head: true }).gte("created_at", startOfToday().toISOString())
      .then(function (result) { return result.count || 0; });
  }

  // Dipanggil app.js sebelum konversi. Kalau ditolak, konversi tidak jalan dan pesannya ditampilkan.
  // Kalau pengecekan gagal karena koneksi, konversi tetap diizinkan supaya pengguna tidak terkunci.
  window.konvertinCheckUsage = function () {
    return Promise.resolve().then(function () { return sb.auth.getSession(); }).then(function (result) {
      var session = result.data && result.data.session;
      if (!session) {
        if (guestUsageToday() >= FREE_DAILY_LIMIT) throw limitReached();
        return null;
      }
      return hasActivePlan().then(function (premium) {
        if (premium) return null;
        return convertedTodayCount().then(function (total) {
          if (total >= FREE_DAILY_LIMIT) throw limitReached();
          return null;
        });
      });
    }).catch(function (error) {
      if (error && error.user) throw error;
      console.error("Cek batas konversi gagal:", error);
      return null;
    });
  };

  // Dipanggil app.js setelah konversi browser selesai. Tamu hanya dihitung di browser, tanpa riwayat.
  window.konvertinRecordHistory = function (toolType) {
    return sb.auth.getSession().then(function (result) {
      if (result.error) throw result.error;
      if (!result.data.session) {
        addGuestUsage();
        return null;
      }
      return sb.from("riwayat").insert({ tool: String(toolType).slice(0, 80) }).then(function (insertResult) {
        if (insertResult.error) throw insertResult.error;
        return null;
      });
    }).catch(function (error) {
      console.error("Riwayat konversi gagal disimpan:", error);
      throw new Error("Konversi berhasil, tetapi riwayat gagal disimpan. Coba masuk kembali. Detail: " + (error.message || "koneksi ke Supabase gagal"));
    });
  };

  // Validasi form akun saat field ditinggalkan (blur), pesan hilang begitu field diedit.
  // Submit tetap dicegat kalau masih ada field yang salah, dan fokus pindah ke field pertama yang salah.
  var FIELD_SELECTOR = "input[name], select[name], textarea[name]";
  function fieldMessage(field) {
    var v = field.validity;
    if (!field.willValidate || v.valid) return "";
    if (v.valueMissing) return "Kolom ini belum diisi. Isi dulu sebelum lanjut.";
    if (v.typeMismatch && field.type === "email") return "Format email belum sesuai, contoh: nama@email.com.";
    if (v.tooShort) return "Minimal " + field.minLength + " karakter. Sekarang " + field.value.length + ".";
    if (v.tooLong) return "Maksimal " + field.maxLength + " karakter.";
    return "Periksa lagi isi kolom ini.";
  }
  function fieldErrorNode(form, field, create) {
    var id = (form.id || "form") + "-" + field.name + "-error";
    var node = document.getElementById(id);
    if (!node && create) {
      node = el("span", null, "field-error");
      node.id = id;
      (field.closest("label") || field).insertAdjacentElement("afterend", node);
    }
    return node;
  }
  function clearFieldError(form, field) {
    var node = fieldErrorNode(form, field, false);
    if (node) node.remove();
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }
  function checkField(form, field) {
    var message = fieldMessage(field);
    if (!message) { clearFieldError(form, field); return true; }
    var node = fieldErrorNode(form, field, true);
    node.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", node.id);
    return false;
  }
  function initFieldValidation() {
    document.querySelectorAll("#login-form, #register-form, #verification-resend-form, #password-form").forEach(function (form) {
      var fields = Array.prototype.filter.call(form.querySelectorAll(FIELD_SELECTOR), function (field) {
        return field.type !== "hidden";
      });
      fields.forEach(function (field) {
        field.addEventListener("blur", function () { checkField(form, field); });
        field.addEventListener("input", function () { clearFieldError(form, field); });
      });
      form.addEventListener("submit", function (event) {
        var firstBad = null;
        fields.forEach(function (field) {
          if (!checkField(form, field) && !firstBad) firstBad = field;
        });
        if (firstBad) {
          event.preventDefault();
          event.stopImmediatePropagation();
          firstBad.focus();
        }
      }, true);
    });
  }

  function bindForm(id, action) {
    var form = $(id);
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      message("", false);
      action(new FormData(form)).catch(function (error) {
        message(errorText(error), true);
      }).then(function () { button.disabled = false; });
    });
  }

  function initForms() {
    initFieldValidation();
    bindForm("login-form", function (data) {
      return sb.auth.signInWithPassword({ email: data.get("email"), password: data.get("password") })
        .then(function (result) {
          if (result.error) throw result.error;
          location.href = "./riwayat.html";
        });
    });
    bindForm("register-form", function (data) {
      return sb.auth.signUp({
        email: data.get("email"),
        password: data.get("password"),
        options: {
          data: { display_name: String(data.get("display_name") || "").slice(0, 80) },
          emailRedirectTo: new URL("./akun.html", location.href).href,
        },
      }).then(function (result) {
        if (result.error) throw result.error;
        if (result.data.session) { location.href = "./riwayat.html"; return; }
        $("register-form").reset();
        message("Akun dibuat. Cek email untuk konfirmasi, lalu masuk.", false);
      });
    });
    document.querySelectorAll(".google-login").forEach(function (google) {
      google.addEventListener("click", function () {
        sb.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: new URL("./akun.html", location.href).href },
        }).then(function (result) { if (result.error) message(errorText(result.error), true); });
      });
    });
    document.addEventListener("click", function (event) {
      var logout = event.target.closest("[data-account-logout]");
      if (!logout) return;
      logout.disabled = true;
      sb.auth.signOut().then(function () {
        location.replace(new URL("./akun.html?logout=1", location.href).href);
      }).catch(function () { logout.disabled = false; message("Gagal keluar. Coba lagi.", true); });
    });
    function showView(name) {
      var login = $("login-view"), register = $("register-view");
      if (!login || !register) return;
      login.hidden = name !== "login";
      register.hidden = name !== "register";
      $("auth-title").textContent = name === "register" ? "Buat akun gratis" : "Selamat datang kembali";
      $("auth-subtitle").textContent = name === "register"
        ? "Daftar untuk menyimpan riwayat konversimu."
        : "Masuk ke akun Konvertin untuk menyimpan riwayat konversi.";
      message("", false);
    }
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-switch]");
      if (!link) return;
      event.preventDefault();
      showView(link.getAttribute("data-switch"));
    });
    if (location.hash === "#daftar") showView("register");
    if (new URLSearchParams(location.search).get("logout") === "1") message("Kamu berhasil keluar dari akun.", false);
  }

  function initAccountPage(user) {
    if (!$("account-signed-in")) return;
    $("account-signed-in").hidden = !user;
    $("account-forms").hidden = !!user;
    if (user) $("welcome-name").textContent = "Halo, " + displayName(user);
  }

  function fillStats(rows) {
    var weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    var counts = {};
    rows.forEach(function (row) { counts[row.tool] = (counts[row.tool] || 0) + 1; });
    var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    setStat("stat-total", rows.length >= 200 ? "200+" : String(rows.length));
    setStat("stat-week", String(rows.filter(function (row) {
      return new Date(row.created_at).getTime() >= weekAgo;
    }).length));
    setStat("stat-top", top ? String(top).replace(/-/g, " ") : "—");
  }
  function setAvatar(name) {
    var avatar = $("profile-avatar");
    if (avatar) avatar.textContent = (name || "?").trim().charAt(0).toUpperCase() || "?";
  }
  function historyToolName(row) {
    return String(row.tool || "Tool konversi").replace(/-/g, " ");
  }
  function renderHistoryRows(container, rows, emptyText, actionText, actionHref) {
    container.textContent = "";
    if (!rows.length) {
      var empty = el("div", null, "history-empty");
      empty.appendChild(el("span", "↗", "history-empty-icon"));
      empty.appendChild(el("h3", emptyText));
      empty.appendChild(el("p", "Setelah kamu memakai tool browser, aktivitasnya akan muncul di sini."));
      var action = el("a", actionText, "btn ghost");
      action.href = actionHref;
      empty.appendChild(action);
      container.appendChild(empty);
      return;
    }
    var wrap = el("div", null, "table-scroll history-table-scroll");
    var table = el("table");
    table.className = "history-table";
    table.setAttribute("aria-label", "Riwayat konversi");
    var head = el("tr");
    ["Tool", "Waktu"].forEach(function (name) { head.appendChild(el("th", name)); });
    table.appendChild(el("thead")).appendChild(head);
    var body = el("tbody");
    rows.forEach(function (row) {
      var tr = el("tr");
      var toolCell = el("td");
      var tool = historyToolName(row);
      var identity = el("span", null, "history-tool");
      identity.appendChild(el("span", tool.charAt(0).toUpperCase(), "history-tool-mark"));
      identity.appendChild(el("span", tool, "history-tool-name"));
      toolCell.appendChild(identity);
      tr.appendChild(toolCell);
      var timeCell = el("td");
      var time = document.createElement("time");
      time.dateTime = row.created_at || "";
      time.textContent = dateLabel(row.created_at);
      timeCell.appendChild(time);
      tr.appendChild(timeCell);
      body.appendChild(tr);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    container.appendChild(wrap);
  }

  // Halaman profil: data dari metadata akun Supabase, riwayat dari tabel riwayat.
  function initProfilePage(user) {
    var form = $("profile-form");
    if (!form) return;
    // Alamat lama setelah bayar (profil.html#billing): riwayat pembayaran sekarang di halaman langganan.
    if (location.hash === "#billing") { location.replace("./harga.html#pembayaran"); return; }
    if (!user) { location.href = "./akun.html"; return; }
    var meta = user.user_metadata || {};
    var name = displayName(user);
    $("dashboard-welcome").textContent = name;
    $("dashboard-email").textContent = user.email || "";
    setAvatar(name);
    form.elements.full_name.value = meta.full_name || "";
    form.elements.email.value = user.email || "";
    form.elements.display_name.value = meta.display_name || "";
    form.elements.phone.value = meta.phone || "";
    var registered = $("profile-registered");
    if (registered && user.created_at) {
      registered.textContent = "Terdaftar sejak " + new Date(user.created_at).toLocaleString("id-ID", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      }) + ".";
    }
    bindProfileForm(form);
    bindSecurity();
    loadPlanInfo();
  }
  function bindProfileForm(form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var displayValue = form.elements.display_name.value.trim();
      if (!displayValue) { message("Nama tampilan wajib diisi.", true); return; }
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      message("", false);
      sb.auth.updateUser({ data: {
        display_name: displayValue.slice(0, 80),
        full_name: form.elements.full_name.value.trim().slice(0, 80),
        phone: form.elements.phone.value.trim().slice(0, 30),
      } }).then(function (result) {
        if (result.error) throw result.error;
        var name = displayName(result.data.user);
        $("dashboard-welcome").textContent = name;
        setAvatar(name);
        refreshNav(result.data.user);
        message("Profil berhasil disimpan.", false);
      }).catch(function (error) {
        message(errorText(error), true);
      }).then(function () { button.disabled = false; });
    });
  }
  function shortDate(iso) {
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }
  // Status paket di bagian atas profil: gratis atau premium, dan sampai kapan masa aktifnya.
  function loadPlanInfo() {
    var badge = $("plan-badge");
    if (!badge) return;
    var detail = $("plan-detail");
    Promise.all([
      sb.from("subscriptions").select("plan_id,ends_at").eq("status", "active").gt("ends_at", new Date().toISOString()).order("ends_at", { ascending: false }).limit(1),
      sb.from("plans").select("plan_id,name"),
    ]).then(function (results) {
      if (results[0].error) throw results[0].error;
      var sub = (results[0].data || [])[0];
      if (!sub) {
        badge.textContent = "Gratis";
        badge.className = "profile-badge is-free";
        detail.textContent = "Batas " + FREE_DAILY_LIMIT + " konversi per hari. Berlangganan untuk konversi tanpa batas.";
        return;
      }
      var plans = results[1].data || [];
      var plan = plans.filter(function (p) { return p.plan_id === sub.plan_id; })[0];
      var days = Math.max(0, Math.ceil((new Date(sub.ends_at).getTime() - Date.now()) / 86400000));
      badge.textContent = "Premium";
      badge.className = "profile-badge is-premium";
      detail.textContent = (plan ? plan.name : "Premium") + " aktif sampai " + shortDate(sub.ends_at) + " (sisa " + days + " hari).";
    }).catch(function () {
      badge.textContent = "Paket belum bisa dimuat";
      badge.className = "profile-badge is-free";
      detail.textContent = "Muat ulang halaman untuk mencoba lagi.";
    });
  }
  function bindSecurity() {
    var passwordForm = $("password-form");
    if (passwordForm) passwordForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var newPassword = passwordForm.elements.new_password.value;
      var confirmPassword = passwordForm.elements.confirm_password.value;
      if (newPassword.length < 8) { message("Password minimal 8 karakter.", true); return; }
      if (newPassword !== confirmPassword) { message("Ulangi password baru belum sama.", true); return; }
      var button = passwordForm.querySelector("button[type=submit]");
      button.disabled = true;
      message("", false);
      sb.auth.updateUser({ password: newPassword }).then(function (result) {
        if (result.error) throw result.error;
        passwordForm.reset();
        message("Password berhasil diganti.", false);
      }).catch(function (error) {
        message(errorText(error), true);
      }).then(function () { button.disabled = false; });
    });
    var logoutAll = $("logout-all");
    if (logoutAll) logoutAll.addEventListener("click", function () {
      if (!window.confirm("Keluar dari semua perangkat? Kamu perlu masuk lagi di tiap perangkat.")) return;
      logoutAll.disabled = true;
      sb.auth.signOut({ scope: "global" }).then(function () {
        location.replace(new URL("./akun.html?logout=1", location.href).href);
      }).catch(function () { logoutAll.disabled = false; message("Gagal keluar dari semua perangkat. Coba lagi.", true); });
    });
  }

  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }
  function svgText(x, y, text, anchor) {
    var node = svgEl("text", { x: x, y: y, "text-anchor": anchor || "middle" });
    node.textContent = text;
    return node;
  }
  function dayKey(date) {
    return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
  }
  function startOfDayAgo(days) {
    var start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    return start;
  }
  // Satu ember per hari untuk N hari terakhir (waktu lokal), termasuk hari yang kosong.
  function trendBuckets(rows, days) {
    var buckets = [], index = {};
    var start = startOfDayAgo(days);
    for (var i = 0; i < days; i++) {
      var d = new Date(start.getTime());
      d.setDate(start.getDate() + i);
      var bucket = { date: d, count: 0 };
      index[dayKey(d)] = bucket;
      buckets.push(bucket);
    }
    rows.forEach(function (row) {
      var hit = index[dayKey(new Date(row.created_at))];
      if (hit) hit.count += 1;
    });
    return buckets;
  }
  function shortDayLabel(date) {
    return date.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  }
  function drawTrend(container, summary, rows, days, capped) {
    var buckets = trendBuckets(rows, days);
    var total = buckets.reduce(function (sum, b) { return sum + b.count; }, 0);
    container.textContent = "";
    summary.textContent = "";
    if (!total) {
      container.appendChild(el("p", "Belum ada konversi dalam " + days + " hari terakhir.", "muted"));
      return;
    }
    var max = buckets.reduce(function (m, b) { return Math.max(m, b.count); }, 1);
    var busiest = buckets.filter(function (b) { return b.count === max; })[0];
    var W = 600, H = 220, padL = 30, padT = 14, padB = 30;
    var plotH = H - padT - padB, plotW = W - padL - 6;
    var slot = plotW / buckets.length;
    var barW = Math.max(3, slot * 0.62);
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "class": "trend-svg",
      "aria-label": "Grafik konversi " + days + " hari terakhir, total " + total });
    svg.appendChild(svgEl("line", { x1: padL, x2: W - 6, y1: H - padB, y2: H - padB, "class": "chart-axis" }));
    svg.appendChild(svgText(padL - 6, padT + 10, String(max), "end"));
    buckets.forEach(function (b, i) {
      var h = (b.count / max) * plotH;
      var x = padL + i * slot + (slot - barW) / 2;
      var rect = svgEl("rect", { x: x, y: H - padB - h, width: barW, height: b.count ? Math.max(h, 2) : 0, "class": "chart-bar" });
      var title = svgEl("title");
      title.textContent = shortDayLabel(b.date) + ": " + b.count + " konversi";
      rect.appendChild(title);
      svg.appendChild(rect);
      if (days <= 7 || i % 5 === 0 || i === buckets.length - 1) {
        svg.appendChild(svgText(x + barW / 2, H - 10, shortDayLabel(b.date)));
      }
    });
    container.appendChild(svg);
    var avg = (total / days).toFixed(1).replace(".", ",");
    summary.textContent = "Total " + total + " konversi, rata-rata " + avg + " per hari. Hari tersibuk: " +
      shortDayLabel(busiest.date) + " (" + busiest.count + ")." + (capped ? " Grafik memakai 200 aktivitas terbaru." : "");
  }
  function drawTools(container, rows, days) {
    var start = startOfDayAgo(days).getTime();
    var counts = {};
    rows.forEach(function (row) {
      if (new Date(row.created_at).getTime() < start) return;
      var name = historyToolName(row);
      counts[name] = (counts[name] || 0) + 1;
    });
    var top = Object.keys(counts).map(function (name) { return { name: name, count: counts[name] }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, 5);
    container.textContent = "";
    if (!top.length) {
      container.appendChild(el("p", "Belum ada tool yang dipakai dalam rentang ini.", "muted"));
      return;
    }
    var max = top[0].count;
    var list = el("ul", null, "tool-bars");
    top.forEach(function (item) {
      var li = el("li", null, "tool-bar-row");
      var label = el("span", null, "tool-bar-label");
      label.appendChild(el("span", item.name));
      label.appendChild(el("span", String(item.count)));
      var track = el("span", null, "tool-bar-track");
      var fill = el("span", null, "tool-bar-fill");
      fill.style.width = Math.round((item.count / max) * 100) + "%";
      track.appendChild(fill);
      li.appendChild(label);
      li.appendChild(track);
      list.appendChild(li);
    });
    container.appendChild(list);
  }

  function initHistory(user) {
    var list = $("history-list");
    if (!list) return;
    if (!user) { location.href = "./akun.html"; return; }
    var search = $("history-search");
    var count = $("history-count");
    var trend = $("history-trend"), trendSummary = $("trend-summary"), tools = $("history-tools");
    var rangeBox = $("history-range");
    var chartRows = [], trendDays = 7;
    function drawCharts() {
      if (!trend || !trendSummary || !tools) return;
      drawTrend(trend, trendSummary, chartRows, trendDays, chartRows.length >= 200);
      drawTools(tools, chartRows, trendDays);
    }
    if (rangeBox) rangeBox.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-range]");
      if (!button) return;
      trendDays = Number(button.getAttribute("data-range")) || 7;
      Array.prototype.forEach.call(rangeBox.querySelectorAll("button[data-range]"), function (b) {
        b.setAttribute("aria-pressed", b === button ? "true" : "false");
      });
      drawCharts();
    });
    function render() {
      sb.from("riwayat").select("id, tool, created_at").order("created_at", { ascending: false }).limit(200)
        .then(function (result) {
          if (result.error) throw result.error;
          var rows = result.data;
          fillStats(rows);
          chartRows = rows;
          drawCharts();
          if (clear) clear.disabled = !rows.length;
          function draw() {
            var term = search ? search.value.trim().toLowerCase() : "";
            var filtered = term ? rows.filter(function (row) {
              return historyToolName(row).toLowerCase().indexOf(term) !== -1;
            }) : rows;
            renderHistoryRows(
              list,
              filtered,
              term ? "Tool tidak ditemukan" : "Belum ada riwayat konversi",
              term ? "Hapus pencarian" : "Jelajahi tool",
              term ? "#clear-search" : "./index.html#tool"
            );
            if (count) count.textContent = term
              ? "Menampilkan " + filtered.length + " dari " + rows.length + " aktivitas"
              : rows.length + (rows.length >= 200 ? "+ aktivitas terbaru" : " aktivitas tersimpan");
          }
          if (search && !search.dataset.bound) {
            search.addEventListener("input", draw);
            search.dataset.bound = "1";
          }
          draw();
        }).catch(function () {
          if (count) count.textContent = "Riwayat tidak tersedia";
          if (trend) trend.textContent = "Grafik belum bisa dimuat.";
          if (tools) tools.textContent = "Grafik belum bisa dimuat.";
          if (clear) clear.disabled = true;
          list.textContent = "Riwayat belum bisa dimuat. Coba muat ulang halaman.";
        });
    }
    var clear = $("clear-history");
    list.addEventListener("click", function (event) {
      if (event.target.closest('a[href="#clear-search"]')) {
        event.preventDefault();
        if (search) { search.value = ""; search.dispatchEvent(new Event("input", { bubbles: true })); search.focus(); }
      }
    });
    if (clear) clear.addEventListener("click", function () {
      if (!window.confirm("Hapus semua riwayat konversimu?")) return;
      clear.disabled = true;
      sb.from("riwayat").delete().eq("user_id", user.id).then(function (result) {
        if (result.error) throw result.error;
        message("Semua riwayat sudah dihapus.", false);
        render();
      }).catch(function () {
        message("Riwayat belum bisa dihapus. Coba lagi.", true);
      }).then(function () { clear.disabled = false; });
    });
    render();
  }

  // Dropdown akun: klik di luar, Escape, Tab keluar, dan panah atas/bawah.
  function initAccountMenu() {
    var menu = document.querySelector("details.account-menu");
    if (!menu) return;
    var summary = menu.querySelector("summary");
    function items() {
      return Array.prototype.slice.call(menu.querySelectorAll(".account-menu-panel a, .account-menu-panel button"));
    }
    function closeMenu(focusSummary) {
      menu.open = false;
      if (focusSummary && summary) summary.focus();
    }
    document.addEventListener("click", function (e) {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
    menu.addEventListener("focusout", function (e) {
      if (menu.open && !menu.contains(e.relatedTarget)) menu.open = false;
    });
    menu.addEventListener("keydown", function (e) {
      var list = items();
      if (!list.length) return;
      var index = list.indexOf(document.activeElement);
      if (e.key === "Escape" && menu.open) {
        e.preventDefault();
        closeMenu(true);
        return;
      }
      if (document.activeElement === summary) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!menu.open) menu.open = true;
          (e.key === "ArrowDown" ? list[0] : list[list.length - 1]).focus();
        }
        return;
      }
      if (index === -1) return;
      var next = null;
      if (e.key === "ArrowDown") next = list[(index + 1) % list.length];
      else if (e.key === "ArrowUp") next = list[(index - 1 + list.length) % list.length];
      else if (e.key === "Home") next = list[0];
      else if (e.key === "End") next = list[list.length - 1];
      if (next) { e.preventDefault(); next.focus(); }
    });
  }

  // Paket dan pembayaran. Paket dibaca publik (RLS: hanya yang aktif). Langganan dan pembayaran hanya milik user sendiri.
  // Checkout lewat Edge Function create-checkout; browser hanya menerima redirect_url Midtrans.
  var rupiahFormat = typeof Intl !== "undefined" ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }) : null;
  var PAYMENT_STATUS = { paid: "Lunas", pending: "Menunggu", failed: "Gagal", expired: "Kedaluwarsa", cancelled: "Dibatalkan" };
  function rupiahText(n) { return rupiahFormat ? rupiahFormat.format(n) : "Rp " + n; }
  function intervalText(value) { return value === "year" ? "tahun" : "bulan"; }
  function initBilling(user) {
    var list = $("plans-list");
    if (!list) return;
    var plansRequest = sb.from("plans").select("plan_id,name,interval,price").eq("active", true).order("price");
    var subRequest = user
      ? sb.from("subscriptions").select("plan_id,ends_at").eq("status", "active").gt("ends_at", new Date().toISOString()).order("ends_at", { ascending: false }).limit(1)
      : Promise.resolve({ data: [] });
    Promise.all([plansRequest, subRequest]).then(function (results) {
      if (results[0].error) throw results[0].error;
      var plans = results[0].data || [];
      var sub = (results[1].data || [])[0];
      renderPlans(list, plans, user, sub);
    }).catch(function () {
      list.textContent = "Paket belum bisa dimuat. Coba muat ulang halaman.";
    });
    list.addEventListener("click", function (event) {
      var button = event.target.closest("[data-plan]");
      if (!button || button.disabled) return;
      startCheckout(button);
    });
    if (user) {
      var history = $("pembayaran");
      if (history) history.hidden = false;
      loadPayments().then(function () {
        if (location.hash === "#pembayaran" && history) history.scrollIntoView();
      });
    }
  }
  var PLAN_FEATURES = ["Tanpa iklan", "Tanpa batas konversi harian"];
  var ICON_SHAPES = { check: "M20 6L9 17l-5-5", crown: "M2 18h20l-2-10-5 4-3-6-3 6-5-4z" };
  function svgIcon(name) {
    var svg = svgEl("svg", { "class": "ui-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    svg.appendChild(svgEl("path", { d: ICON_SHAPES[name] }));
    return svg;
  }
  // Persentase hemat paket tahunan dibanding bulanan, dihitung dari harga di database.
  function savingsPercent(plans, plan) {
    if (plan.interval !== "year") return 0;
    var monthly = plans.filter(function (p) { return p.interval === "month"; })[0];
    if (!monthly || !monthly.price) return 0;
    return Math.round((1 - plan.price / (monthly.price * 12)) * 100);
  }
  function renderPlans(container, plans, user, sub) {
    container.textContent = "";
    if (!plans.length) { container.textContent = "Belum ada paket berbayar."; return; }
    plans.forEach(function (plan) {
      var current = !!sub && sub.plan_id === plan.plan_id;
      var card = el("article", null, "plan-card" + (current ? " is-current" : ""));
      var top = el("div", null, "plan-card-top");
      top.appendChild(svgIcon("crown"));
      top.appendChild(el("h3", plan.name));
      card.appendChild(top);
      var save = savingsPercent(plans, plan);
      if (save > 0) card.appendChild(el("span", "Hemat " + save + "%", "plan-save"));
      card.appendChild(el("p", rupiahText(plan.price) + " / " + intervalText(plan.interval), "price"));
      var features = el("ul", null, "plan-features");
      PLAN_FEATURES.forEach(function (text) {
        var item = el("li");
        item.appendChild(svgIcon("check"));
        item.appendChild(document.createTextNode(text));
        features.appendChild(item);
      });
      card.appendChild(features);
      if (current && sub.ends_at) card.appendChild(el("p", "Aktif sampai " + shortDate(sub.ends_at) + ".", "muted plan-until"));
      if (!user) {
        var login = el("a", "Masuk untuk berlangganan", "btn");
        login.href = "akun.html";
        card.appendChild(login);
      } else {
        var button = el("button", current ? "Paket aktif" : "Bayar via Midtrans", "btn" + (current ? " ghost" : ""));
        button.type = "button";
        button.dataset.plan = plan.plan_id;
        button.disabled = current;
        card.appendChild(button);
      }
      container.appendChild(card);
    });
  }
  function invokeErrorText(error) {
    var fallback = "Pembayaran belum bisa dimulai. Coba lagi.";
    var response = error && error.context;
    if (response && typeof response.json === "function") {
      return response.json().then(function (body) { return (body && body.error) || fallback; }).catch(function () { return fallback; });
    }
    return Promise.resolve(fallback);
  }
  function startCheckout(button) {
    button.disabled = true;
    message("", false);
    sb.functions.invoke("create-checkout", { body: { plan_id: button.dataset.plan } }).then(function (result) {
      if (result.error) throw result.error;
      if (!result.data || !result.data.redirect_url) throw new Error("redirect_url kosong");
      location.href = result.data.redirect_url;
    }).catch(function (error) {
      return invokeErrorText(error).then(function (text) {
        message(text, true);
        button.disabled = false;
      });
    });
  }
  function loadPayments() {
    var box = $("payment-list");
    if (!box) return Promise.resolve();
    return sb.from("payments").select("order_id,amount,status,created_at,redirect_url").order("created_at", { ascending: false }).limit(20)
      .then(function (result) {
        if (result.error) throw result.error;
        renderPayments(box, result.data || []);
      }).catch(function () {
        box.textContent = "Riwayat pembayaran belum bisa dimuat.";
      });
  }
  function renderPayments(box, rows) {
    box.textContent = "";
    if (!rows.length) { box.appendChild(el("p", "Belum ada transaksi.", "muted")); return; }
    var table = document.createElement("table");
    var thead = document.createElement("thead");
    var headRow = document.createElement("tr");
    ["Tanggal", "Nominal", "Status", ""].forEach(function (name) { headRow.appendChild(el("th", name)); });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.appendChild(el("td", dateLabel(row.created_at)));
      tr.appendChild(el("td", rupiahText(row.amount)));
      tr.appendChild(el("td", PAYMENT_STATUS[row.status] || row.status));
      var action = document.createElement("td");
      if (row.status === "pending" && row.redirect_url) {
        var link = el("a", "Lanjutkan bayar");
        link.href = row.redirect_url;
        link.rel = "noopener";
        action.appendChild(link);
      }
      tr.appendChild(action);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    box.appendChild(table);
  }

  // Tanda paket aktif di body. CSS memakai ini untuk menyembunyikan iklan.
  function markPremium(user) {
    if (!user) { document.body.classList.remove("premium-active"); return; }
    sb.from("subscriptions").select("plan_id").eq("status", "active").gt("ends_at", new Date().toISOString()).limit(1)
      .then(function (result) {
        document.body.classList.toggle("premium-active", !!(result.data && result.data.length));
      }).catch(function () {});
  }

  document.addEventListener("DOMContentLoaded", function () {
    initForms();
    initAccountMenu();
    sb.auth.getSession().then(function (result) {
      var user = result.data.session ? result.data.session.user : null;
      refreshNav(user);
      initAccountPage(user);
      initHistory(user);
      initProfilePage(user);
      initBilling(user);
      markPremium(user);
    });
    sb.auth.onAuthStateChange(function (event, session) {
      var user = session ? session.user : null;
      refreshNav(user);
      initAccountPage(user);
      markPremium(user);
    });
  });
})();
