/* 臨時出題 → Word（.docx）
   在瀏覽器裡直接組出 Word 檔：公式轉成 Word 方程式（可直接點開編輯），附圖嵌入，選項用全形字母（Ａ）。
   需要：KaTeX（把 LaTeX 轉成 MathML）、JSZip（打包 .docx；按下按鈕時才載入）。 */
(function () {
  "use strict";

  var FW = { A: "Ａ", B: "Ｂ", C: "Ｃ", D: "Ｄ", E: "Ｅ", F: "Ｆ", G: "Ｇ", H: "Ｈ", I: "Ｉ", J: "Ｊ" };
  var PAPER = {   // 單位 twip（1 cm = 567）；邊界照段考整理檔：上下 900、左右 720
    A4: { w: 11906, h: 16838, mv: 900, mh: 720 },
    B4: { w: 14570, h: 20636, mv: 900, mh: 720 }
  };
  // 附圖尺寸照段考整理檔：小圖靠右浮動（高 ≤ 3.6 cm、寬 ≤ 7.6 cm）；扁長圖置中（寬 ≤ 11 cm、高 ≤ 4.5 cm）
  var IMG_DPI = 300, WIDE_RATIO = 2.0;
  var FLOAT_MAX = { w: 7.6, h: 3.6 }, INLINE_MAX = { w: 11, h: 4.5 }, SOL_MAX = { w: 9, h: 3.6 }, OPT_MAX = { w: 3, h: 2.6 };

  function x(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /* ---------------- MathML（KaTeX 輸出）→ Word 方程式（OMML） ---------------- */
  var SKIP_CHARS = /[⁡⁢⁣​]/g;
  function mr(text, plain, normalText) {
    text = text.replace(SKIP_CHARS, "");
    if (!text) return "";
    var rpr = normalText ? "<m:rPr><m:nor/></m:rPr>" : (plain ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : "");
    return "<m:r>" + rpr + '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:eastAsia="微軟正黑體"/></w:rPr><m:t xml:space="preserve">' + x(text) + "</m:t></m:r>";
  }
  function kids(n) { return Array.prototype.filter.call(n.childNodes, function (c) { return c.nodeType === 1; }); }
  function all(n) { return kids(n).map(om).join(""); }
  function e(n) { return "<m:e>" + (n ? om(n) : "") + "</m:e>"; }
  var ACCENT = { "⃗": "⃗", "→": "⃗", "^": "̂", "ˆ": "̂", "‾": "̅", "¯": "̅", "ˉ": "̅", "˙": "̇", "~": "̃", "˜": "̃" };
  function om(n) {
    var tag = n.localName, c = kids(n), t = n.textContent;
    switch (tag) {
      case "math": case "mrow": case "mstyle": case "mpadded": case "menclose": case "mfenced":
        return all(n);
      case "semantics":
        return c.length ? om(c[0]) : "";
      case "annotation": case "annotation-xml": case "mphantom":
        return "";
      case "mi":
        return mr(t, n.getAttribute("mathvariant") === "normal" || t.length > 1);
      case "mn": case "mo":
        return mr(t, true);
      case "mtext": case "ms":
        return mr(t, false, true);
      case "mspace":
        return mr(" ", true);
      case "mfrac":
        var noBar = /^0/.test(n.getAttribute("linethickness") || "");
        var frac = "<m:f>" + (noBar ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : "") + "<m:num>" + om(c[0]) + "</m:num><m:den>" + om(c[1]) + "</m:den></m:f>";
        return frac.replace(/<w:rPr><w:rFonts([^>]*)\/><\/w:rPr>/g, '<w:rPr><w:rFonts$1/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>');   // 分式 14 pt
      case "msqrt":
        return '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>' + all(n) + "</m:e></m:rad>";
      case "mroot":
        return "<m:rad><m:deg>" + om(c[1]) + "</m:deg>" + e(c[0]) + "</m:rad>";
      case "msub":
        return "<m:sSub>" + e(c[0]) + "<m:sub>" + om(c[1]) + "</m:sub></m:sSub>";
      case "msup":
        return "<m:sSup>" + e(c[0]) + "<m:sup>" + om(c[1]) + "</m:sup></m:sSup>";
      case "msubsup":
        return "<m:sSubSup>" + e(c[0]) + "<m:sub>" + om(c[1]) + "</m:sub><m:sup>" + om(c[2]) + "</m:sup></m:sSubSup>";
      case "mover":
        var ch = (c[1] && c[1].textContent || "").trim();
        if (ACCENT[ch] && (n.getAttribute("accent") === "true" || ch.length === 1)) {
          return '<m:acc><m:accPr><m:chr m:val="' + ACCENT[ch] + '"/></m:accPr>' + e(c[0]) + "</m:acc>";
        }
        return "<m:limUpp>" + e(c[0]) + "<m:lim>" + om(c[1]) + "</m:lim></m:limUpp>";
      case "munder":
        return "<m:limLow>" + e(c[0]) + "<m:lim>" + om(c[1]) + "</m:lim></m:limLow>";
      case "munderover":
        var op = (c[0] && c[0].textContent || "").trim();
        if (/^[∑∏∫∮⋃⋂]$/.test(op)) {
          return '<m:nary><m:naryPr><m:chr m:val="' + op + '"/></m:naryPr><m:sub>' + om(c[1]) + "</m:sub><m:sup>" + om(c[2]) + "</m:sup><m:e/></m:nary>";
        }
        return "<m:limUpp><m:e><m:limLow>" + e(c[0]) + "<m:lim>" + om(c[1]) + "</m:lim></m:limLow></m:e><m:lim>" + om(c[2]) + "</m:lim></m:limUpp>";
      case "mtable":
        return "<m:m>" + c.map(function (row) {
          return "<m:mr>" + kids(row).map(function (cell) { return "<m:e>" + all(cell) + "</m:e>"; }).join("") + "</m:mr>";
        }).join("") + "</m:m>";
      default:
        return c.length ? all(n) : mr(t, true);
    }
  }
  // 連續的正體字（例如單位 cm/s）併成一段，在 Word 裡比較好改
  function mergePlain(xml) {
    var prev;
    do {
      prev = xml;
      xml = xml.replace(/(<m:r><m:rPr><m:sty m:val="p"\/><\/m:rPr><w:rPr>.*?<\/w:rPr><m:t xml:space="preserve">)([^<]*)<\/m:t><\/m:r><m:r><m:rPr><m:sty m:val="p"\/><\/m:rPr><w:rPr>.*?<\/w:rPr><m:t xml:space="preserve">([^<]*)<\/m:t><\/m:r>/, function (_, head, t1, t2) {
        return /^[A-Za-z\/·°%]+$/.test(t1 + t2) ? head + t1 + t2 + "</m:t></m:r>" : _;
      });
    } while (xml !== prev);
    return xml;
  }
  function texToOmml(tex) {
    var html;
    try { html = window.katex.renderToString(tex, { output: "mathml", throwOnError: true }); }
    catch (err) { return null; }
    var doc = new DOMParser().parseFromString(html, "text/html");
    var m = doc.querySelector("math");
    return m ? "<m:oMath>" + mergePlain(om(m)) + "</m:oMath>" : null;
  }

  /* ---------------- HTML（題目、解析）→ Word 段落內容 ---------------- */
  function wr(text, fmt) {
    if (!text) return "";
    fmt = fmt || {};
    var rpr = (fmt.b ? "<w:b/>" : "") + (fmt.color ? '<w:color w:val="' + fmt.color + '"/>' : "") + (fmt.u ? '<w:u w:val="single"/>' : "") + (fmt.sz ? '<w:sz w:val="' + fmt.sz + '"/><w:szCs w:val="' + fmt.sz + '"/>' : "");
    return "<w:r>" + (rpr ? "<w:rPr>" + rpr + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + x(text) + "</w:t></w:r>";
  }
  // 一段文字（可能含 $…$）→ runs
  function textRuns(s, fmt) {
    var out = "", re = /\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g, last = 0, m;
    while ((m = re.exec(s))) {
      out += wr(s.slice(last, m.index), fmt);
      var tex = m[1] || m[2], o = texToOmml(tex);
      out += o || wr(m[0], fmt);
      last = re.lastIndex;
    }
    return out + wr(s.slice(last), fmt);
  }
  // 行內節點 → runs；遇到 <img> 收進 imgs（之後各自成一段置中）
  function inlineRuns(node, fmt, imgs) {
    var out = "";
    Array.prototype.forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) { out += textRuns(c.nodeValue, fmt); return; }
      if (c.nodeType !== 1) return;
      var tag = c.localName, f = { b: fmt.b, u: fmt.u };
      if (tag === "br") { out += "<w:r><w:br/></w:r>"; return; }
      if (tag === "img") { imgs.push(c.getAttribute("src")); return; }
      if (tag === "strong" || tag === "b") f.b = true;
      if (tag === "u") f.u = true;
      out += inlineRuns(c, f, imgs);
    });
    return out;
  }
  // HTML 片段 → 多個段落的 runs 清單（[{runs, imgs}]）
  function htmlBlocks(html) {
    var doc = new DOMParser().parseFromString("<div>" + (html || "") + "</div>", "text/html");
    var root = doc.body.firstChild, blocks = [];
    var loose = { runs: "", imgs: [] };
    Array.prototype.forEach.call(root.childNodes, function (c) {
      if (c.nodeType === 1 && (c.localName === "p" || c.localName === "div")) {
        if (loose.runs || loose.imgs.length) { blocks.push(loose); loose = { runs: "", imgs: [] }; }
        var b = { runs: "", imgs: [] };
        b.runs = inlineRuns(c, {}, b.imgs);
        blocks.push(b);
      } else if (c.nodeType === 1 && c.localName === "table") {
        // 表格：每格各自轉成文字（含公式）
        if (loose.runs || loose.imgs.length) { blocks.push(loose); loose = { runs: "", imgs: [] }; }
        var rows = Array.prototype.map.call(c.querySelectorAll("tr"), function (tr) {
          return Array.prototype.map.call(tr.children, function (td) { return { runs: inlineRuns(td, td.localName === "th" ? { b: true } : {}, []), th: td.localName === "th" }; });
        });
        blocks.push({ runs: "", imgs: [], table: rows });
      } else if (c.nodeType === 1 && c.localName === "img") {
        loose.imgs.push(c.getAttribute("src"));
      } else {
        var tmp = doc.createElement("span"); tmp.appendChild(c.cloneNode(true));
        loose.runs += inlineRuns(tmp, {}, loose.imgs);
      }
    });
    if (loose.runs || loose.imgs.length) blocks.push(loose);
    return blocks;
  }
  function plainLen(html) {
    var t = (html || "").replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "x").replace(/\$([^$]+)\$/g, function (_, tex) {
      tex = tex.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, function (_, a, b) { return a.length > b.length ? a : b; });
      return tex.replace(/\\(mathrm|text|vec|mathbf|left|right)/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_]/g, "").replace(/\\ /g, " ");
    });
    var n = 0;
    for (var i = 0; i < t.length; i++) n += t.charCodeAt(i) > 0x2e80 ? 2 : 1;
    return n;   // 半形字寬
  }

  /* ---------------- 段落與圖片 ---------------- */
  function para(runs, opt) {
    opt = opt || {};
    var ppr = "";
    if (opt.style) ppr += '<w:pStyle w:val="' + opt.style + '"/>';
    if (opt.keepNext) ppr += "<w:keepNext/>";
    if (opt.keepLines) ppr += "<w:keepLines/>";
    if (opt.pageBreak) ppr += "<w:pageBreakBefore/>";
    if (opt.num) ppr += '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>';
    if (opt.tabs && opt.tabs.length) ppr += "<w:tabs>" + opt.tabs.map(function (p) { return '<w:tab w:val="left" w:pos="' + p + '"/>'; }).join("") + "</w:tabs>";
    ppr += '<w:spacing w:before="' + (opt.before || 0) + '" w:after="' + (opt.after || 0) + '"/>';
    if (opt.hanging) ppr += '<w:ind w:left="' + opt.hanging + '" w:hanging="' + opt.hanging + '"/>';
    else if (opt.indent) ppr += '<w:ind w:left="' + opt.indent + '"/>';
    if (opt.both) ppr += '<w:jc w:val="both"/>';
    if (opt.center) ppr += '<w:jc w:val="center"/>';
    if (opt.alignTop) ppr += '<w:textAlignment w:val="top"/>';
    return "<w:p><w:pPr>" + ppr + "</w:pPr>" + (runs || "") + "</w:p>";
  }
  function tab() { return "<w:r><w:tab/></w:r>"; }

  function Builder(paperKey) {
    this.paper = PAPER[paperKey] || PAPER.B4;
    this.textW = this.paper.w - 2 * this.paper.mh;
    this.media = [];
    this.mediaBySrc = {};
    this.body = [];
    this.nextId = 1;
  }
  Builder.prototype.loadImage = function (src) {
    var self = this;
    if (self.mediaBySrc[src]) return Promise.resolve(self.mediaBySrc[src]);
    return fetch(src).then(function (r) { if (!r.ok) throw new Error("附圖讀取失敗：" + src); return r.arrayBuffer(); })
      .then(function (buf) {
        var b = new Uint8Array(buf);
        var isPng = b[0] === 0x89 && b[1] === 0x50;
        var w = 800, h = 600;
        if (isPng) { w = (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0; h = (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0; }
        var info = { rid: "rIdImg" + (self.media.length + 1), name: "image" + (self.media.length + 1) + (isPng ? ".png" : ".jpg"), data: b, w: w, h: h };
        self.media.push(info); self.mediaBySrc[src] = info;
        return info;
      });
  };
  Builder.prototype.loadAll = function (srcs) {
    var self = this;
    return Promise.all((srcs || []).map(function (s) { return self.loadImage(s); }));
  };
  function isWide(info) { return info.w / info.h >= WIDE_RATIO; }
  function fit(info, max) {
    var wcm = info.w / IMG_DPI * 2.54, hcm = info.h / IMG_DPI * 2.54;
    var k = Math.min(1, max.w / wcm, max.h / hcm);
    return { cx: Math.round(wcm * k * 360000), cy: Math.round(hcm * k * 360000) };
  }
  function graphic(info, id, sz) {
    return '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + info.name + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + info.rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + sz.cx + '" cy="' + sz.cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      "</pic:pic></a:graphicData></a:graphic>";
  }
  // 置中的嵌入圖（一段）
  Builder.prototype.inlinePara = function (info, max) {
    var sz = fit(info, max), id = this.nextId++;
    this.body.push(para("<w:r><w:drawing><wp:inline distT=\"0\" distB=\"0\" distL=\"0\" distR=\"0\"><wp:extent cx=\"" + sz.cx + "\" cy=\"" + sz.cy + "\"/>" +
      '<wp:docPr id="' + id + '" name="附圖' + id + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      graphic(info, id, sz) + "</wp:inline></w:drawing></w:r>", { center: true, keepNext: true }));
  };
  // 行內小圖（圖形選項用：五個並排一行）
  Builder.prototype.inlineRun = function (info, max) {
    var sz = fit(info, max), id = this.nextId++;
    return "<w:r><w:drawing><wp:inline distT=\"0\" distB=\"0\" distL=\"0\" distR=\"0\"><wp:extent cx=\"" + sz.cx + "\" cy=\"" + sz.cy + "\"/>" +
      '<wp:docPr id="' + id + '" name="選項圖' + id + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      graphic(info, id, sz) + "</wp:inline></w:drawing></w:r>";
  };
  // 靠右浮動、文字繞圖（放在題目那一段裡）
  Builder.prototype.floatRun = function (info) {
    var sz = fit(info, FLOAT_MAX), id = this.nextId++;
    return '<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="0" simplePos="0" relativeHeight="' + (251658240 + id) + '" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="0">' +
      '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:align>right</wp:align></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV>' +
      '<wp:extent cx="' + sz.cx + '" cy="' + sz.cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapSquare wrapText="left"/>' +
      '<wp:docPr id="' + id + '" name="附圖' + id + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      graphic(info, id, sz) + "</wp:anchor></w:drawing></w:r>";
  };
  /* 一段 HTML（題組、題幹、解析）。
     opt.num：第一段用自動題號；opt.tail：接在最後一段；opt.imgs：這題的附圖（扁長圖置中、其他靠右浮動）
     內文裡夾的圖（解析附圖）一律置中、縮小。 */
  Builder.prototype.html = function (html, opt) {
    var self = this, blocks = htmlBlocks(html);
    if (!blocks.length) blocks = [{ runs: "", imgs: [] }];
    return self.loadAll(opt.imgs).then(function (infos) {
      var floats = infos.filter(function (i) { return !isWide(i); }), wides = infos.filter(isWide);
      var chain = Promise.resolve();
      blocks.forEach(function (b, i) {
        chain = chain.then(function () {
          var runs = (i === 0 ? floats.map(function (f) { return self.floatRun(f); }).join("") : "") +
            b.runs + (i === blocks.length - 1 && opt.tail ? opt.tail : "");
          var po = { keepNext: true, keepLines: true };
          if (i === 0 && opt.num) po.num = true; else if (opt.indent) po.indent = opt.indent;
          if (opt.prefix && i === 0) runs = opt.prefix + runs;
          if (b.table) {
            if (i === 0) self.body.push(para(runs, po));   // 表格前面要有題號那一段
            self.body.push(tableXml(b.table, opt.indent || IND));
            return;
          }
          self.body.push(para(runs, po));
          return self.loadAll(b.imgs).then(function (inner) { inner.forEach(function (im) { self.inlinePara(im, opt.innerMax || SOL_MAX); }); });
        });
      });
      return chain.then(function () {
        wides.forEach(function (w) { self.inlinePara(w, INLINE_MAX); });
        // 回傳靠右浮動圖佔掉的寬度（twip），排選項時要讓開
        return floats.reduce(function (m, f) { return Math.max(m, fit(f, FLOAT_MAX).cx / 360000 * 567 + 200); }, 0);
      });
    });
  };

  // 題目裡的表格：細框線、置於選項縮排處、欄寬平均
  function tableXml(rows, indent) {
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 1);
    var b = '<w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>';
    var x = '<w:tbl><w:tblPr><w:tblInd w:w="' + indent + '" w:type="dxa"/><w:tblBorders>' + b + '</w:tblBorders><w:tblLayout w:type="autofit"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
    for (var i = 0; i < cols; i++) x += '<w:gridCol w:w="1800"/>';
    x += "</w:tblGrid>";
    rows.forEach(function (r) {
      x += "<w:tr>";
      for (var k = 0; k < cols; k++) {
        var c = r[k] || { runs: "" };
        x += '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>' + para(c.runs, { center: true }) + "</w:tc>";
      }
      x += "</w:tr>";
    });
    return x + "</w:tbl>" + para("");
  }

  /* ---------------- 組卷 ---------------- */
  var IND = 360;   // 選項縮排，和自動題號的懸掛縮排一樣（0.63 cm）
  var SECTIONS = [["單選", "壹、單一選擇題"], ["多選", "貳、多重選擇題"]];

  // 單選在前、多選在後；同一個題組排在一起
  function arrange(questions) {
    var out = [];
    SECTIONS.forEach(function (sec) {
      var list = questions.filter(function (q) { return (q.type || (q.answer && q.answer.length > 1 ? "多選" : "單選")) === sec[0]; });
      var order = [], seen = {};
      list.forEach(function (q) {
        var g = q.group || ("#" + q.id);
        if (!seen[g]) { seen[g] = []; order.push(seen[g]); }
        seen[g].push(q);
      });
      out.push({ name: sec[1], items: [].concat.apply([], order) });
    });
    var others = questions.filter(function (q) { return q.type && SECTIONS.every(function (s) { return s[0] !== q.type; }); });
    if (others.length) out.push({ name: "參、其他", items: others });
    return out.filter(function (s) { return s.items.length; });
  }

  // 選項：短的排在同一行（中間空兩個全形空白），太長的一個一行
  function optionLines(opts, availHalf) {
    var L = "ＡＢＣＤＥＦＧＨＩＪ";
    var cells = opts.map(function (o, k) { return { runs: wr("(" + L[k] + ")") + htmlBlocks(o).map(function (b) { return b.runs; }).join(""), len: plainLen(o) + 4 }; });
    var lines = [], cur = [], used = 0;
    cells.forEach(function (c) {
      var add = (cur.length ? 4 : 0) + c.len;
      if (cur.length && used + add > availHalf) { lines.push(cur); cur = []; used = 0; add = c.len; }
      cur.push(c); used += add;
    });
    if (cur.length) lines.push(cur);
    // 如果不能全部一行，而且有選項超過半行，就一個一行，比較好讀
    if (lines.length > 1 && cells.some(function (c) { return c.len * 2 > availHalf; })) lines = cells.map(function (c) { return [c]; });
    return lines.map(function (line) { return line.map(function (c) { return c.runs; }).join(wr("　　")); });
  }

  function build(questions, o) {
    var B = new Builder(o.paper);
    var sections = arrange(questions);
    var flat = [].concat.apply([], sections.map(function (s) { return s.items; }));
    var title = o.title || "臨時出卷";
    B.body.push(para(wr(title, { b: true, sz: 32 }), { center: true }));
    B.body.push(para(wr("班級：＿＿＿＿　座號：＿＿＿＿　姓名：＿＿＿＿＿＿＿＿　得分：＿＿＿＿"), { center: true, before: 60 }));
    B.body.push(para(wr("※ 若題目未另敘述，則視同可忽略空氣阻力（若題目有提到，則以該題敘述為主）；題目取自Howard物理學習平台題庫，出處標於各題題末。"), { center: true }));
    B.body.push(para(""));

    var availHalf = Math.floor((B.textW - IND) / 115);   // 11 pt 微軟正黑體（字距 +0.3 pt）半形字約 115 twip
    var chain = Promise.resolve(), no = 0, lastGroup = null;
    sections.forEach(function (sec) {
      chain = chain.then(function () {
        var a = no + 1, z = no + sec.items.length;
        B.body.push(para(wr(sec.name + "（第 " + (a === z ? a : a + "–" + z) + " 題）", { b: true, sz: 26 }), { keepNext: true, before: 120 }));
      });
      sec.items.forEach(function (q, idx) {
        chain = chain.then(function () {
          no++;
          var p = Promise.resolve();
          if (q.group && q.group !== lastGroup) {
            var j = idx; while (j + 1 < sec.items.length && sec.items[j + 1].group === q.group) j++;
            if (j > idx) B.body.push(para(wr(no + ".~" + (no + j - idx) + ". 為題組"), { keepNext: true }));
            p = B.html(q.group, { imgs: q.groupImages });
          }
          lastGroup = q.group || null;
          return p.then(function () {
            var src = q.source ? wr(" ") + wr("【" + q.source + "】", { b: true, color: "1F4E79" }) : "";   // 出處標籤：粗體深藍，同段考整理檔
            return B.html(q.stem, { num: true, indent: IND, tail: src, imgs: q.images || (q.image ? [q.image] : []) });
          }).then(function (floatTw) {
            var oimgs = (q.optionImages || []).filter(Boolean);
            if (oimgs.length) {
              // 圖形選項：選項字母用文字，五個並排一行（每張 ≤ 3 × 2.6 cm）
              return B.loadAll(q.optionImages.map(function (u) { return u || null; }).filter(Boolean)).then(function () {
                var runs = q.optionImages.map(function (u, k) {
                  var txt = (q.options && q.options[k]) ? htmlBlocks(q.options[k]).map(function (b) { return b.runs; }).join("") : "";
                  return (k ? wr("　") : "") + wr("(" + FW["ABCDEFGHIJ"[k]] + ")") + (u ? B.inlineRun(B.mediaBySrc[u], OPT_MAX) : "") + txt;
                }).join("");
                B.body.push(para(runs, { indent: IND, alignTop: true }));
                B.body.push(para(""));
              });
            }
            var opts = q.options && q.options.length ? q.options : null;
            var lines = opts ? optionLines(opts, availHalf - Math.ceil((floatTw || 0) / 115)) : [wr(/<table/.test(q.stem || "") ? "（選項見上表）" : "（選項見上圖）")];
            if (q.unit) lines[lines.length - 1] += wr("　　(") + htmlBlocks(q.unit).map(function (b) { return b.runs; }).join("") + wr(")");
            lines.forEach(function (runs, k) { B.body.push(para(runs, { indent: IND, keepNext: k < lines.length - 1 })); });
            B.body.push(para(""));   // 題間空行
          });
        });
      });
    });

    return chain.then(function () {
      if (o.answers === "none") return;
      B.body.push(para(wr(o.answers === "full" ? "答案與解析" : "答案", { b: true, sz: 28 }), { pageBreak: true, center: true, after: 160 }));
      var letters = function (q) { return (q.answerAlts || [[].concat(q.answer || []).join("")]).map(function (g) { return g.split("").map(function (a) { return "(" + (FW[a] || a) + ")"; }).join(""); }).join("或"); };
      if (o.answers === "brief") {
        var row = "", stops = [], colW = Math.floor(B.textW / 5);
        for (var s = 1; s < 5; s++) stops.push(s * colW);
        flat.forEach(function (q, i) {
          row += (i % 5 ? tab() : "") + wr((i + 1) + ". " + letters(q));
          if (i % 5 === 4 || i === flat.length - 1) { B.body.push(para(row, { tabs: stops, after: 60 })); row = ""; }
        });
        return;
      }
      var c2 = Promise.resolve();
      flat.forEach(function (q, i) {
        c2 = c2.then(function () {
          B.body.push(para(wr((i + 1) + ".　答案 " + letters(q), { b: true }), { keepNext: true, before: 120 }));
          return B.html(q.solution || "", { indent: IND });
        });
      });
      return c2;
    }).then(function () { return pack(B); });
  }

  /* ---------------- 打包 .docx ---------------- */
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  function pack(B) {
    var p = B.paper;
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + B.body.join("") +
      '<w:sectPr><w:pgSz w:w="' + p.w + '" w:h="' + p.h + '"/><w:pgMar w:top="' + p.mv + '" w:right="' + p.mh + '" w:bottom="' + p.mv + '" w:left="' + p.mh + '" w:header="720" w:footer="500" w:gutter="0"/>' +
      '<w:pgNumType w:start="1"/><w:footerReference w:type="default" r:id="rIdFooter"/></w:sectPr></w:body></w:document>';
    // footerReference 必須在 pgSz 前面
    doc = doc.replace(/<w:sectPr>(.*?)<w:footerReference w:type="default" r:id="rIdFooter"\/>/, '<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/>$1');
    // 樣式照段考整理檔：微軟正黑體 11 pt、字距 +0.3 pt、段後 0
    var FONT_YH = 'w:ascii="微軟正黑體" w:eastAsia="微軟正黑體" w:hAnsi="微軟正黑體" w:cs="微軟正黑體"';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts ' + FONT_YH + '/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:eastAsia="zh-TW"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="0"/></w:pPr><w:rPr><w:rFonts ' + FONT_YH + '/><w:spacing w:val="6"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:sz w:val="18"/></w:rPr></w:style></w:styles>';
    // 題號：Word 自動編號「1.」，粗體微軟正黑體，懸掛縮排 360
    var numbering = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/>' +
      '<w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr><w:rPr><w:rFonts ' + FONT_YH + '/><w:b/></w:rPr></w:lvl></w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>';
    var footer = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr>' +
      '<w:r><w:t xml:space="preserve">第 </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r><w:r><w:t xml:space="preserve"> 頁</w:t></w:r></w:p></w:ftr>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' +
      '<Relationship Id="rIdNumbering" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
      B.media.map(function (m) { return '<Relationship Id="' + m.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + m.name + '"/>'; }).join("") +
      "</Relationships>";
    var types = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
    var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      "<dc:title>臨時出卷</dc:title><dc:creator>Howard物理學習平台</dc:creator></cp:coreProperties>";
    var rootRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
    var z = new window.JSZip();
    z.file("[Content_Types].xml", types);
    z.file("_rels/.rels", rootRels);
    z.file("docProps/core.xml", core);
    z.file("word/document.xml", doc);
    z.file("word/styles.xml", styles);
    z.file("word/footer1.xml", footer);
    z.file("word/numbering.xml", numbering);
    z.file("word/_rels/document.xml.rels", rels);
    B.media.forEach(function (m) { z.file("word/media/" + m.name, m.data); });
    return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" });
  }

  function loadZip() {
    if (window.JSZip) return Promise.resolve();
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "assets/jszip.min.js"; s.onload = ok; s.onerror = function () { bad(new Error("JSZip 載入失敗")); };
      document.head.appendChild(s);
    });
  }

  window.QuizWord = {
    build: function (questions, opts) { return loadZip().then(function () { return build(questions, opts || {}); }); },
    download: function (questions, opts) {
      return this.build(questions, opts).then(function (blob) {
        var d = new Date(), pad = function (n) { return (n < 10 ? "0" : "") + n; };
        var name = "臨時出卷_" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "_" + pad(d.getHours()) + pad(d.getMinutes()) + ".docx";
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        return name;
      });
    }
  };
})();
