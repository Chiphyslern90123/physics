/* Howard物理學習平台：管理後台（admin.html）
   用 GitHub 存取權杖，直接把 PDF 和 content.js 寫進倉庫；GitHub Pages 約 1 分鐘後更新。
   權杖只存在這台電腦的瀏覽器（localStorage），不會寫進網站或倉庫。 */
(function (root) {
  "use strict";

  /* =====================================================================
     content.js 產生器（後台和 node 都用這一份）
     ===================================================================== */
  var ITEM_ORDER = ["id", "type", "title", "date", "file", "answer", "youtube", "chapters", "scope",
    "exam", "mock", "draft", "ext", "inquiry", "hidden"];
  var EXAM_ORDER = ["kind", "year", "term", "school", "grade", "no", "name"];

  function key(k) { return /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k); }
  function ordered(o, order) {
    var ks = Object.keys(o);
    var first = (order || []).filter(function (k) { return ks.indexOf(k) >= 0; });
    return first.concat(ks.filter(function (k) { return first.indexOf(k) < 0; }));
  }
  function js(v, order) {
    if (v === null || v === undefined) return "null";
    if (Array.isArray(v)) return "[" + v.map(function (x) { return js(x); }).join(", ") + "]";
    if (typeof v === "object") {
      var ks = ordered(v, order).filter(function (k) { return v[k] !== undefined; });
      if (!ks.length) return "{}";
      return "{ " + ks.map(function (k) { return key(k) + ": " + js(v[k], k === "exam" || k === "mock" ? EXAM_ORDER : null); }).join(", ") + " }";
    }
    return JSON.stringify(v);
  }
  function block(arr, ind, fmt) {
    if (!arr || !arr.length) return "[\n" + ind + "]";
    return "[\n" + arr.map(function (x) { return ind + "  " + (fmt ? fmt(x) : js(x)); }).join(",\n") + "\n" + ind + "]";
  }
  function objLines(o, ind, fmt) {
    var ks = Object.keys(o || {});
    if (!ks.length) return "{\n" + ind + "}";
    return "{\n" + ks.map(function (k) { return ind + "  " + key(k) + ": " + (fmt ? fmt(o[k]) : js(o[k])); }).join(",\n") + "\n" + ind + "}";
  }

  var KNOWN = ["name", "intro", "features", "analytics", "repo", "basicChapters", "chapters", "electives", "keyPoints", "announcements",
    "featuredVideos", "items", "books", "teachers", "contact", "questionsFile"];

  function renderContent(S) {
    var out = [];
    out.push("/* =====================================================================");
    out.push("   " + (S.name || "Howard物理學習平台") + "：網站內容清單");
    out.push("   ---------------------------------------------------------------------");
    out.push("   網站上的所有文字、分類和資料都在這一個檔案裡。");
    out.push("   可以用管理後台（admin.html）改，也可以用「右鍵 → 開啟檔案 → 記事本」改。");
    out.push("   後台存檔時會重新產生整個檔案：說明文字會保留，但你自己加的註解會不見。");
    out.push("   引號、逗號、大括號不要刪到；改完畫面空白，多半是少了逗號或引號。");
    out.push("   ===================================================================== */");
    out.push("");
    out.push("window.SITE = {");
    out.push("  name: " + js(S.name) + ",");
    out.push("  intro: " + js(S.intro) + ",");
    if (S.features) {
      out.push("  // 功能開關：quiz（臨時出題）true＝上架、false＝下架");
      out.push("  features: " + js(S.features) + ",");
    }
    out.push("");
    out.push("  // 點閱次數：Google Analytics 評估 ID（G-…）；空字串＝不記錄。數字由 GitHub 排程每 6 小時更新到 data/views.json");
    out.push("  analytics: " + js(S.analytics || { ga4: "" }) + ",");
    out.push("");
    out.push("  // GitHub 倉庫（回報按鈕會開到這裡的回報表單；後台也寫到這裡）");
    out.push("  repo: " + js(S.repo) + ",");
    out.push("");
    out.push("  /* ---------- 章節名稱 ----------");
    out.push("     基礎物理（高一）6 章：學測複習課程也用這 6 章。");
    out.push("     選修 00~20 章：分科複習課程用；冊次對應見下面 electives。 */");
    out.push("  basicChapters: " + objLines(S.basicChapters, "  ") + ",");
    out.push("  chapters: " + objLines(S.chapters, "  ") + ",");
    out.push("  // 選修物理 I~V（名稱依大考中心；06、07 刻意對調，I＝00~06，II＝07~11）");
    out.push("  electives: " + block(S.electives, "  ") + ",");
    out.push("");
    out.push("  /* ---------- 各章「本章重點」 ----------");
    out.push("     key 用章節代號（b1~b6 或 \"00\"~\"20\"），內容是一行一點。 */");
    out.push("  keyPoints: " + objLines(S.keyPoints, "  ") + ",");
    out.push("");
    out.push("  /* ---------- 首頁 ---------- */");
    out.push("  announcements: " + block(S.announcements, "  ") + ",");
    out.push("  // 精選影片：填 YouTube 影片代碼（網址 v= 後面那串）和標題");
    out.push("  featuredVideos: " + block(S.featuredVideos, "  ") + ",");
    out.push("");
    out.push("  /* ---------- 資料清單 ----------");
    out.push("     每份資料一行，欄位：");
    out.push("       id        不重複的代號（英數字）");
    out.push("       type      handout 講義｜video 影片｜practice 練習題｜test 章末測驗｜exam 考卷｜mock 模考");
    out.push("       title     標題");
    out.push("       date      上架日期 \"YYYY-MM-DD\"");
    out.push("       file      PDF 路徑（題目或講義）");
    out.push("       answer    詳解 PDF 路徑（沒有就省略）");
    out.push("       youtube   YouTube 影片代碼（影片才需要）");
    out.push("       chapters  對應章節，例如 [\"b3\"] 或 [\"07\",\"08\"]，可以同時寫多章");
    out.push("       scope     \"progress\" 只出現在進度課程｜\"review\" 只出現在複習課程｜省略則兩邊都放");
    out.push("       exam      考卷資訊：{ kind: \"段考\"|\"學測\"|\"分科\", year: 112, grade: \"高一\", term: \"上\", school: \"彰化高中\", no: 1 }");
    out.push("       mock      模考資訊：{ kind: \"學測\"|\"分科\", year: 116, name: \"第一次模擬考\" }");
    out.push("       draft     true 表示試排版");
    out.push("       ext       選修延伸：寫對應的選修章節，例如 \"選修IV 17 基本電路\"");
    out.push("       inquiry   true 表示探究與實作");
    out.push("       hidden    true 表示先不上架（網站上看不到，資料和檔案都保留）");
    out.push("  */");
    out.push("  items: " + block(S.items, "  ", function (it) { return js(it, ITEM_ORDER); }) + ",");
    out.push("");
    out.push("  /* ---------- 升學用書 ---------- */");
    out.push("  books: " + block(S.books, "  ") + ",");
    out.push("");
    out.push("  /* ---------- 師資介紹 ---------- */");
    out.push("  teachers: " + block(S.teachers, "  ") + ",");
    out.push("");
    out.push("  /* ---------- 聯絡我們 ----------");
    out.push("     沒有的欄位留空字串就不會顯示。 */");
    out.push("  contact: " + objLines(S.contact, "  ") + ",");
    out.push("");
    Object.keys(S).forEach(function (k) {
      if (KNOWN.indexOf(k) < 0) out.push("  " + key(k) + ": " + js(S[k]) + ",");
    });
    out.push("  // 臨時出題的題目檔（由每日上架排程從題庫匯出）");
    out.push("  questionsFile: " + js(S.questionsFile || "data/questions.json"));
    out.push("};");
    return out.join("\n") + "\n";
  }

  function parseContent(code) {
    var w = {};
    /* content.js 是自己倉庫裡的檔案，在隔離的函式裡執行，只取出 window.SITE */
    new Function("window", code)(w);
    if (!w.SITE) throw new Error("content.js 裡找不到 window.SITE");
    return w.SITE;
  }

  /* 和 tools/check.js 同一套規則（不含檔案存在與否，那部分由上傳流程保證） */
  function validate(S) {
    var errors = [];
    var validCh = Object.keys(S.basicChapters || {}).concat(Object.keys(S.chapters || {}));
    var types = ["handout", "video", "practice", "test", "exam", "mock"];
    var seen = {};
    (S.items || []).forEach(function (it, i) {
      var where = "第 " + (i + 1) + " 筆「" + (it.title || "（沒有標題）") + "」";
      if (!it.id) errors.push(where + "：缺少 id");
      else if (seen[it.id]) errors.push(where + "：id \"" + it.id + "\" 重複");
      else seen[it.id] = 1;
      if (types.indexOf(it.type) < 0) errors.push(where + "：類型不對");
      if (!it.title) errors.push(where + "：缺少標題");
      if (it.date && !/^\d{4}-\d{2}-\d{2}$/.test(it.date)) errors.push(where + "：日期要寫成 YYYY-MM-DD");
      (it.chapters || []).forEach(function (c) { if (validCh.indexOf(c) < 0) errors.push(where + "：章節 \"" + c + "\" 不存在"); });
      if (it.type !== "video" && !it.file) errors.push(where + "：缺少 PDF");
      if (it.type === "video" && !it.youtube) errors.push(where + "：影片缺少 YouTube 代碼");
      if (it.type === "exam" && !(it.exam && ["段考", "學測", "分科"].indexOf(it.exam.kind) >= 0)) errors.push(where + "：考卷要選段考、學測或分科");
      if (it.type === "mock" && !(it.mock && ["學測", "分科"].indexOf(it.mock.kind) >= 0)) errors.push(where + "：模考要選學測或分科");
    });
    return errors;
  }

  root.ContentTools = { renderContent: renderContent, parseContent: parseContent, validate: validate };
  if (typeof module !== "undefined") module.exports = root.ContentTools;
  if (typeof document === "undefined") return;

  /* =====================================================================
     後台畫面
     ===================================================================== */
  var API = root.ADMIN_API || "https://api.github.com";
  var BRANCH = "main";
  var TOKEN_KEY = "physics-admin-token";
  var REPO = "";          // 由 content.js 的 repo 決定
  var S = null;           // 目前編輯中的 SITE
  var baseSha = null;     // 載入時 main 的 commit，用來偵測別人同時改過
  var pending = {};       // 待上傳的檔案：路徑 → base64
  var app = document.getElementById("admin");

  var TYPES = [["handout", "講義"], ["practice", "練習題"], ["test", "章末測驗"], ["exam", "考卷"], ["mock", "模考"], ["video", "影片"]];
  var TYPE_NAME = {}; TYPES.forEach(function (t) { TYPE_NAME[t[0]] = t[1]; });

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return app.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(app.querySelectorAll(sel)); }
  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* 無痕模式等：只在這次有效 */ } }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var token = load(TOKEN_KEY);

  function b64ToText(b64) {
    var bin = atob(b64.replace(/\n/g, "")); var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }
  function textToB64(t) {
    var bytes = new TextEncoder().encode(t), bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fileToB64(file) {
    return new Promise(function (ok, bad) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(",")[1]); };
      r.onerror = function () { bad(new Error("讀不到檔案 " + file.name)); };
      r.readAsDataURL(file);
    });
  }
  function checkPdf(file) {
    return file.arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf);
      var head = String.fromCharCode.apply(null, b.subarray(0, 5));
      var tail = new TextDecoder("latin1").decode(b.subarray(Math.max(0, b.length - 2048)));
      if (b.length < 1000 || head !== "%PDF-") throw new Error(file.name + " 不是 PDF 檔");
      if (tail.indexOf("%%EOF") < 0) throw new Error(file.name + " 看起來不完整（檔尾缺少 %%EOF），請重新匯出");
      if (b.length > 95 * 1024 * 1024) throw new Error(file.name + " 超過 95 MB，GitHub 收不下，請先壓縮");
    });
  }

  function gh(method, path, body) {
    return fetch(API + path, {
      method: method,
      headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var d = t ? JSON.parse(t) : {};
        if (!r.ok) {
          var msg = d.message || ("HTTP " + r.status);
          if (r.status === 401) msg = "權杖無效或已過期，請重新輸入";
          else if (r.status === 403 || r.status === 404) msg = "權杖沒有這個倉庫的寫入權限（" + msg + "）";
          var e = new Error(msg); e.status = r.status; throw e;
        }
        return d;
      });
    });
  }

  function flash(msg, kind) {
    var el = document.getElementById("flash");
    el.className = "flash " + (kind || "ok");
    el.innerHTML = msg;
    el.hidden = false;
    window.scrollTo(0, 0);
  }

  /* ---------- 登入 ---------- */
  function pageLogin(errMsg) {
    app.innerHTML =
      '<div class="card narrow"><h2>管理後台</h2>' +
      (errMsg ? '<p class="err">' + esc(errMsg) + "</p>" : "") +
      "<p>請貼上 GitHub 存取權杖（只要第一次，這台電腦的瀏覽器會記住）。</p>" +
      '<form id="login"><input id="tok" type="password" autocomplete="off" placeholder="github_pat_…" required>' +
      '<button class="btn primary">登入</button></form>' +
      '<details><summary>怎麼建立權杖？</summary><ol>' +
      "<li>打開 GitHub → 右上角頭像 → Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token。</li>" +
      "<li>Repository access 選 <b>Only select repositories</b>，只勾 <b>physics</b>。</li>" +
      "<li>Permissions → Repository permissions → <b>Contents</b> 選 <b>Read and write</b>，其他都不用開。</li>" +
      "<li>按 Generate token，把產生的那串貼到上面。</li></ol></details></div>";
    $("#login").addEventListener("submit", function (e) {
      e.preventDefault();
      token = $("#tok").value.trim();
      store(TOKEN_KEY, token);
      start();
    });
  }

  /* ---------- 讀取 ---------- */
  function start() {
    if (!token) return pageLogin();
    app.innerHTML = '<p class="muted">讀取中…</p>';
    // 倉庫名稱：先用網站目前的 content.js（同一個網站一定有），再到 GitHub 讀最新版
    REPO = (root.SITE && root.SITE.repo) || "";
    if (!REPO) return pageLogin("找不到倉庫名稱（content.js 的 repo）");
    gh("GET", "/repos/" + REPO + "/git/ref/heads/" + BRANCH)
      .then(function (ref) {
        baseSha = ref.object.sha;
        return gh("GET", "/repos/" + REPO + "/contents/content.js?ref=" + baseSha);
      })
      .then(function (f) {
        S = parseContent(b64ToText(f.content));
        S.items = S.items || [];
        pending = {};
        route();
      })
      .catch(function (e) {
        if (e.status === 401 || e.status === 403 || e.status === 404) { store(TOKEN_KEY, null); token = null; return pageLogin(e.message); }
        app.innerHTML = '<p class="err">讀取失敗：' + esc(e.message) + '</p><button class="btn" onclick="location.reload()">重新整理</button>';
      });
  }

  /* ---------- 共用 ---------- */
  function chName(k) {
    if ((S.basicChapters || {})[k]) return "基礎 " + k.slice(1) + " " + S.basicChapters[k];
    if ((S.chapters || {})[k]) return "Ch" + k + " " + S.chapters[k];
    return k;
  }
  function itemLabel(it) {
    var b = TYPE_NAME[it.type] || it.type;
    if (it.exam) b += "・" + it.exam.kind;
    if (it.mock) b += "・" + it.mock.kind;
    return b;
  }
  function tabs(active) {
    var t = [["list", "資料"], ["home", "首頁公告與影片"], ["points", "本章重點"], ["contact", "聯絡資訊"]];
    return '<nav class="atabs">' + t.map(function (x) {
      return '<a href="#' + x[0] + '"' + (x[0] === active ? ' class="on"' : "") + ">" + x[1] + "</a>";
    }).join("") + "</nav>";
  }

  /* ---------- 資料列表 ---------- */
  function pageList() {
    var q = (load("physics-admin-q") || "");
    var rows = S.items.map(function (it, i) { return { it: it, i: i }; })
      .sort(function (a, b) { return String(b.it.date || "").localeCompare(String(a.it.date || "")); });
    app.innerHTML = tabs("list") +
      '<div class="bar"><button class="btn primary" id="add">＋ 新增資料</button>' +
      '<input id="q" type="search" placeholder="搜尋標題" value="' + esc(q) + '"></div>' +
      '<table class="list"><thead><tr><th>標題</th><th>類型</th><th>章節</th><th>日期</th><th>狀態</th><th></th></tr></thead><tbody>' +
      rows.map(function (r) {
        var it = r.it;
        var st = it.hidden ? '<span class="tag off">隱藏中</span>' : '<span class="tag on">上架中</span>';
        if (it.draft) st += ' <span class="tag warn">試排版</span>';
        return '<tr data-i="' + r.i + '" data-t="' + esc(it.title) + '"' + (it.hidden ? ' class="dim"' : "") + ">" +
          "<td>" + esc(it.title) + "</td><td>" + esc(itemLabel(it)) + "</td>" +
          "<td>" + esc((it.chapters || []).join("、")) + "</td><td>" + esc(it.date || "") + "</td><td>" + st + "</td>" +
          '<td class="acts"><button class="btn sm" data-edit="' + r.i + '">編輯</button>' +
          '<button class="btn sm" data-hide="' + r.i + '">' + (it.hidden ? "恢復上架" : "隱藏") + "</button></td></tr>";
      }).join("") + "</tbody></table>";
    function filter() {
      var v = $("#q").value.trim(); store("physics-admin-q", v);
      $$("tbody tr").forEach(function (tr) { tr.hidden = v && tr.getAttribute("data-t").indexOf(v) < 0; });
    }
    $("#q").addEventListener("input", filter); filter();
    $("#add").onclick = function () { pageEdit(-1); };
    $$("[data-edit]").forEach(function (b) { b.onclick = function () { pageEdit(+b.getAttribute("data-edit")); }; });
    $$("[data-hide]").forEach(function (b) {
      b.onclick = function () {
        var it = S.items[+b.getAttribute("data-hide")];
        var hide = !it.hidden;
        if (hide) it.hidden = true; else delete it.hidden;
        save((hide ? "隱藏" : "恢復上架") + "：" + it.title, function () { if (hide) it.hidden = true; else delete it.hidden; }, function () { if (hide) delete it.hidden; else it.hidden = true; }, it);
      };
    });
  }

  /* ---------- 新增／編輯 ---------- */
  function folderFor(it) {
    if (it.type === "handout") return "files/handouts/";
    if (it.type === "exam") return { "段考": "files/exams/midterm/", "學測": "files/exams/gsat/", "分科": "files/exams/ast/" }[(it.exam || {}).kind] || "files/exams/";
    if (it.type === "mock") return "files/mocks/";
    return "files/practice/";
  }
  function newId(it) {
    var base = it.type + "-" + today().replace(/-/g, "");
    var id = base, n = 2;
    while (S.items.some(function (x) { return x.id === id; })) id = base + "-" + (n++);
    return id;
  }
  function chapterBoxes(sel) {
    function box(k) {
      return '<label class="ck"><input type="checkbox" name="ch" value="' + esc(k) + '"' + (sel.indexOf(k) >= 0 ? " checked" : "") + ">" + esc(chName(k)) + "</label>";
    }
    return '<div class="chgroup"><b>基礎物理（高一）</b>' + Object.keys(S.basicChapters || {}).map(box).join("") + "</div>" +
      (S.electives || []).map(function (e) {
        return '<div class="chgroup"><b>' + esc(e.name) + "</b>" + e.chapters.map(box).join("") + "</div>";
      }).join("");
  }

  function pageEdit(idx) {
    var isNew = idx < 0;
    var it = isNew ? { type: "practice", date: today(), chapters: [] } : JSON.parse(JSON.stringify(S.items[idx]));
    var ex = it.exam || {}, mk = it.mock || {};
    function opt(v, cur, label) { return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? " selected" : "") + ">" + esc(label || v) + "</option>"; }
    app.innerHTML = tabs("list") +
      '<form id="ed" class="card">' +
      "<h2>" + (isNew ? "新增資料" : "編輯：" + esc(it.title)) + "</h2>" +
      '<div class="grid">' +
      '<label>類型<select name="type">' + TYPES.map(function (t) { return opt(t[0], it.type, t[1]); }).join("") + "</select></label>" +
      '<label>上架日期<input name="date" type="date" value="' + esc(it.date || today()) + '"></label>' +
      '<label class="wide">標題<input name="title" required value="' + esc(it.title || "") + '" placeholder="例：高二 牛頓運動定律 練習題"></label>' +
      "</div>" +
      '<fieldset class="only-exam"><legend>考卷資訊</legend><div class="grid">' +
      '<label>考試<select name="ekind">' + ["段考", "學測", "分科"].map(function (k) { return opt(k, ex.kind); }).join("") + "</select></label>" +
      '<label>學年度<input name="eyear" value="' + esc(ex.year || "") + '" placeholder="113"></label>' +
      '<label class="only-mid">學期<select name="eterm">' + opt("", ex.term, "—") + opt("上", ex.term) + opt("下", ex.term) + "</select></label>" +
      '<label class="only-mid">學校<input name="eschool" value="' + esc(ex.school || "") + '" placeholder="台中女中"></label>' +
      '<label class="only-mid">年級<select name="egrade">' + opt("", ex.grade, "—") + ["高一", "高二", "高三"].map(function (g) { return opt(g, ex.grade); }).join("") + "</select></label>" +
      '<label class="only-mid">第幾次<select name="eno">' + opt("", ex.no, "—") + [1, 2, 3].map(function (n) { return opt(n, ex.no, "第 " + n + " 次"); }).join("") + "</select></label>" +
      "</div></fieldset>" +
      '<fieldset class="only-mock"><legend>模考資訊</legend><div class="grid">' +
      '<label>考試<select name="mkind">' + ["學測", "分科"].map(function (k) { return opt(k, mk.kind); }).join("") + "</select></label>" +
      '<label>學年度<input name="myear" value="' + esc(mk.year || "") + '" placeholder="116"></label>' +
      '<label>名稱<input name="mname" value="' + esc(mk.name || "") + '" placeholder="第一次模擬考"></label>' +
      "</div></fieldset>" +
      '<fieldset class="only-video"><legend>影片</legend><label>YouTube 網址或代碼<input name="youtube" value="' + esc(it.youtube || "") + '" placeholder="https://www.youtube.com/watch?v=…"></label></fieldset>' +
      '<fieldset class="only-pdf"><legend>檔案</legend>' +
      '<label>題目／講義 PDF' + (it.file ? '<span class="muted">目前：' + esc(it.file) + "（不換就不用選）</span>" : "") + '<input name="file" type="file" accept="application/pdf,.pdf"></label>' +
      '<label>詳解 PDF' + (it.answer ? '<span class="muted">目前：' + esc(it.answer) + "（不換就不用選）</span>" : "（沒有可以不選）") + '<input name="answer" type="file" accept="application/pdf,.pdf"></label>' +
      "</fieldset>" +
      "<fieldset><legend>章節（可複選）</legend>" + chapterBoxes(it.chapters || []) + "</fieldset>" +
      '<fieldset><legend>其他</legend><div class="grid">' +
      '<label>出現在<select name="scope">' + opt("", it.scope, "進度課程和複習課程都放") + opt("progress", it.scope, "只放進度課程") + opt("review", it.scope, "只放複習課程") + "</select></label>" +
      '<label class="ck"><input type="checkbox" name="draft"' + (it.draft ? " checked" : "") + ">標示「試排版」</label>" +
      '<label class="ck"><input type="checkbox" name="hidden"' + (it.hidden ? " checked" : "") + ">先不上架（隱藏）</label>" +
      "</div>" +
      '<details><summary>進階</summary><label>代號 id（英數字，網址和檔名會用到；新增時留空會自動產生）<input name="id" value="' + esc(it.id || "") + '"' + (isNew ? "" : " readonly") + "></label></details>" +
      "</fieldset>" +
      '<div class="bar"><button class="btn primary" id="go">' + (isNew ? "上架" : "儲存") + '</button><button type="button" class="btn" id="back">取消</button></div>' +
      "</form>";

    var f = $("#ed");
    function sync() {
      var t = f.type.value;
      $$(".only-exam").forEach(function (el) { el.hidden = t !== "exam"; });
      $$(".only-mid").forEach(function (el) { el.hidden = !(t === "exam" && f.ekind.value === "段考"); });
      $$(".only-mock").forEach(function (el) { el.hidden = t !== "mock"; });
      $$(".only-video").forEach(function (el) { el.hidden = t !== "video"; });
      $$(".only-pdf").forEach(function (el) { el.hidden = t === "video"; });
    }
    f.type.onchange = sync; f.ekind.onchange = sync; sync();
    $("#back").onclick = pageList;

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = { };
      if (!isNew) Object.keys(it).forEach(function (k) { n[k] = it[k]; });
      n.type = f.type.value;
      n.title = f.title.value.trim();
      n.date = f.date.value || today();
      n.chapters = $$('input[name="ch"]:checked').map(function (x) { return x.value; });
      if (!n.chapters.length) delete n.chapters;
      delete n.exam; delete n.mock; delete n.youtube;
      if (n.type === "exam") {
        n.exam = { kind: f.ekind.value };
        var y = f.eyear.value.trim(); if (y) n.exam.year = /^\d+$/.test(y) ? +y : y;
        if (n.exam.kind === "段考") {
          if (f.eterm.value) n.exam.term = f.eterm.value;
          if (f.eschool.value.trim()) n.exam.school = f.eschool.value.trim();
          if (f.egrade.value) n.exam.grade = f.egrade.value;
          if (f.eno.value) n.exam.no = +f.eno.value;
        }
      }
      if (n.type === "mock") {
        n.mock = { kind: f.mkind.value };
        var my = f.myear.value.trim(); if (my) n.mock.year = /^\d+$/.test(my) ? +my : my;
        if (f.mname.value.trim()) n.mock.name = f.mname.value.trim();
      }
      if (n.type === "video") {
        var yt = f.youtube.value.trim(), m = yt.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/);
        n.youtube = m ? m[1] : yt;
        delete n.file; delete n.answer;
      }
      if (f.scope.value) n.scope = f.scope.value; else delete n.scope;
      if (f.draft.checked) n.draft = true; else delete n.draft;
      if (f.hidden.checked) n.hidden = true; else delete n.hidden;
      if (isNew) {
        var id = f.id.value.trim();
        if (id && !/^[A-Za-z0-9][\w-]*$/.test(id)) return flash("代號只能用英文字母、數字、- 和 _", "err");
        n.id = id || newId(n);
      }

      var uploads = [];
      var pf = f.file.files[0], pa = f.answer.files[0];
      if (n.type !== "video") {
        if (!pf && !n.file) return flash("請選擇題目／講義的 PDF", "err");
        if (pf) uploads.push({ field: "file", file: pf, path: folderFor(n) + n.id + ".pdf" });
        if (pa) uploads.push({ field: "answer", file: pa, path: folderFor(n) + n.id + "-ans.pdf" });
      }

      uploads.forEach(function (u) { n[u.field] = u.path; });
      var copy = S.items.slice();
      if (isNew) copy.push(n); else copy[idx] = n;
      var errs = validate({ basicChapters: S.basicChapters, chapters: S.chapters, items: copy });
      if (errs.length) return flash("還不能送出：<br>" + errs.map(esc).join("<br>"), "err");

      $("#go").disabled = true; $("#go").textContent = "檢查檔案中…";
      Promise.all(uploads.map(function (u) { return checkPdf(u.file); }))
        .then(function () { return Promise.all(uploads.map(function (u) { return fileToB64(u.file).then(function (b) { pending[u.path] = b; }); })); })
        .then(function () {
          var old = isNew ? null : S.items[idx];
          save((isNew ? "上架：" : "修改：") + n.title,
            function () { if (isNew) S.items.push(n); else S.items[idx] = n; },
            function () { if (isNew) S.items.pop(); else S.items[idx] = old; }, n);
        })
        .catch(function (err) { pending = {}; $("#go").disabled = false; $("#go").textContent = isNew ? "上架" : "儲存"; flash(esc(err.message), "err"); });
    });
  }

  /* ---------- 首頁公告與精選影片 ---------- */
  function pageHome() {
    var ann = S.announcements || [], fv = S.featuredVideos || [];
    app.innerHTML = tabs("home") +
      '<form id="hf" class="card"><h2>首頁公告</h2><p class="muted">一行一則，格式：日期 空白 內容（例：2026-12-15 寒假衝刺班開始報名）。最新的寫最上面。</p>' +
      '<textarea name="ann" rows="8">' + esc(ann.map(function (a) { return (a.date || "") + " " + (a.text || ""); }).join("\n")) + "</textarea>" +
      '<h2>精選影片</h2><p class="muted">一行一部，格式：YouTube 網址 空白 標題。</p>' +
      '<textarea name="fv" rows="6">' + esc(fv.map(function (v) { return "https://www.youtube.com/watch?v=" + v.youtube + " " + (v.title || ""); }).join("\n")) + "</textarea>" +
      '<div class="bar"><button class="btn primary" id="go">儲存</button></div></form>';
    $("#hf").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, bad = [];
      var na = f.ann.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
        var m = l.match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/);
        if (!m) { bad.push("公告：「" + l + "」開頭要是日期 YYYY-MM-DD"); return null; }
        return { date: m[1], text: m[2] };
      });
      var nv = f.fv.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
        var m = l.match(/^(\S+)\s*(.*)$/), id = m[1], mm = id.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/);
        return { youtube: mm ? mm[1] : id, title: m[2] };
      });
      if (bad.length) return flash(bad.map(esc).join("<br>"), "err");
      var oa = S.announcements, ov = S.featuredVideos;
      save("更新首頁公告與精選影片", function () { S.announcements = na; S.featuredVideos = nv; }, function () { S.announcements = oa; S.featuredVideos = ov; });
    });
  }

  /* ---------- 本章重點 ---------- */
  function pagePoints() {
    var keys = Object.keys(S.basicChapters || {}).concat(Object.keys(S.chapters || {}));
    var cur = load("physics-admin-ch") || keys[0];
    var kp = S.keyPoints || {};
    app.innerHTML = tabs("points") +
      '<form id="pf" class="card"><h2>本章重點</h2>' +
      '<label>章節<select name="ch">' + keys.map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(chName(k)) + ((kp[k] || []).length ? "（已有 " + kp[k].length + " 點）" : "") + "</option>"; }).join("") + "</select></label>" +
      '<p class="muted">一行一點。全部清空就會顯示「本章重點整理中」。</p>' +
      '<textarea name="pts" rows="10">' + esc((kp[cur] || []).join("\n")) + "</textarea>" +
      '<div class="bar"><button class="btn primary" id="go">儲存</button></div></form>';
    $("#pf").ch.onchange = function (e) { store("physics-admin-ch", e.target.value); pagePoints(); };
    $("#pf").addEventListener("submit", function (e) {
      e.preventDefault();
      var k = e.target.ch.value;
      var pts = e.target.pts.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      var old = (S.keyPoints || {})[k];
      save("更新本章重點：" + chName(k),
        function () { S.keyPoints = S.keyPoints || {}; if (pts.length) S.keyPoints[k] = pts; else delete S.keyPoints[k]; },
        function () { if (old) S.keyPoints[k] = old; else delete S.keyPoints[k]; });
    });
  }

  /* ---------- 聯絡資訊 ---------- */
  function pageContact() {
    var c = S.contact || {};
    var F = [["email", "Email"], ["phone", "電話"], ["line", "LINE（ID 或加好友網址）"], ["youtube", "YouTube 頻道網址"], ["address", "地址"]];
    app.innerHTML = tabs("contact") +
      '<form id="cf" class="card"><h2>聯絡資訊</h2><p class="muted">留空就不會顯示。</p>' +
      F.map(function (x) { return "<label>" + x[1] + '<input name="' + x[0] + '" value="' + esc(c[x[0]] || "") + '"></label>'; }).join("") +
      '<div class="bar"><button class="btn primary" id="go">儲存</button></div></form>';
    $("#cf").addEventListener("submit", function (e) {
      e.preventDefault();
      var nc = {}; Object.keys(c).forEach(function (k) { nc[k] = c[k]; });
      F.forEach(function (x) { nc[x[0]] = e.target[x[0]].value.trim(); });
      save("更新聯絡資訊", function () { S.contact = nc; }, function () { S.contact = c; });
    });
  }

  /* ---------- 寫回 GitHub（一次提交：PDF＋content.js） ---------- */
  /* 要上架的資料，PDF 一定要已經在倉庫裡（或這次一起上傳） */
  function filesReady(it) {
    if (!it || it.hidden) return Promise.resolve();
    var need = [it.file, it.answer].filter(function (p) { return p && !/^https?:/.test(p) && !pending[p]; });
    return Promise.all(need.map(function (p) {
      return gh("GET", "/repos/" + REPO + "/contents/" + p.split("/").map(encodeURIComponent).join("/") + "?ref=" + baseSha)
        .catch(function (e) {
          if (e.status === 404) { var x = new Error("「" + it.title + "」的檔案 " + p + " 還沒上傳到網站，請按「編輯」選擇 PDF 後再上架。"); x.missing = true; throw x; }
          throw e;
        });
    }));
  }

  function save(message, apply, undo, item) {
    apply();
    var errs = validate(S);
    if (errs.length) { undo(); pending = {}; return flash("還不能送出：<br>" + errs.map(esc).join("<br>"), "err"); }
    var files = {}; Object.keys(pending).forEach(function (p) { files[p] = pending[p]; });
    files["content.js"] = textToB64(renderContent(S));
    var go = document.getElementById("go"); if (go) { go.disabled = true; go.textContent = "上傳中…"; }
    flash("上傳中，請不要關掉這一頁…", "info");
    var paths = Object.keys(files);
    filesReady(item)
      .then(function () { return gh("GET", "/repos/" + REPO + "/git/ref/heads/" + BRANCH); })
      .then(function (ref) {
        if (ref.object.sha !== baseSha) { var e = new Error("conflict"); e.conflict = true; throw e; }
        return gh("GET", "/repos/" + REPO + "/git/commits/" + baseSha);
      })
      .then(function (commit) {
        // 檔案一個一個傳，大 PDF 比較不會失敗
        var tree = [], chain = Promise.resolve();
        paths.forEach(function (p) {
          chain = chain.then(function () {
            return gh("POST", "/repos/" + REPO + "/git/blobs", { content: files[p], encoding: "base64" })
              .then(function (b) { tree.push({ path: p, mode: "100644", type: "blob", sha: b.sha }); });
          });
        });
        return chain.then(function () { return gh("POST", "/repos/" + REPO + "/git/trees", { base_tree: commit.tree.sha, tree: tree }); });
      })
      .then(function (t) { return gh("POST", "/repos/" + REPO + "/git/commits", { message: message + "（管理後台）", tree: t.sha, parents: [baseSha] }); })
      .then(function (c) { return gh("PATCH", "/repos/" + REPO + "/git/refs/heads/" + BRANCH, { sha: c.sha }).then(function () { return c; }); })
      .then(function (c) {
        baseSha = c.sha; pending = {};
        var site = location.href.replace(/admin\.html.*$/, "");
        flash("✓ 已送出「" + esc(message) + "」。約 1～2 分鐘後網站會更新：<a href=\"" + esc(site) + "\" target=\"_blank\">打開網站</a>" +
          "　<a href=\"https://github.com/" + esc(REPO) + "/actions\" target=\"_blank\">看自動檢查</a>", "ok");
        route();
      })
      .catch(function (e) {
        undo(); pending = {};
        if (go) { go.disabled = false; go.textContent = "再試一次"; }
        if (e.missing) flash(esc(e.message), "err");
        else if (e.conflict) flash("網站剛剛在別的地方被改過（可能是 Claude 或另一個分頁）。為了不蓋掉那些修改，這次沒有送出。請<a href=\"javascript:location.reload()\">重新整理</a>後再做一次。", "err");
        else flash("送出失敗，網站沒有被改動：" + esc(e.message), "err");
      });
  }

  /* ---------- 路由 ---------- */
  function route() {
    if (!S) return;
    var h = location.hash.slice(1) || "list";
    if (h === "home") pageHome();
    else if (h === "points") pagePoints();
    else if (h === "contact") pageContact();
    else pageList();
  }
  window.addEventListener("hashchange", function () { document.getElementById("flash").hidden = true; route(); });
  document.getElementById("logout").onclick = function () { store(TOKEN_KEY, null); token = null; S = null; pageLogin("已登出。"); };
  start();
})(typeof window !== "undefined" ? window : globalThis);
