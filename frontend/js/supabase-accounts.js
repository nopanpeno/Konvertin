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
    if (/invalid login credentials/i.test(m)) return "Email atau password salah.";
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
    if ($("account-menu-name") && user) $("account-menu-name").textContent = displayName(user);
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

  // Dipanggil app.js setelah konversi browser selesai. Gagal catat tidak boleh mengganggu hasil.
  window.konvertinCheckUsage = function () { return Promise.resolve(); };
  window.konvertinRecordHistory = function (toolType) {
    return sb.auth.getSession().then(function (result) {
      if (!result.data.session) return null;
      return sb.from("riwayat").insert({ tool: String(toolType).slice(0, 80) });
    }).then(function () { return null; }, function () { return null; });
  };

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
    var google = $("google-login");
    if (google) google.addEventListener("click", function () {
      sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL("./akun.html", location.href).href },
      }).then(function (result) { if (result.error) message(errorText(result.error), true); });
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

  function initProfile(user) {
    var form = $("profile-form");
    if (!form) return;
    if (!user) { location.href = "./akun.html"; return; }
    setText("profile-email", user.email || "—");
    setText("profile-created", dateLabel(user.created_at));
    $("profile-name").value = displayName(user);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var button = form.querySelector("button[type=submit]");
      var name = String($("profile-name").value || "").trim().slice(0, 80);
      if (!name) { message("Nama tidak boleh kosong.", true); return; }
      button.disabled = true;
      sb.auth.updateUser({ data: { display_name: name } }).then(function (result) {
        if (result.error) throw result.error;
        refreshNav(result.data.user);
        message("Nama tersimpan.", false);
      }).catch(function (error) {
        message(errorText(error), true);
      }).then(function () { button.disabled = false; });
    });

    var passwordForm = $("password-form");
    if (passwordForm) passwordForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var password = passwordForm.elements.password.value;
      var confirm = passwordForm.elements.confirm.value;
      if (password !== confirm) { message("Kata sandi baru tidak sama.", true); return; }
      var button = passwordForm.querySelector("button[type=submit]");
      button.disabled = true;
      sb.auth.updateUser({ password: password }).then(function (result) {
        if (result.error) throw result.error;
        passwordForm.reset();
        message("Kata sandi sudah diganti.", false);
      }).catch(function (error) {
        message(errorText(error), true);
      }).then(function () { button.disabled = false; });
    });
  }

  function setText(id, text) {
    var node = $(id);
    if (node) node.textContent = text;
  }

  function initHistory(user) {
    var list = $("history-list");
    if (!list) return;
    if (!user) { location.href = "./akun.html"; return; }
    function render() {
      sb.from("riwayat").select("id, tool, created_at").order("created_at", { ascending: false }).limit(200)
        .then(function (result) {
          if (result.error) throw result.error;
          var rows = result.data;
          var weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          var counts = {};
          rows.forEach(function (row) { counts[row.tool] = (counts[row.tool] || 0) + 1; });
          var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
          setStat("stat-total", rows.length >= 200 ? "200+" : String(rows.length));
          setStat("stat-week", String(rows.filter(function (row) {
            return new Date(row.created_at).getTime() >= weekAgo;
          }).length));
          setStat("stat-top", top ? String(top).replace(/-/g, " ") : "—");
          list.textContent = "";
          if (!rows.length) {
            list.appendChild(el("p", "Belum ada riwayat. Setelah konversi, aktivitas akan muncul di sini."));
            return;
          }
          var wrap = el("div", null, "table-scroll");
          var table = el("table");
          var head = el("tr");
          ["Tool", "Waktu"].forEach(function (name) { head.appendChild(el("th", name)); });
          table.appendChild(el("thead")).appendChild(head);
          var body = el("tbody");
          result.data.forEach(function (row) {
            var tr = el("tr");
            tr.appendChild(el("td", String(row.tool).replace(/-/g, " ")));
            tr.appendChild(el("td", dateLabel(row.created_at)));
            body.appendChild(tr);
          });
          table.appendChild(body);
          wrap.appendChild(table);
          list.appendChild(wrap);
        }).catch(function () {
          list.textContent = "Riwayat belum bisa dimuat. Coba muat ulang halaman.";
        });
    }
    var clear = $("clear-history");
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

  document.addEventListener("DOMContentLoaded", function () {
    initForms();
    sb.auth.getSession().then(function (result) {
      var user = result.data.session ? result.data.session.user : null;
      refreshNav(user);
      initAccountPage(user);
      initHistory(user);
      initProfile(user);
    });
    sb.auth.onAuthStateChange(function (event, session) {
      var user = session ? session.user : null;
      refreshNav(user);
      initAccountPage(user);
    });
  });
})();
