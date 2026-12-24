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
  var PAGE_SIZE = 50;
  var state = { filter: "all", search: "", offset: 0, loaded: 0, requestId: 0 };
  var premiumSet = {};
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
  function nowIso() {
    return new Date().toISOString();
  }
  // Mencegah karakter yang punya arti khusus di filter PostgREST ikut masuk ke pencarian.
  function cleanSearch(value) {
    return String(value || "").replace(/[,()*%]/g, "").trim().slice(0, 120);
  }
  function showLogin() {
    $("admin-login").hidden = false;
    $("admin-users").hidden = true;
    $("user-detail").hidden = true;
    $("admin-logout").hidden = true;
    $("admin-who").textContent = "";
    $("user-list").textContent = "";
    state.loaded = 0;
  }
  function showPanel(email) {
    $("admin-login").hidden = true;
    $("admin-users").hidden = false;
    $("admin-logout").hidden = false;
    $("admin-who").textContent = email;
    loadStats();
    loadUsers(false);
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

  // Ringkasan di atas daftar. Setiap angka dihitung di database, jadi tidak tergantung jumlah baris yang tampil.
  function loadStats() {
    var nowValue = nowIso();
    Promise.all([
      sb.from("profiles").select("user_id", { count: "exact", head: true }),
      sb.from("profiles").select("user_id", { count: "exact", head: true }).eq("email_verified", true),
      sb.from("subscriptions").select("user_id", { count: "exact", head: true })
        .eq("status", "active").or("ends_at.is.null,ends_at.gt." + nowValue),
    ]).then(function (results) {
      results.forEach(function (result) { if (result.error) throw result.error; });
      $("stat-total").textContent = String(results[0].count || 0);
      $("stat-verified").textContent = String(results[1].count || 0);
      $("stat-premium").textContent = String(results[2].count || 0);
    }).catch(function () {
      ["stat-total", "stat-verified", "stat-premium"].forEach(function (id) { $(id).textContent = "—"; });
    });
  }

  function activePremiumIds() {
    return sb.from("subscriptions").select("user_id")
      .eq("status", "active").or("ends_at.is.null,ends_at.gt." + nowIso())
      .then(function (result) {
        if (result.error) throw result.error;
        return result.data.map(function (row) { return row.user_id; });
      });
  }

  function buildQuery(premiumIds) {
    var query = sb.from("profiles")
      .select("user_id,email,display_name,phone,email_verified,last_sign_in_at,created_at")
      .order("created_at", { ascending: false })
      .range(state.offset, state.offset + PAGE_SIZE - 1);
    if (state.filter === "unverified") query = query.eq("email_verified", false);
    if (state.filter === "premium") query = query.in("user_id", premiumIds);
    if (state.search) query = query.or("email.ilike.*" + state.search + "*,display_name.ilike.*" + state.search + "*");
    return query;
  }

  function userCard(user) {
    var card = el("article", null, "account-card admin-user-card");
    var head = el("div", null, "admin-user-head");
    head.appendChild(el("h3", user.display_name || "(tanpa nama)"));
    var badges = el("div", null, "admin-badges");
    badges.appendChild(el("span", user.email_verified ? "Terverifikasi" : "Belum verifikasi",
      "status-pill " + (user.email_verified ? "good" : "pending")));
    if (premiumSet[user.user_id]) badges.appendChild(el("span", "Langganan aktif", "status-pill"));
    head.appendChild(badges);
    card.appendChild(head);
    card.appendChild(el("p", user.email, "muted"));
    card.appendChild(el("p", "Telepon/WhatsApp: " + (user.phone || "Belum ditambahkan")));
    card.appendChild(el("p", "Terakhir masuk: " + dateLabel(user.last_sign_in_at) +
      " · Gabung: " + dateLabel(user.created_at), "muted"));
    var button = el("button", "Lihat detail", "btn ghost");
    button.type = "button";
    button.addEventListener("click", function () { loadDetail(user); });
    card.appendChild(button);
    return card;
  }

  function renderUsers(rows, append) {
    var list = $("user-list");
    if (!append) {
      list.textContent = "";
      state.loaded = 0;
    }
    if (!append && !rows.length) list.appendChild(el("p", "Tidak ada user yang cocok.", "muted"));
    rows.forEach(function (user) { list.appendChild(userCard(user)); });
    state.offset += rows.length;
    state.loaded += rows.length;
    $("user-count").textContent = state.loaded ? "Menampilkan " + state.loaded + " user" : "";
    $("user-more").hidden = rows.length < PAGE_SIZE;
  }

  // append = false: mulai dari awal (filter atau pencarian berubah). append = true: tambah halaman berikutnya.
  function loadUsers(append) {
    var list = $("user-list");
    var requestId = ++state.requestId;
    if (!append) {
      state.offset = 0;
      list.textContent = "";
      list.appendChild(el("p", "Memuat user...", "muted"));
    }
    $("user-more").hidden = true;
    activePremiumIds().then(function (premiumIds) {
      if (state.filter === "premium" && !premiumIds.length) return { premiumIds: premiumIds, data: [] };
      return buildQuery(premiumIds).then(function (result) {
        if (result.error) throw result.error;
        return { premiumIds: premiumIds, data: result.data };
      });
    }).then(function (payload) {
      if (requestId !== state.requestId) return;
      premiumSet = {};
      payload.premiumIds.forEach(function (id) { premiumSet[id] = true; });
      renderUsers(payload.data, append);
    }).catch(function (error) {
      if (requestId !== state.requestId) return;
      if (!append) list.textContent = "";
      list.appendChild(el("p", errorText(error), "muted"));
    });
  }

  function loadDetail(user) {
    var box = $("detail-content");
    $("detail-title").textContent = user.display_name || user.email || "Detail user";
    box.textContent = "";
    box.appendChild(el("p", "Memuat detail...", "muted"));
    $("user-detail").hidden = false;
    $("user-detail").scrollIntoView({ block: "start" });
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

  $("user-filters").addEventListener("click", function (event) {
    var button = event.target.closest("[data-filter]");
    if (!button || button.dataset.filter === state.filter) return;
    state.filter = button.dataset.filter;
    Array.prototype.forEach.call(event.currentTarget.querySelectorAll("[data-filter]"), function (chip) {
      chip.setAttribute("aria-pressed", String(chip === button));
    });
    loadUsers(false);
  });

  $("user-search").addEventListener("input", function (event) {
    var value = cleanSearch(event.target.value);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (value === state.search) return;
      state.search = value;
      loadUsers(false);
    }, 300);
  });

  $("user-more").addEventListener("click", function () {
    loadUsers(true);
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
