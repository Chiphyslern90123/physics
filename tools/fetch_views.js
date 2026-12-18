/* 從 Google Analytics 抓點閱次數 → data/views.json（給網站顯示用）
   由 GitHub 排程（.github/workflows/views.yml）每 6 小時執行。不需要另外安裝套件。

   需要兩個 GitHub Secrets：
     GA_PROPERTY_ID  Google Analytics 資源 ID（一串數字，不是 G- 開頭的評估 ID）
     GA_SA_KEY       Google Cloud 服務帳戶的 JSON 金鑰（整份貼上）
   沒設定就什麼都不做（不會出錯）。

   計算方式：
     - 每份資料的點閱次數＝它的題目／講義 PDF＋詳解 PDF 被點開的次數。
     - 網站點閱次數＝網站各頁面的瀏覽次數（不含點開 PDF）。
     - 從 START 那天開始累計。 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const START = "2026-12-01";
const root = path.join(__dirname, "..");
const out = path.join(root, "data", "views.json");

const propertyId = (process.env.GA_PROPERTY_ID || "").trim();
const keyJson = process.env.GA_SA_KEY || "";
if (!propertyId || !keyJson) {
  console.log("還沒設定 GA_PROPERTY_ID／GA_SA_KEY，略過。");
  process.exit(0);
}

function b64url(x) { return Buffer.from(x).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }

async function accessToken(key) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600
  }));
  const sig = crypto.createSign("RSA-SHA256").update(head + "." + claim).sign(key.private_key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + head + "." + claim + "." + b64url(sig)
  });
  const d = await res.json();
  if (!d.access_token) throw new Error("取得 Google 授權失敗：" + JSON.stringify(d));
  return d.access_token;
}

async function report(token) {
  const rows = [];
  let offset = 0;
  for (;;) {
    const res = await fetch("https://analyticsdata.googleapis.com/v1beta/properties/" + propertyId + ":runReport", {
      method: "POST",
      headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({
        dateRanges: [{ startDate: START, endDate: "today" }],
        dimensions: [{ name: "pagePath" }],
        metrics: [{ name: "screenPageViews" }],
        limit: 10000, offset
      })
    });
    const d = await res.json();
    if (d.error) throw new Error("Google Analytics 回應錯誤：" + d.error.message);
    (d.rows || []).forEach((r) => rows.push([r.dimensionValues[0].value, +r.metricValues[0].value]));
    offset += 10000;
    if (!d.rowCount || offset >= d.rowCount) break;
  }
  return rows;
}

(async () => {
  const key = JSON.parse(keyJson);
  const rows = await report(await accessToken(key));

  // 網址 → 網站內的相對路徑（/physics/files/a.pdf → files/a.pdf）
  const rel = (p) => { try { p = decodeURIComponent(p); } catch (e) { /* 保留原樣 */ } return p.replace(/^.*?\/physics\//, "").replace(/^\//, ""); };
  const fileViews = {};
  let site = 0;
  rows.forEach(([p, n]) => {
    const r = rel(p);
    if (/\.pdf$/i.test(r)) fileViews[r] = (fileViews[r] || 0) + n;
    else site += n;
  });

  // 資料 id → 點閱次數（題目＋詳解）
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "content.js"), "utf8"), ctx);
  const items = {};
  (ctx.window.SITE.items || []).forEach((it) => {
    const n = [it.file, it.answer].filter(Boolean).reduce((s, f) => s + (fileViews[f.replace(/^\.?\//, "")] || 0), 0);
    if (n) items[it.id] = n;
  });

  const data = { updated: new Date().toISOString(), since: START, site, items, files: fileViews };
  const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null;
  const same = old && JSON.stringify({ ...old, updated: 0 }) === JSON.stringify({ ...data, updated: 0 });
  if (same) { console.log("點閱次數沒有變化。"); return; }
  fs.writeFileSync(out, JSON.stringify(data, null, 1) + "\n");
  console.log("網站點閱 " + site + " 次；有點閱的資料 " + Object.keys(items).length + " 份。");
})().catch((e) => { console.error(e.message); process.exit(1); });
