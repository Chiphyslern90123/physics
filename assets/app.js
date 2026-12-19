/* Howard物理學習平台：網站程式。內容請改 content.js，不用改這個檔。 */
(function () {
  "use strict";

  var S = window.SITE || {};
  // 功能開關：content.js 的 features（例如 quiz: false 就把臨時出題下架）
  var QUIZ = !(S.features && S.features.quiz === false);
  var ITEMS = (S.items || []).filter(function (it) { return !it.hidden; });  // hidden: true 的不顯示
  var BASIC = S.basicChapters || {};
  var CH = S.chapters || {};
  var ELECTIVES = S.electives || [];
  var app = document.getElementById("app");

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function enc(s) { return encodeURIComponent(s); }
  function repoOk() { return /^[\w.-]+\/[\w.-]+$/.test(S.repo || ""); }
  function reportUrl(title, file) {
    var u = "https://github.com/" + S.repo + "/issues/new?template=report.yml";
    if (title) u += "&title=" + enc("[回報] " + title) + "&file=" + enc(title + (file ? "｜" + file : ""));
    return u;
  }
  function basicKeys() { return Object.keys(BASIC); }
  function electiveKeys() { return Object.keys(CH).sort(); }
  function chName(k) {
    if (BASIC[k]) return "第 " + k.slice(1) + " 章 " + BASIC[k];
    if (k in CH) return "Ch " + k + " " + (CH[k] || "（章名待補）");
    return k;
  }
  function has(item, k) { return (item.chapters || []).indexOf(k) >= 0; }
  function byDateDesc(a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }
  function examLabel(e) {
    if (!e) return "";
    if (e.kind === "段考") {
      return [e.year ? e.year + (e.term || "") : "", e.school || "", (e.grade || "") + (e.no ? " 第" + "一二三四"[e.no - 1] + "次段考" : "")].join(" ").trim();
    }
    return (e.year ? e.year + " 學年度 " : "") + (e.kind === "學測" ? "學測" : e.kind === "分科" ? "分科測驗" : e.kind || "");
  }
  var TYPE = { handout: "講義", video: "影片", practice: "練習題", test: "章末測驗", exam: "考卷", mock: "模考" };

  function ytEmbed(id, title) {
    var src = /^list:/.test(id)
      ? "https://www.youtube-nocookie.com/embed/videoseries?list=" + enc(id.slice(5))
      : "https://www.youtube-nocookie.com/embed/" + enc(id);
    return '<div class="video"><iframe loading="lazy" src="' + src + '" title="' + esc(title || "影片") +
      '" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
  }

  function itemRow(it) {
    var badges = "";
    if (it.draft) badges += '<span class="badge warn">試排版</span>';
    if (it.ext) badges += '<span class="badge" title="' + esc(it.ext) + '">選修延伸</span>';
    if (it.inquiry) badges += '<span class="badge">探究與實作</span>';
    var meta = [TYPE[it.type] || "", it.exam ? examLabel(it.exam) : "", it.mock ? (it.mock.year || "") + " " + (it.mock.name || "") : "", it.date || ""]
      .filter(Boolean).join("・");
    var acts = "";
    if (it.file) acts += '<a class="btn solid" href="' + esc(it.file) + '" target="_blank" rel="noopener">' + (it.type === "handout" ? "講義" : "題目") + "</a>";
    if (it.answer) acts += '<a class="btn" href="' + esc(it.answer) + '" target="_blank" rel="noopener">詳解</a>';
    if (it.youtube) acts += '<a class="btn" href="https://www.youtube.com/watch?v=' + enc(it.youtube) + '" target="_blank" rel="noopener">看影片</a>';
    if (repoOk()) acts += '<a class="btn quiet" href="' + esc(reportUrl(it.title, it.file)) + '" target="_blank" rel="noopener">回報</a>';
    return '<div class="item"><div><strong>' + esc(it.title) + "</strong>" + badges +
      '<div class="meta">' + esc(meta) + (it.ext ? "・延伸：" + esc(it.ext) : "") + '<span class="views" data-views="' + esc(it.id) + '"></span></div></div>' +
      '<div class="actions">' + acts + "</div></div>";
  }
  function itemList(list, emptyText) {
    if (!list.length) return '<p class="empty">' + esc(emptyText || "這裡還沒有資料，之後上架會自動出現。") + "</p>";
    return '<div class="items">' + list.map(itemRow).join("") + "</div>";
  }
  function crumbs(parts) {
    return '<div class="crumbs">' + parts.map(function (p) {
      return p[1] ? '<a href="' + p[1] + '">' + esc(p[0]) + "</a>" : esc(p[0]);
    }).join(" ／ ") + "</div>";
  }

  /* ---------- course model ---------- */
  // course id -> { title, parent, chapters[], kind }
  function courses() {
    var c = {
      basic: { title: "基礎物理", group: "progress", chapters: basicKeys(), note: "高一必修，跟學校進度" }
    };
    ELECTIVES.forEach(function (e) {
      c[e.key] = { title: e.name, group: "progress", chapters: e.chapters, note: "Ch " + e.chapters[0] + "～" + e.chapters[e.chapters.length - 1] };
    });
    c.gsat = { title: "自然科學科能力測驗", group: "review", chapters: basicKeys(), note: "高一 6 章・學測物理部分" };
    c.ast = { title: "物理科分科測驗", group: "review", chapters: electiveKeys(), note: "高中物理全部・Ch 00～20" };
    return c;
  }

  /* ---------- pages ---------- */
  function pageHome() {
    var latest = ITEMS.slice().sort(byDateDesc).slice(0, 6);
    var ann = S.announcements || [];
    var fv = (S.featuredVideos || []).slice(0, 4);
    return '<section class="hero"><h1>' + esc(S.name || "Howard物理學習平台") + "</h1><p>" + esc(S.intro || "") + "</p>" +
      '<div class="hero-btns"><a href="#/courses"><strong>線上課程 →</strong><span>進度課程・複習課程，每章有重點、影片、講義和練習</span></a>' +
      '<a href="#/resources"><strong>學習資源 →</strong><span>段考、歷屆試題、模考' + (QUIZ ? "，還有線上臨時出題" : "") + "</span></a></div></section>" +
      "<h2>最新上架</h2>" + itemList(latest, "還沒有上架的資料。") +
      "<h2>公告</h2>" + (ann.length
        ? '<ul class="notice">' + ann.map(function (a) { return "<li><time>" + esc(a.date) + "</time>" + esc(a.text) + "</li>"; }).join("") + "</ul>"
        : '<p class="empty">目前沒有公告。</p>') +
      "<h2>精選影片</h2>" + (fv.length
        ? '<div class="videos">' + fv.map(function (v) { return "<div>" + ytEmbed(v.youtube, v.title) + '<p class="video-title">' + esc(v.title) + "</p></div>"; }).join("") + "</div>"
        : '<p class="empty">精選影片即將放上。</p>');
  }

  function courseCard(id, c) {
    return '<a class="card" href="#/courses/' + id + '"><strong>' + esc(c.title) + '</strong><div class="sub">' + esc(c.note || "") + "</div></a>";
  }
  function pageCourses() {
    var c = courses(), prog = "", rev = "";
    Object.keys(c).forEach(function (id) {
      if (c[id].group === "progress") prog += courseCard(id, c[id]); else rev += courseCard(id, c[id]);
    });
    return "<h1>線上課程</h1><p class=\"lead\">進度課程跟著學校上課的順序走；複習課程是考前總整理。</p>" +
      "<h2>進度課程</h2><div class=\"grid\">" + prog + "</div>" +
      "<h2>複習課程</h2><div class=\"grid\">" + rev + "</div>";
  }
  function countFor(cid, k) {
    var n = ITEMS.filter(function (it) { return has(it, k) && inCourse(it, cid); }).length;
    return n ? n + " 份資料" : "準備中";
  }
  function pageCourse(cid) {
    var c = courses()[cid];
    if (!c) return pageNotFound();
    var list = c.chapters.map(function (k) {
      return '<a class="card" href="#/courses/' + cid + "/" + k + '"><span class="num">' + esc(BASIC[k] ? "第 " + k.slice(1) + " 章" : "Ch " + k) + "</span>" +
        esc(BASIC[k] || CH[k] || "（章名待補）") + '<div class="sub">' + countFor(cid, k) + "</div></a>";
    }).join("");
    return crumbs([["線上課程", "#/courses"], [c.group === "progress" ? "進度課程" : "複習課程"], [c.title]]) +
      "<h1>" + esc(c.title) + '</h1><p class="lead">' + esc(c.note || "") + '</p><div class="chapter-list">' + list + "</div>";
  }

  // which items belong to a course's chapter page
  function inCourse(it, cid) {
    var group = courses()[cid].group;
    if (it.scope && it.scope !== group) return false;
    if (it.type === "exam" && it.exam) {
      if (group === "progress") return it.exam.kind === "段考";
      if (cid === "gsat") return it.exam.kind === "學測";
      if (cid === "ast") return it.exam.kind === "分科";
    }
    if (it.type === "mock") {
      if (cid === "gsat") return (it.mock || {}).kind === "學測";
      if (cid === "ast") return (it.mock || {}).kind === "分科";
      return false;
    }
    return true;
  }
  function pageChapter(cid, k) {
    var c = courses()[cid];
    if (!c || c.chapters.indexOf(k) < 0) return pageNotFound();
    var mine = ITEMS.filter(function (it) { return has(it, k) && inCourse(it, cid); }).sort(byDateDesc);
    function of(types) { return mine.filter(function (it) { return types.indexOf(it.type) >= 0; }); }
    var kp = (S.keyPoints || {})[k] || [];
    var videos = of(["video"]);
    var idx = c.chapters.indexOf(k);
    var prev = idx > 0 ? c.chapters[idx - 1] : null, next = idx < c.chapters.length - 1 ? c.chapters[idx + 1] : null;

    return crumbs([["線上課程", "#/courses"], [c.title, "#/courses/" + cid], [chName(k)]]) +
      "<h1>" + esc(chName(k)) + "</h1>" +
      '<section class="block"><h2>本章重點</h2>' + (kp.length
        ? '<ul class="keypoints">' + kp.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>"
        : '<p class="empty">本章重點整理中。</p>') + "</section>" +
      '<section class="block"><h2>影片</h2>' + (videos.length
        ? '<div class="videos">' + videos.map(function (v) { return "<div>" + ytEmbed(v.youtube, v.title) + '<p class="video-title">' + esc(v.title) + "</p></div>"; }).join("") + "</div>"
        : '<p class="empty">本章影片準備中。</p>') + "</section>" +
      '<section class="block"><h2>講義</h2>' + itemList(of(["handout"]), "本章講義準備中。") + "</section>" +
      '<section class="block"><h2>練習題</h2>' + itemList(of(["practice", "exam", "mock"]), "本章練習題準備中。") + "</section>" +
      '<section class="block"><h2>章末測驗</h2>' + (QUIZ
        ? (of(["test"]).length ? itemList(of(["test"])) : "") + '<p><a class="btn solid" href="#/resources/quiz?ch=' + enc(k) + '">用題庫隨機出一份本章測驗</a></p>'
        : itemList(of(["test"]), "本章章末測驗準備中。")) + "</section>" +
      '<div class="actions">' + (prev ? '<a class="btn" href="#/courses/' + cid + "/" + prev + '">← ' + esc(chName(prev)) + "</a>" : "") +
      (next ? '<a class="btn" href="#/courses/' + cid + "/" + next + '">' + esc(chName(next)) + " →</a>" : "") + "</div>";
  }

  /* ---------- 學習資源 ---------- */
  function chapterSelect(sel, id) {
    var o = '<option value="">全部章節</option><optgroup label="基礎物理（學測）">' +
      basicKeys().map(function (k) { return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + esc(chName(k)) + "</option>"; }).join("") +
      '</optgroup><optgroup label="選修物理（分科）">' +
      electiveKeys().map(function (k) { return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + esc(chName(k)) + "</option>"; }).join("") +
      "</optgroup>";
    return '<label>章節<select id="' + (id || "ch-filter") + '">' + o + "</select></label>";
  }
  function pageResources() {
    return "<h1>學習資源</h1><p class=\"lead\">每一區都可以依章節篩選。</p><div class=\"grid\">" +
      '<a class="card" href="#/resources/exams"><strong>考卷</strong><div class="sub">各校段考、歷屆學測、歷屆分科</div></a>' +
      '<a class="card" href="#/resources/mock"><strong>模考</strong><div class="sub">依考試別和年度分類</div></a>' +
      (QUIZ ? '<a class="card" href="#/resources/quiz"><strong>臨時出題</strong><div class="sub">各校段考題庫隨機出題，可選學校、學年度、章節</div></a>' : "") + "</div>";
  }
  function grouped(list, keyFn, order) {
    var g = {};
    list.forEach(function (it) { var k = keyFn(it); (g[k] = g[k] || []).push(it); });
    var keys = Object.keys(g).sort(order);
    if (!keys.length) return itemList([]);
    return keys.map(function (k) { return "<h3>" + esc(k) + "</h3>" + itemList(g[k]); }).join("");
  }
  var GRADE_ORDER = ["高一上", "高一下", "高二上", "高二下", "高三上", "高三下"];
  function pageExams(q) {
    var tab = q.tab || "段考", ch = q.ch || "";
    var list = ITEMS.filter(function (it) { return it.type === "exam" && it.exam && it.exam.kind === tab && (!ch || has(it, ch)); });
    var body = tab === "段考"
      ? grouped(list, function (it) { return (it.exam.grade || "") + (it.exam.term || ""); },
          function (a, b) { return GRADE_ORDER.indexOf(a) - GRADE_ORDER.indexOf(b); })
      : grouped(list, function (it) { return (it.exam.year || "") + " 學年度"; }, function (a, b) { return b.localeCompare(a); });
    return crumbs([["學習資源", "#/resources"], ["考卷"]]) + "<h1>考卷</h1>" +
      '<div class="pill-row">' + ["段考", "學測", "分科"].map(function (t) {
        return '<a class="pill' + (t === tab ? " on" : "") + '" href="#/resources/exams?tab=' + enc(t) + (ch ? "&ch=" + enc(ch) : "") + '">' +
          (t === "段考" ? "各校段考" : t === "學測" ? "歷屆學測" : "歷屆分科") + "</a>";
      }).join("") + "</div>" +
      '<div class="quiz-form">' + chapterSelect(ch) + "</div>" + body;
  }
  function pageMock(q) {
    var tab = q.tab || "學測", ch = q.ch || "";
    var list = ITEMS.filter(function (it) { return it.type === "mock" && (it.mock || {}).kind === tab && (!ch || has(it, ch)); });
    return crumbs([["學習資源", "#/resources"], ["模考"]]) + "<h1>模考</h1>" +
      '<div class="pill-row">' + ["學測", "分科"].map(function (t) {
        return '<a class="pill' + (t === tab ? " on" : "") + '" href="#/resources/mock?tab=' + enc(t) + (ch ? "&ch=" + enc(ch) : "") + '">' + t + "模考</a>";
      }).join("") + "</div>" +
      '<div class="quiz-form">' + chapterSelect(ch) + "</div>" +
      grouped(list, function (it) { return ((it.mock || {}).year || "") + " 學年度"; }, function (a, b) { return b.localeCompare(a); });
  }

  /* ---------- 臨時出題 ---------- */
  var QCACHE = null;
  function loadQuestions() {
    if (QCACHE) return Promise.resolve(QCACHE);
    if (window.QUESTIONS) { QCACHE = window.QUESTIONS; return Promise.resolve(QCACHE); }
    return fetch(S.questionsFile || "data/questions.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { QCACHE = Array.isArray(d) ? d : (d.questions || []); return QCACHE; });
  }
  function pageQuiz(q) {
    var ch = q.ch || "";
    var html = crumbs([["學習資源", "#/resources"], ["臨時出題"]]) + "<h1>臨時出題</h1>" +
      '<p class="lead">從大考歷屆試題（學測、分科、指考、日大）和各校段考題庫隨機抽題，可以依考試、學校、學年度、章節篩選。線上作答後按「對答案」看詳解，也可以下載成 Word 考卷。</p>' +
      '<p class="hint">大考題答案依大考中心公告；解析是老師整理的，如果發現有錯，請在那一題按「回報」。</p>' +
      '<form class="quiz-form" id="quiz-form">' +
      '<label>考試<select name="exam" id="quiz-exam"><option value="">全部</option><option value="大考">大考（全部）</option><option>學測</option><option>分科</option><option>指考</option><option>日大</option><option>段考</option></select></label>' +
      '<label id="quiz-school-l">學校<select name="school" id="quiz-school"><option value="">全部學校</option></select></label>' +
      '<label>學年度<select name="year" id="quiz-year"><option value="">全部學年度</option></select></label>' +
      chapterSelect(ch, "quiz-ch").replace('id="quiz-ch"', 'id="quiz-ch" name="ch"') +
      '<label>難度<select name="level"><option value="">不限</option><option value="1">基礎</option><option value="2">中等</option><option value="3">進階</option></select></label>' +
      '<label>題數<select name="n"><option>5</option><option selected>10</option><option>20</option><option>30</option></select></label>' +
      '<button class="btn solid" type="submit">出題</button></form><p class="hint" id="quiz-count"></p><div id="quiz-out"></div>';
    setTimeout(function () {
      var f = document.getElementById("quiz-form");
      if (!f) return;
      f.addEventListener("submit", function (e) { e.preventDefault(); runQuiz(new FormData(f)); });
      // 學校、學年度選單依題庫內容產生；每次改條件就顯示符合的題數
      loadQuestions().then(function (all) {
        var uniq = function (key) { var o = {}; all.forEach(function (x) { if (x[key]) o[x[key]] = 1; }); return Object.keys(o); };
        var sc = document.getElementById("quiz-school"), yr = document.getElementById("quiz-year");
        if (!sc || !yr) return;
        uniq("school").sort(function (a, b) { return a.localeCompare(b, "zh-Hant"); }).forEach(function (k) {
          sc.insertAdjacentHTML("beforeend", '<option value="' + esc(k) + '"' + (q.school === k ? " selected" : "") + ">" + esc(k) + "</option>");
        });
        uniq("year").sort(function (a, b) { return b - a; }).forEach(function (k) {
          yr.insertAdjacentHTML("beforeend", '<option value="' + esc(k) + '"' + (q.year === k ? " selected" : "") + ">" + esc(k) + " 學年度</option>");
        });
        var ex = document.getElementById("quiz-exam");
        if (q.exam) ex.value = q.exam;
        var count = function () {
          // 學校只對段考有意義：選了大考就把學校選單藏起來
          var dk = ex.value && ex.value !== "段考";
          document.getElementById("quiz-school-l").hidden = !!dk;
          if (dk) sc.value = "";
          var c = document.getElementById("quiz-count");
          if (c) c.textContent = "符合條件的題目：" + quizPool(all, new FormData(f)).length + " 題";
        };
        f.addEventListener("change", count);
        count();
      }).catch(function () {});
    });
    return html;
  }
  function quizPool(all, fd) {
    var school = fd.get("school"), year = fd.get("year"), ch = fd.get("ch"), lv = fd.get("level"), exam = fd.get("exam");
    return all.filter(function (x) {
      var ex = x.exam || "段考";
      return (!exam || ex === exam || (exam === "大考" && ex !== "段考")) && (!school || x.school === school) && (!year || String(x.year) === year) &&
        (!ch || (x.chapters || [x.chapter]).indexOf(ch) >= 0) && (!lv || String(x.level) === lv);
    });
  }
  // 公式（$…$）交給 KaTeX 顯示；沒載入時就照原文顯示
  function typeset(el) {
    if (window.renderMathInElement) {
      try { window.renderMathInElement(el, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false }); } catch (e) { /* 公式有錯就顯示原文 */ }
    }
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function runQuiz(fd) {
    var out = document.getElementById("quiz-out");
    out.innerHTML = '<p class="empty">出題中…</p>';
    loadQuestions().then(function (all) {
      var n = +fd.get("n") || 10;
      var pool = quizPool(all, fd);
      if (!pool.length) { out.innerHTML = '<p class="empty">沒有符合條件的題目，換個學校、學年度或章節試試。</p>'; return; }
      var picked = shuffle(pool.slice()).slice(0, n);
      // 單選在前、多選在後（和段考卷一樣）；同一個題組的題目排在一起
      var isMulti = function (x) { return x.type ? x.type === "多選" : (Array.isArray(x.answer) && x.answer.length > 1); };
      picked = picked.filter(function (x) { return !isMulti(x); }).concat(picked.filter(isMulti));
      var order = [], seen = {};
      picked.forEach(function (x) {
        var g = x.group || ("#" + x.id);
        if (!seen[g]) { seen[g] = []; order.push(seen[g]); }
        seen[g].push(x);
      });
      picked = [].concat.apply([], order);
      var letters = "ABCDEFGHIJ";
      function qImgs(x) { return x.images || (x.image ? [x.image] : []); }
      // 附圖照插圖規範：一般圖靠右浮動（≤ 7.6 × 3.6 cm）、扁長圖（寬高比 ≥ 2）置中（≤ 11 × 4.5 cm）
      function isWideImg(x, u) { var d = (x.dims || {})[u]; return !!(d && d[0] / d[1] >= 2); }
      function imgs(x, list, wide) {
        return (list || []).filter(function (u) { return isWideImg(x, u) === wide; }).map(function (u) {
          return '<img class="fig ' + (wide ? "wide" : "side") + '" src="' + esc(u) + '" alt="題目附圖" loading="lazy">';
        }).join("");
      }
      out.innerHTML = picked.map(function (x, i) {
        var multi = x.type ? x.type === "多選" : (Array.isArray(x.answer) && x.answer.length > 1);
        var opts = x.options && x.options.length ? x.options : null;
        var oimg = x.optionImages || [];
        var n = opts ? opts.length : (x.optionCount || 5);
        var choices = "";
        for (var j = 0; j < n; j++) {
          choices += '<label' + (opts ? "" : ' class="letter-only"') + '><input type="' + (multi ? "checkbox" : "radio") + '" name="q' + i + '" value="' + letters[j] + '"> (' + letters[j] + ")" +
            (oimg[j] ? ' <img class="opt-img" src="' + esc(oimg[j]) + '" alt="選項 ' + letters[j] + ' 的圖" loading="lazy">' : "") +
            (opts && opts[j] ? " " + opts[j] : "") + "</label>";
        }
        return '<div class="q" data-i="' + i + '">' +
          (x.group ? '<div class="group">' + imgs(x, x.groupImages, false) + '<span class="badge">題組</span>' + x.group + imgs(x, x.groupImages, true) + "</div>" : "") +
          imgs(x, qImgs(x), false) +
          '<div class="stem"><strong class="qno">' + (i + 1) + ".</strong> " + (multi ? '<span class="badge">多選</span> ' : "") +
          (x.stem || "") + "</div>" + imgs(x, qImgs(x), true) +
          (opts || oimg.length ? "" : '<p class="hint">' + (/<table/.test(x.stem || "") ? "選項在上表中" : "選項在上圖中") + "</p>") +
          '<div class="opts' + (opts ? "" : " row") + (oimg.length ? " img-opts" : "") + '">' + choices + "</div>" +
          (x.unit ? '<p class="hint">單位：' + x.unit + "</p>" : "") +
          '<div class="result"></div></div>';
      }).join("") + '<div class="quiz-word"><b>下載成 Word 考卷</b>' +
        '<label>紙張<select id="qw-paper"><option>B4</option><option>A4</option></select></label>' +
        '<label>答案<select id="qw-ans"><option value="full">附答案與解析</option><option value="brief">只附答案</option><option value="none">不附答案</option></select></label>' +
        '<button class="btn" id="qw-go" type="button">下載 Word</button><span id="qw-msg" class="hint"></span></div>' +
        '<p><button class="btn solid" id="quiz-check">對答案</button></p><div class="score" id="quiz-score"></div>';
      document.getElementById("qw-go").onclick = function () {
        var btn = this, msg = document.getElementById("qw-msg");
        if (!window.QuizWord || !window.katex) { msg.textContent = "這個瀏覽器無法產生 Word 檔"; return; }
        btn.disabled = true; msg.textContent = "產生中…";
        window.QuizWord.download(picked, { paper: document.getElementById("qw-paper").value, answers: document.getElementById("qw-ans").value })
          .then(function (name) { msg.textContent = "已下載 " + name; })
          .catch(function (err) { msg.textContent = "產生失敗：" + err.message; })
          .then(function () { btn.disabled = false; });
      };
      document.getElementById("quiz-check").onclick = function () {
        var right = 0;
        picked.forEach(function (x, i) {
          var box = out.querySelector('.q[data-i="' + i + '"]');
          var chosen = Array.prototype.map.call(box.querySelectorAll("input:checked"), function (el) { return el.value; }).sort().join("");
          var ans = [].concat(x.answer || []).sort().join("");
          var ok = x.answerAlts ? x.answerAlts.some(function (a) { return a.split("").sort().join("") === chosen; }) : chosen === ans;
          if (ok) right++;
          box.className = "q " + (ok ? "right" : "wrong");
          box.querySelector(".result").innerHTML = (ok ? "答對了" : "正確答案：" + (x.answerAlts || [[].concat(x.answer || []).join("")]).map(function (g) { return g.split("").map(function (a) { return "(" + a + ")"; }).join(""); }).join("或")) +
            (x.solution ? '<div class="solution">' + x.solution + "</div>" : "") +
            '<div class="meta">' + (x.source ? "出處：" + esc(x.source) : "") +
            (repoOk() ? '　<a href="' + esc(reportUrl("臨時出題 " + x.id)) + '" target="_blank" rel="noopener">這題有問題？回報</a>' : "") + "</div>";
        });
        document.getElementById("quiz-score").textContent = "答對 " + right + " / " + picked.length + " 題";
        typeset(out);
      };
      typeset(out);
    }).catch(function () {
      out.innerHTML = '<p class="empty">題庫題目還沒放上網站，之後會由每日上架自動更新。</p>';
    });
  }

  /* ---------- 其他標籤 ---------- */
  function pageBooks() {
    var b = S.books || [];
    return "<h1>升學用書</h1><p class=\"lead\">自編的升學用書。想購買請透過「聯絡我們」。</p>" + (b.length ? b.map(function (x) {
      return '<div class="card book" style="margin-bottom:14px">' +
        (x.cover ? '<img src="' + esc(x.cover) + '" alt="' + esc(x.title) + ' 封面">' : '<div class="cover-ph">封面</div>') +
        "<div><h3 style=\"margin-top:0\">" + esc(x.title) + '</h3><div class="sub">' + esc(x.target || "") + "</div><p>" + esc(x.intro || "") + '</p><div class="actions">' +
        (x.preview ? '<a class="btn" href="' + esc(x.preview) + '" target="_blank" rel="noopener">目錄試閱</a>' : "") +
        '<a class="btn solid" href="#/contact">想購買請聯絡我們</a></div></div></div>';
    }).join("") : '<p class="empty">升學用書介紹準備中。</p>');
  }
  function list(arr) { return arr && arr.length ? "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : '<p class="sub">（待補）</p>'; }
  function pageTeachers() {
    var t = S.teachers || [];
    return "<h1>師資介紹</h1>" + (t.length ? t.map(function (x) {
      return '<div class="card teacher" style="margin-bottom:14px">' +
        (x.photo ? '<img src="' + esc(x.photo) + '" alt="' + esc(x.name) + '">' : '<div class="photo-ph">照片</div>') +
        "<div><h3 style=\"margin-top:0\">" + esc(x.name) + ' <span class="sub">' + esc(x.title || "") + "</span></h3>" +
        "<strong>學經歷</strong>" + list(x.background) + "<strong>教學專長</strong>" + list(x.specialties) + "<strong>授課科目</strong>" + list(x.subjects) +
        (x.youtube ? '<a class="btn" href="' + esc(x.youtube) + '" target="_blank" rel="noopener">YouTube 頻道</a>' : "") + "</div></div>";
    }).join("") : '<p class="empty">師資介紹準備中。</p>');
  }
  function pageContact() {
    var c = S.contact || {};
    var rows = [["Email", c.email && '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>"],
      ["YouTube", c.youtube && '<a href="' + esc(c.youtube) + '" target="_blank" rel="noopener">頻道連結</a>'],
      ["LINE", c.line && esc(c.line)], ["電話", c.phone && esc(c.phone)], ["地址", c.address && esc(c.address)]]
      .filter(function (r) { return r[1]; });
    return '<h1>聯絡我們</h1><div class="card contact">' +
      (rows.length ? "<dl>" + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("") + "</dl>" : '<p class="sub">聯絡方式即將公布。</p>') +
      "</div><h2>回報問題</h2><p>發現考卷缺頁、檔案打不開、公式或圖有錯，可以在每份資料旁按「回報」，或用下面的按鈕回報整個網站的問題。</p>" +
      (repoOk() ? '<a class="btn solid" href="' + esc(reportUrl()) + '" target="_blank" rel="noopener">回報網站問題</a><p class="sub">回報表單在 GitHub 上，需要登入 GitHub 帳號。</p>' : "");
  }
  function pageSearch(q) {
    var term = (q.q || "").trim().toLowerCase();
    var res = !term ? [] : ITEMS.filter(function (it) {
      var hay = [it.title, examLabel(it.exam), (it.chapters || []).map(chName).join(" "), it.ext || ""].join(" ").toLowerCase();
      return term.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    }).sort(byDateDesc);
    return "<h1>搜尋：" + esc(q.q || "") + "</h1>" + itemList(res, term ? "找不到符合的資料。" : "請輸入關鍵字。");
  }
  function pageQuizOff() { return crumbs([["學習資源", "#/resources"], ["臨時出題"]]) + '<h1>臨時出題</h1><p class="empty">臨時出題功能暫停中。</p><p><a class="btn" href="#/resources">回學習資源</a></p>'; }
  function pageNotFound() { return '<h1>找不到這一頁</h1><p><a href="#/">回首頁</a></p>'; }

  /* ---------- router ---------- */
  function parse() {
    var h = location.hash.replace(/^#\/?/, "");
    var qi = h.indexOf("?"), q = {};
    if (qi >= 0) {
      h.slice(qi + 1).split("&").forEach(function (p) { var kv = p.split("="); if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ""); });
      h = h.slice(0, qi);
    }
    return { parts: h.split("/").filter(Boolean).map(decodeURIComponent), q: q };
  }
  function render() {
    var r = parse(), p = r.parts, html, tab = p[0] || "home";
    if (!p.length) html = pageHome();
    else if (p[0] === "courses") html = p.length === 1 ? pageCourses() : p.length === 2 ? pageCourse(p[1]) : pageChapter(p[1], p[2]);
    else if (p[0] === "resources") {
      html = !p[1] ? pageResources() : p[1] === "exams" ? pageExams(r.q) : p[1] === "mock" ? pageMock(r.q) : p[1] === "quiz" ? (QUIZ ? pageQuiz(r.q) : pageQuizOff()) : pageNotFound();
    }
    else if (p[0] === "books") html = pageBooks();
    else if (p[0] === "teachers") html = pageTeachers();
    else if (p[0] === "contact") html = pageContact();
    else if (p[0] === "search") html = pageSearch(r.q);
    else html = pageNotFound();
    app.innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll("#tabs a"), function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === tab); });
    var f = document.getElementById("ch-filter");
    if (f) f.addEventListener("change", function () {
      var cur = parse(); cur.q.ch = f.value;
      location.hash = "#/" + cur.parts.join("/") + "?" + Object.keys(cur.q).filter(function (k) { return cur.q[k]; }).map(function (k) { return enc(k) + "=" + enc(cur.q[k]); }).join("&");
    });
    document.title = (p.length ? (document.querySelector("#app h1") || {}).textContent + "｜" : "") + (S.name || "Howard物理學習平台");
    if (window.SiteViews) window.SiteViews.fill(app);   // 點閱次數（stats.js）
    window.scrollTo(0, 0);
  }

  document.getElementById("search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    location.hash = "#/search?q=" + enc(document.getElementById("search-input").value);
  });
  if (S.name) { document.querySelector(".brand").textContent = S.name; document.getElementById("footer-name").textContent = "© " + S.name; }
  if (repoOk()) { var fr = document.getElementById("footer-report"); fr.href = reportUrl(); fr.target = "_blank"; fr.rel = "noopener"; }
  window.addEventListener("hashchange", render);
  render();
})();
