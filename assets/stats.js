/* 點閱次數
   1. 記錄：content.js 的 analytics.ga4 填了 Google Analytics 評估 ID（G-…）才會啟用。
      - 每換一頁記一次瀏覽（網址記成 /physics/courses/I/05 這種樣子，方便統計）。
      - 每點開一份 PDF 記一次（網址記成 /physics/files/…pdf）。
   2. 顯示：讀 data/views.json（GitHub 排程每 6 小時從 Google Analytics 抓一次），
      在每份資料旁顯示「點閱 N 次」，頁尾顯示網站點閱次數。沒有這個檔就什麼都不顯示。 */
(function () {
  "use strict";
  var S = window.SITE || {};
  var GA = (S.analytics && S.analytics.ga4) || "";
  var BASE = location.pathname.replace(/[^/]*$/, "");      // 例如 /physics/
  var views = null;

  /* ---------- 記錄（Google Analytics） ---------- */
  function hashPath() {
    var h = location.hash.replace(/^#\/?/, "").split("?")[0];
    return BASE + h;
  }
  if (/^G-[A-Z0-9]+$/.test(GA)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA, { send_page_view: false });
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA);
    document.head.appendChild(s);
    var last = "";
    var pageView = function () {
      var p = hashPath();
      if (p === last) return;
      last = p;
      // 等畫面換完，標題才是新的那一頁
      setTimeout(function () {
        window.gtag("event", "page_view", { page_location: location.origin + p, page_title: document.title });
      }, 0);
    };
    window.addEventListener("hashchange", pageView);
    pageView();
    // 點開 PDF：記成一次瀏覽 /physics/files/…pdf
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var href = a.getAttribute("href");
      if (!/\.pdf(\?|$)/i.test(href) || /^https?:/i.test(href)) return;
      var title = (a.closest(".item") && a.closest(".item").querySelector("strong") || {}).textContent || "";
      window.gtag("event", "page_view", {
        page_location: location.origin + BASE + href.replace(/^\.?\//, ""),
        page_title: (title ? title + "（" + a.textContent + "）" : href),
        transport_type: "beacon"
      });
    }, true);
  }

  /* ---------- 顯示 ---------- */
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function fill(root) {
    if (!views) return;
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-views]"), function (el) {
      var n = (views.items || {})[el.getAttribute("data-views")] || 0;
      el.textContent = "・點閱 " + fmt(n) + " 次";
    });
    var f = document.getElementById("footer-views");
    if (f && typeof views.site === "number") { f.textContent = "網站點閱次數：" + fmt(views.site); f.hidden = false; }
  }
  window.SiteViews = { fill: fill };
  fetch("data/views.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.updated) { views = d; fill(); } })
    .catch(function () { /* 還沒有點閱資料：不顯示 */ });
})();
