// 網站自動檢查：node tools/check.js
// 檢查 content.js 能不能讀、欄位對不對、列出的檔案在不在、PDF 是否完整。
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const errors = [];
const warns = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);

let SITE;
try {
  const code = fs.readFileSync(path.join(root, "content.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox, { filename: "content.js" });
  SITE = sandbox.window.SITE;
  if (!SITE) throw new Error("content.js 裡找不到 window.SITE");
} catch (e) {
  console.log("✗ content.js 讀不到（多半是少了逗號、引號或括號）：" + e.message);
  process.exit(1);
}

if (!/^[\w.-]+\/[\w.-]+$/.test(SITE.repo || "")) err(`repo 格式要寫成 "帳號/倉庫名稱"，現在是 "${SITE.repo || ""}"`);

const basic = Object.keys(SITE.basicChapters || {});
const elective = Object.keys(SITE.chapters || {});
const validCh = new Set([...basic, ...elective]);
const types = new Set(["handout", "video", "practice", "test", "exam", "mock"]);
const seen = new Set();
const listed = new Set();

function checkFile(p, where) {
  if (!p) return;
  if (/^https?:\/\//.test(p)) return;
  listed.add(p.replace(/\\/g, "/"));
  const full = path.join(root, p);
  if (!fs.existsSync(full)) { err(`${where}：找不到檔案 ${p}`); return; }
  if (/\.pdf$/i.test(p)) {
    const buf = fs.readFileSync(full);
    if (buf.length < 1000 || buf.slice(0, 5).toString() !== "%PDF-") err(`${where}：${p} 不是完整的 PDF`);
    else if (!buf.slice(-2048).toString("latin1").includes("%%EOF")) err(`${where}：${p} 可能上傳不完整（檔尾缺少 %%EOF）`);
  }
}

(SITE.items || []).forEach((it, i) => {
  const where = `第 ${i + 1} 筆「${it.title || "（沒有標題）"}」`;
  if (!it.id) err(`${where}：缺少 id`);
  else if (seen.has(it.id)) err(`${where}：id "${it.id}" 重複`);
  else seen.add(it.id);
  if (!types.has(it.type)) err(`${where}：type "${it.type}" 不對，要是 ${[...types].join("、")} 其中之一`);
  if (!it.title) err(`${where}：缺少 title`);
  if (it.date && !/^\d{4}-\d{2}-\d{2}$/.test(it.date)) err(`${where}：date 要寫成 YYYY-MM-DD`);
  (it.chapters || []).forEach((c) => { if (!validCh.has(c)) err(`${where}：章節 "${c}" 不存在`); });
  if (it.type !== "video" && !it.file) err(`${where}：缺少 file`);
  if (it.type === "video" && !it.youtube) err(`${where}：影片缺少 youtube 代碼`);
  if ((it.type === "exam" || it.type === "practice") && it.file && !it.answer) warn(`${where}：沒有詳解`);
  if (it.type === "exam" && !(it.exam && ["段考", "學測", "分科"].includes(it.exam.kind))) err(`${where}：考卷要有 exam.kind（段考、學測或分科）`);
  if (it.type === "mock" && !(it.mock && ["學測", "分科"].includes(it.mock.kind))) err(`${where}：模考要有 mock.kind（學測或分科）`);
  if (it.hidden) {
    // 隱藏中的資料：檔案可以還沒上傳，有上傳就照樣檢查
    [it.file, it.answer].forEach((p) => {
      if (p && !/^https?:\/\//.test(p) && !fs.existsSync(path.join(root, p))) { listed.add(p); warn(`${where}（隱藏中）：檔案 ${p} 還沒上傳`); }
      else checkFile(p, where);
    });
  } else {
    checkFile(it.file, where);
    checkFile(it.answer, where);
  }
});
(SITE.books || []).forEach((b, i) => { checkFile(b.cover, `升學用書第 ${i + 1} 本`); checkFile(b.preview, `升學用書第 ${i + 1} 本`); });
(SITE.teachers || []).forEach((t, i) => checkFile(t.photo, `師資第 ${i + 1} 位`));

// files/ 裡多出來、沒列在 content.js 的檔案
const filesDir = path.join(root, "files");
if (fs.existsSync(filesDir)) {
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const full = path.join(d, f);
      if (fs.statSync(full).isDirectory()) walk(full);
      else {
        const rel = path.relative(root, full).replace(/\\/g, "/");
        if (!listed.has(rel)) warn(`files 裡的 ${rel} 沒有列在 content.js`);
      }
    }
  })(filesDir);
}

// 點閱次數設定
if (SITE.analytics && SITE.analytics.ga4 && !/^G-[A-Z0-9]+$/.test(SITE.analytics.ga4)) err(`content.js 的 analytics.ga4 要是 G- 開頭的評估 ID（目前是 "${SITE.analytics.ga4}"）`);

// 題目檔
const qf = SITE.questionsFile || "data/questions.json";
if (fs.existsSync(path.join(root, qf))) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(root, qf), "utf8"));
    const qs = Array.isArray(d) ? d : d.questions || [];
    qs.forEach((q, i) => {
      const w = `${qf} 第 ${i + 1} 題`;
      if (!q.stem) err(`${w}：缺少題目`);
      const imgs = [].concat(q.images || [], q.groupImages || [], (q.optionImages || []).filter(Boolean), q.image ? [q.image] : []);
      // 選項畫在圖裡的題目：沒有文字選項，但要有圖和選項數
      if (!(Array.isArray(q.options) && q.options.length >= 2) && !(q.optionCount >= 2 && (imgs.length || /<table/.test(q.stem || "")))) err(`${w}：選項不足`);
      imgs.forEach((u) => { if (!fs.existsSync(path.join(root, u))) err(`${w}：找不到附圖 ${u}`); });
      if (/Claude|核對紀錄|獨立推算|獨立重算|⚠/.test(JSON.stringify(q))) err(`${w}：含有內部註記，不能公開`);
      if (!q.answer || !q.answer.length) err(`${w}：缺少答案`);
      (q.chapters || [q.chapter]).filter(Boolean).forEach((c) => { if (!validCh.has(c)) err(`${w}：章節 "${c}" 不存在`); });
    });
  } catch (e) { err(`${qf} 不是正確的 JSON：${e.message}`); }
}

// 內部紀錄不能公開
if (fs.existsSync(path.join(root, "工作日誌"))) err("網站資料夾裡有「工作日誌」，這是內部紀錄，不能上傳");

warns.forEach((m) => console.log("△ " + m));
errors.forEach((m) => console.log("✗ " + m));
console.log(errors.length ? `\n共 ${errors.length} 個錯誤，請修正後再上傳。` : `\n✓ 檢查通過（${(SITE.items || []).length} 份資料${warns.length ? `，${warns.length} 個提醒` : ""}）`);
process.exit(errors.length ? 1 : 0);
