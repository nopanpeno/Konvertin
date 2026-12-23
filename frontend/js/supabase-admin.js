// Pusat admin baca-saja lewat Supabase. Hanya memakai publishable/anon key.
// Yang boleh dibaca dibatasi RLS di Supabase (fungsi is_admin dan tabel admins, lihat supabase/admin.sql).
// Pemeriksaan di halaman hanya untuk tampilan; keamanan tetap ada di database.
(function () {
  "use strict";
  var cfg = window.KONVERTIN || {};
  if (!cfg.supabaseUrl || !cfg.supabaseKey || !window.supabase) return;
  if (!document.getElementById("admin-login")) return;

  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "konvertin-admin-auth" },
  });
  var searchTimer = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, text, className) {
    var node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function dateLabel(iso) {
    return iso ? new Date(iso).toLocaleString("id-ID") : "—";
  }
  function message(text, bad) {
    var node = $("admin-message");
    node.hidden = !text;
    node.textContent = text || "";
    node.classList.toggle("err", !!bad);
  }
  function errorText(error) {
    var m = (error && error.message) || "";
    if (/invalid login credentials/i.test(m)) return "Email atau password salah.";
    if (/email not confirmed/i.test(m)) return "Email belum dikonfirmasi.";
    if (/rate limit/i.test(m)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    return "Permintaan gagal. Coba lagi.";
  }
  function showLogin() {
    $("admin-login").hidden = false;
    $("admin-users").hidden = true;
    $("user-detail").hidden = true;
    $("admin-logout").hidden = true;
    $("admin-who").textContent = "";
  }
  function showPanel(email) {
    $("admin-login").hidden = true;
    $("admin-users").hidden = false;
    $("admin-logout").hidden = false;
    $("admin-who").textContent = email;
    loadUsers("");
  }
  function checkAdmin(user) {
    return sb.rpc("is_admin").then(function (result) {
      if (result.error) throw result.error;
      if (result.data === true) {
        message("", false);
        showPanel(user.email || "");
        return;
      }
      $("admin-login").hidden = true;
      $("admin-users").hidden = true;
      $("admin-logout").hidden = false;
      $("admin-who").textContent = user.email || "";
      message("Akun ini tidak punya akses admin.", true);
    });
  }

  function userCard(user) {
    var card = el("article", null, "account-card");
    card.appendChild(el("h3", user.display_name || "(tanpa nama)"));
    card.appendChild(el("p", user.email, "muted"));
    card.appendChild(el("p", "Telepon/WhatsApp: " + (user.phone || "Belum ditambahkan")));
    card.appendChild(el("p", (user.email_verified ? "Email terverifikasi" : "Email belum terverifikasi") +
      " · Terakhir masuk: " + dateLabel(user.last_sign_in_at)));
    var button = el("button", "Lihat detail", "btn ghost");
    button.type = "button";
    button.addEventListener("click", function () { loadDetail(user); });
    card.appendChild(button);
    return card;
  }

  function loadUsers(search) {
    var list = $("user-list");
    var query = sb.from("profiles")
      .select("user_id,email,display_name,phone,email_verified,last_sign_in_at,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    var q = search.replace(/[,()*%]/g, "").slice(0, 120);
    if (q) query = query.or("email.ilike.*" + q + "*,display_name.ilike.*" + q + "*");
    query.then(function (result) {
      if (result.error) throw result.error;
      list.textContent = "";
      if (!result.data.length) {
        list.appendChild(el("p", "Tidak ada user yang cocok.", "muted"));
        return;
      }
      result.data.forEach(function (user) { list.appendChild(userCard(user)); });
    }).catch(function (error) {
      list.textContent = "";
      list.appendChild(el("p", errorText(error), "muted"));
    });
  }

  function loadDetail(user) {
    var box = $("detail-content");
    $("detail-title").textContent = user.display_name || user.email || "Detail user";
    box.textContent = "";
    box.appendChild(el("p", "Memuat detail...", "muted"));
    $("user-detail").hidden = false;
    Promise.all([
      sb.from("riwayat").select("tool,created_at", { count: "exact" })
        .eq("user_id", user.user_id).order("created_at", { ascending: false }).limit(100),
      sb.from("subscriptions").select("status,ends_at")
        .eq("user_id", user.user_id).order("created_at", { ascending: false }).limit(1),
    ]).then(function (results) {
      var history = results[0];
      var subs = results[1];
      if (history.error) throw history.error;
      if (subs.error) throw subs.error;
      var sub = subs.data && subs.data[0];
      var subLabel = sub ? (sub.status === "active" ? "Aktif" : sub.status) : "Free";

      box.textContent = "";
      var metrics = el("div", null, "system-metrics");
      [
        ["Email", user.email],
        ["Telepon/WhatsApp", user.phone || "Belum ditambahkan"],
        ["Email terverifikasi", user.email_verified ? "Ya" : "Belum"],
        ["Terakhir masuk", dateLabel(user.last_sign_in_at)],
        ["Tanggal daftar", dateLabel(user.created_at)],
        ["Langganan", subLabel],
        ["Jumlah konversi", String(history.count || 0)],
      ].forEach(function (item) {
        var cell = el("div");
        cell.appendChild(el("span", item[0]));
        cell.appendChild(el("strong", item[1]));
        metrics.appendChild(cell);
      });
      box.appendChild(metrics);

      box.appendChild(el("h3", "Riwayat konversi"));
      if (!history.data.length) {
        box.appendChild(el("p", "Belum ada riwayat konversi.", "muted"));
        return;
      }
      var items = el("ul");
      history.data.forEach(function (row) {
        items.appendChild(el("li", String(row.tool || "").replace(/-/g, " ") + " · " + dateLabel(row.created_at)));
      });
      box.appendChild(items);
    }).catch(function (error) {
      box.textContent = "";
      box.appendChild(el("p", errorText(error), "muted"));
    });
  }

  $("admin-login").addEventListener("submit", function (event) {
    event.preventDefault();
    var form = event.currentTarget;
    message("", false);
    sb.auth.signInWithPassword({
      email: form.elements.email.value.trim(),
      password: form.elements.password.value,
    }).then(function (result) {
      if (result.error) throw result.error;
      form.reset();
      return checkAdmin(result.data.user);
    }).catch(function (error) {
      message(errorText(error), true);
    });
  });

  $("admin-logout").addEventListener("click", function () {
    sb.auth.signOut().then(function () {
      message("", false);
      showLogin();
    });
  });

  $("user-search").addEventListener("input", function (event) {
    var value = event.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { loadUsers(value); }, 300);
  });

  $("detail-close").addEventListener("click", function () {
    $("user-detail").hidden = true;
  });

  sb.auth.getSession().then(function (result) {
    var session = result.data && result.data.session;
    if (!session) {
      showLogin();
      return;
    }
    return checkAdmin(session.user);
  }).catch(function (error) {
    message(errorText(error), true);
    showLogin();
  });
})();
