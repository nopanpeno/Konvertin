// Hamburger di header (layar kecil): tutup saat klik di luar, pilih link, atau tekan Escape.
(function () {
  "use strict";
  var menus = Array.prototype.slice.call(document.querySelectorAll("details.nav-burger"));
  if (!menus.length) return;
  document.addEventListener("click", function (e) {
    menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
  });
  menus.forEach(function (m) {
    m.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".nav-burger-panel a")) m.open = false;
    });
    m.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !m.open) return;
      m.open = false;
      var summary = m.querySelector("summary");
      if (summary) summary.focus();
    });
    m.addEventListener("focusout", function (e) {
      if (m.open && !m.contains(e.relatedTarget)) m.open = false;
    });
  });
})();
