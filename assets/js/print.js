/* ==========================================================================
   print.js：作品集 PDF 彙整頁
   --------------------------------------------------------------------------
   做法：開啟 /print/ 時，用 fetch 讀取「目前線上的」各作品頁，取出 <main>，
   清掉互動元件（導覽列、demo、影片、3D 模型、待補提示），換成靜態內容，
   再加上封面與目錄，排成一份可直接用瀏覽器「列印 → 另存為 PDF」的文件。
   所以網站內容更新後，重新開啟 /print/ 就是最新版，不必另外維護 PDF 版內容。

   要新增／調整作品：改下面的 WORKS。
   要調整版面（邊界、間距、字級…）：改 assets/css/tokens.css 最下面的 --print-* 變數，
   或直接用頁面上方的面板暫時調整（會記在這台瀏覽器）。
   ========================================================================== */

// ---------- 1. 作品清單（順序 = PDF 順序） ----------
const WORKS = [
  {
    key: "gymsuite",
    url: "/work/gymsuite/",
    toc: [{ name: "GymSuite", desc: "整合運動紀錄與表現分析的 App 套件。" }],
    drop: ["#demo"],                       // 要整段拿掉的區塊（CSS 選擇器）：線上 demo 在紙上沒有意義
  },
  {
    key: "priorities",
    url: "/work/priorities/",
    drop: ["#demo"],
    // 目錄：主頁一列；Focus 是同一頁裡的段落，另列一列（anchor＝要量頁碼的元素，清理 id 前先標記）
    toc: [
      { name: "Priorities", desc: "把一天要做的事，整理成可以依序執行的優先順序。" },
      { name: "Priorities Focus", desc: "把進度放在桌上。", anchor: "#focus h2", sub: true },
    ],
    // 3D 模型：以目前的 .glb 即時截圖（失敗時用 fallback 圖），標註改成文字清單
    modelFallback: "/assets/images/priorities-focus/form-sketch.webp",
  },
  {
    key: "yigouxue",
    url: "/work/yigouxue/",
    toc: [{ name: "衣構學", desc: "歷史服飾的剖析圖鑑" }],
    titleZh: "衣構學",                      // 內頁標題的英文副標前加上中文名（網頁版不動）
    booklet: { base: "/assets/images/yigouxue/booklet/", ext: "webp" },   // 翻頁讀本 → 縮圖總覽（頁數取自頁面文字「共 N 頁」）
  },
  {
    key: "about",
    url: "/about/",
    toc: [{ name: "關於我", desc: "" }],
    optional: true,                        // 預設不勾選，可在面板勾選加入
    drop: ["#podcast"],
  },
];

// 封面文字（作者名固定；一句話介紹取自首頁）
const AUTHOR = "陳昱任 Ruby Chen";

// ---------- 2. 調整面板的欄位（變數名都在 tokens.css） ----------
const CONTROLS = [
  { group: "紙張與邊界", items: [
    { v: "--print-page-size", label: "紙張", type: "select", options: [["A4 landscape", "A4 橫式"], ["A4 portrait", "A4 直式"], ["A3 landscape", "A3 橫式"], ["A3 portrait", "A3 直式"]] },
    { v: "--print-margin-top", label: "上邊界 (mm)", unit: "mm", min: 0, max: 60, step: 1 },
    { v: "--print-margin-right", label: "右邊界 (mm)", unit: "mm", min: 0, max: 60, step: 1 },
    { v: "--print-margin-bottom", label: "下邊界 (mm)", unit: "mm", min: 0, max: 60, step: 1 },
    { v: "--print-margin-left", label: "左邊界 (mm)", unit: "mm", min: 0, max: 60, step: 1 },
  ]},
  { group: "字級（全部文字）", items: [
    { v: "--print-fs-scale", label: "整體倍率（全部同比例）", unit: "", min: 0.6, max: 1.6, step: 0.05 },
    { v: "--print-font-size", label: "內文 (pt)", unit: "pt", min: 7, max: 16, step: 0.5 },
    { v: "--print-fs-md", label: "卡片內文／按鈕 (pt)", unit: "pt", min: 6, max: 16, step: 0.5 },
    { v: "--print-fs-sm", label: "備註／架構格 (pt)", unit: "pt", min: 6, max: 16, step: 0.5 },
    { v: "--print-fs-xs", label: "圖說／流程小字 (pt)", unit: "pt", min: 6, max: 16, step: 0.5 },
    { v: "--print-fs-2xs", label: "英文小標／標籤 (pt)", unit: "pt", min: 5, max: 14, step: 0.5 },
    { v: "--print-fs-lead", label: "導言 (pt)", unit: "pt", min: 8, max: 24, step: 0.5 },
    { v: "--print-fs-h3", label: "小標 h3 (pt)", unit: "pt", min: 8, max: 28, step: 0.5 },
    { v: "--print-fs-h2", label: "章節標題 h2 (pt)", unit: "pt", min: 10, max: 40, step: 0.5 },
    { v: "--print-fs-h1", label: "章節大標 h1 (pt)", unit: "pt", min: 16, max: 60, step: 1 },
    { v: "--print-fs-title", label: "作品標題 (pt)", unit: "pt", min: 20, max: 80, step: 1 },
    { v: "--print-fs-footer", label: "頁尾與頁碼 (pt)", unit: "pt", min: 5, max: 14, step: 0.5 },
  ]},
  { group: "行距與間距", items: [
    { v: "--print-line-height", label: "行高", unit: "", min: 1.2, max: 2.4, step: 0.05 },
    { v: "--print-para-gap", label: "段落間距 (em)", unit: "em", min: 0, max: 2, step: 0.1 },
    { v: "--print-block-gap", label: "區塊內間距 (mm)", unit: "mm", min: 0, max: 30, step: 1 },
    { v: "--print-section-gap", label: "區塊之間 (mm)", unit: "mm", min: 0, max: 50, step: 1 },
    { v: "--print-col-gap", label: "左右欄間距 (mm)", unit: "mm", min: 0, max: 30, step: 1 },
  ]},
  { group: "圖片與換頁", items: [
    { v: "--print-img-max-h", label: "圖片最大高度 (mm)", unit: "mm", min: 40, max: 250, step: 5 },
    { v: "--print-portrait-img-max-h", label: "直式圖片最大高度 (mm)", unit: "mm", min: 40, max: 250, step: 5 },
    { v: "--print-shot-max-h", label: "App 截圖最大高度 (mm)", unit: "mm", min: 40, max: 250, step: 5 },
    { v: "--print-image-dpi", label: "圖片解析度 (dpi，越低檔案越小)", unit: "", min: 72, max: 400, step: 10 },
    { v: "--print-image-quality", label: "圖片品質 (0.1–1，越低檔案越小)", unit: "", min: 0.3, max: 1, step: 0.05 },
    { v: "--print-short-section", label: "短區塊門檻（頁高 %，相鄰短區塊併頁）", unit: "", min: 0, max: 100, step: 5 },
    { v: "--print-chart-h", label: "風險圖高度上限 (mm)", unit: "mm", min: 60, max: 180, step: 5 },
    { v: "--print-model-size", label: "3D 模型截圖／草模圖高度 (mm)", unit: "mm", min: 40, max: 180, step: 5 },
    { v: "--print-booklet-cols", label: "讀本縮圖每排頁數", unit: "", min: 2, max: 12, step: 1 },
    { v: "--print-section-break", label: "每個區塊另起一頁", type: "select", options: [["auto", "否（自動排版）"], ["page", "是"]] },
  ]},
];

const PAPER_MM = { A4: [210, 297], A3: [297, 420] };
const STORE = "print-settings-v2"   // v2：加入字級系統；舊版（v1）存的覆寫值不再沿用，避免蓋掉新預設;
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- 進度條（頁面最上方細條 + 面板內一條）----------
// 載入分段：讀取網站 0–10%、整理各作品 10–45%、載入圖片 45–60%、分頁 60–70%、圖片最佳化 70–100%
let progHide;
function setProgress(f) {
  clearTimeout(progHide);
  const pct = Math.round(Math.max(0, Math.min(1, f)) * 100);
  $$(".pp-prog").forEach((b) => { b.classList.add("is-on"); b.setAttribute("aria-valuenow", pct); b.querySelector("i").style.width = pct + "%"; b.querySelector("span").textContent = pct + "%"; });
  if (pct >= 100) progHide = setTimeout(() => $$(".pp-prog").forEach((b) => b.classList.remove("is-on")), 700);
}
const progBar = (cls) => el("div", { class: "pp-prog " + cls, role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": "0" }, "<b><i></i></b><span></span>");
const el = (tag, attrs = {}, html = "") => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (html) e.innerHTML = html; return e; };

// ---------- 3. 設定（預設值讀 tokens.css，覆寫存 localStorage） ----------
const defaults = {};
const cs = getComputedStyle(root);
CONTROLS.forEach((g) => g.items.forEach((c) => { defaults[c.v] = cs.getPropertyValue(c.v).trim(); }));
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (e) { /* ignore */ }
let enabled = saved.__pages || WORKS.filter((w) => !w.optional).map((w) => w.key);
let options = { footer: true, toc: true, zoom: 50, booklet: "none", preset: "", ...(saved.__opts || {}) };
const settings = () => Object.fromEntries(CONTROLS.flatMap((g) => g.items).map((c) => [c.v, saved[c.v] ?? defaults[c.v]]));
const persist = () => localStorage.setItem(STORE, JSON.stringify({ ...saved, __pages: enabled, __opts: options }));

const num = (s) => parseFloat(s);

function applySettings() {
  const s = settings();
  Object.entries(s).forEach(([k, v]) => root.style.setProperty(k, v));
  const [size, orient] = s["--print-page-size"].split(/\s+/);
  const [pw, ph] = PAPER_MM[size] || PAPER_MM.A4;
  const landscape = orient === "landscape";
  const W = landscape ? ph : pw, H = landscape ? pw : ph;
  const innerW = W - num(s["--print-margin-left"]) - num(s["--print-margin-right"]);
  const innerH = H - num(s["--print-margin-top"]) - num(s["--print-margin-bottom"]);
  root.style.setProperty("--pp-W", W + "mm");
  root.style.setProperty("--pp-H", H + "mm");
  root.style.setProperty("--pp-paper-w", innerW + "mm");
  root.style.setProperty("--pp-page-h", innerH - 2 + "mm");
  $$(".pp-doc").forEach((d) => { d.dataset.orient = orient; });
  $(".pp-sheets")?.classList.toggle("pp-nofoot", !options.footer);
  // @page 規則不能用 var()，所以每次把實際數值寫成 <style>。邊界由每張「紙」自己的內距負責（見 print.css 的 .pp-sheet），
  // 頁尾與頁碼也畫在紙裡——Safari 不支援 @page 的頁尾，這樣各瀏覽器才會一樣。
  let st = $("#pp-page-style");
  if (!st) { st = el("style", { id: "pp-page-style" }); document.head.appendChild(st); }
  st.textContent = `@page { size: ${s["--print-page-size"]}; margin: 0; }`;
  schedulePaginate();
}

// ---------- 分頁 ----------
// 做法：來源內容放在看不見的 .pp-flow（寬度＝紙的內容寬，可量尺寸）；
// 分頁時依序把「不可切開的區塊」複製進一張張固定高度的 .pp-sheet，放不下就換下一張。
// 這樣圖片、卡片、說明文字永遠整塊在同一頁，換頁位置完全由這裡決定，不靠瀏覽器切頁。
const SPLIT_GRID = ".shots, .cards, .app-cards, .compare, .skills, .gallery, .pp-booklet, .arch, .flow, .facts, .pp-stills";   // 這些網格可以「整列」拆到下一頁
const GLUE = ".eyebrow, h1, h2, h3, h4, .pair-title, .lead";                  // 標題與導言：不可以孤零零留在頁底，要跟著後面的內容走
const ATOM = "p, li, h1, h2, h3, h4, .eyebrow, figure, img, svg, canvas, table, .diagram, .algo-table-wrap, .card, .app-card, .compare__item, .shot, .pair, .pp-model, .gallery__row, .medal-row, .title-row, .two-col, .three-col, .risk, .pp-cover, .pp-toc, .pp-board, .btn-row";   // 不可切開
const hasOwnText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
const isAtom = (e) => (e.matches(ATOM) && !e.matches(SPLIT_GRID)) || !e.children.length || hasOwnText(e);

let pagTimer, pagAgain = 0;
function schedulePaginate() { clearTimeout(pagTimer); pagTimer = setTimeout(paginate, 60); }
function paginate() {
  clearTimeout(pagTimer);
  const flow = $(".pp-flow"), host = $(".pp-sheets");
  if (!flow || !host || !flow.children.length) return;
  const s = settings();
  const mmPx = 96 / 25.4;
  const mode = s["--print-section-break"];
  const shortFrac = (num(s["--print-short-section"]) || 0) / 100;
  const sheets = [];
  let cur = null, glue = [];
  const seen = new Set();            // 已經複製過的來源節點：id 只留在第一份
  host.replaceChildren();

  const newSheet = () => {
    const sheet = el("div", { class: "pp-sheet" }), body = el("div", { class: "pp-sheet__body" });
    sheet.appendChild(body); host.appendChild(sheet);
    const n = sheets.length + 1;
    sheet.appendChild(el("div", { class: "pp-sheet__foot" }, `<span>${AUTHOR}　作品集</span><span>${n}</span>`));
    cur = { sheet, body, chain: [], count: 0 };
    sheets.push(cur);
  };
  const overflows = () => cur.body.scrollHeight - cur.body.clientHeight > 1.5;
  // 這張紙上目前的「祖先鏈」要和 anc（來源的祖先節點）一致；不一致的部分用淺層複製補上（保留 class／背景）
  const ensureChain = (anc) => {
    let i = 0;
    while (i < cur.chain.length && i < anc.length && cur.chain[i].src === anc[i]) i++;
    cur.chain.length = i;
    const keep = i, created = [];
    for (; i < anc.length; i++) {
      const c = anc[i].cloneNode(false); c._src = anc[i];
      if (seen.has(anc[i])) c.removeAttribute("id");
      seen.add(anc[i]); created.push(anc[i]);
      (i ? cur.chain[i - 1].el : cur.body).appendChild(c);
      cur.chain.push({ src: anc[i], el: c });
    }
    return { parent: anc.length ? cur.chain[anc.length - 1].el : cur.body, keep, created };
  };
  const unwind = (keep, created) => {        // 放失敗時，把剛為這次嘗試建立、現在是空的祖先拿掉
    if (cur.chain.length > keep) { cur.chain[keep].el.remove(); cur.chain.length = keep; }
    created.forEach((n) => seen.delete(n));
  };
  const trimEmpty = () => {                    // 拿走標題後，若祖先變空，連同背景一起拿掉
    while (cur.chain.length && !cur.chain[cur.chain.length - 1].el.children.length) { cur.chain.pop().el.remove(); }
  };
  const newPage = () => {
    let moved = [];
    if (glue.length && cur && cur.count > glue.length) {    // 標題剛好留在頁底：連同標題一起搬到新的一頁
      moved = glue.splice(0);
      moved.forEach((g) => g.clone.remove());
      cur.count -= moved.length; trimEmpty();
    }
    glue = [];
    newSheet();
    moved.forEach((g) => {
      const { parent } = ensureChain(g.anc);
      const c = g.src.cloneNode(true); parent.appendChild(c); cur.count++;
      glue.push({ src: g.src, anc: g.anc, clone: c });
    });
  };
  const tryAppend = (units, anc) => {
    const { parent, keep, created } = ensureChain(anc);
    const clones = units.map((u) => { const c = u.cloneNode(true); parent.appendChild(c); return c; });
    if (overflows()) { clones.forEach((c) => c.remove()); unwind(keep, created); return null; }
    cur.count += clones.length;
    if (units.length === 1 && units[0].matches(GLUE)) glue.push({ src: units[0], anc, clone: clones[0] }); else glue = [];
    return clones;
  };
  const forceAtom = (units, anc) => {
    if (cur.count > 0) newPage();
    if (tryAppend(units, anc)) return;
    // 一整頁也放不下：照放，再等比縮小到剛好一頁
    const { parent } = ensureChain(anc);
    const clones = units.map((u) => { const c = u.cloneNode(true); parent.appendChild(c); return c; });
    cur.count += clones.length; glue = [];
    let k = 1;
    for (let i = 0; i < 6; i++) {            // 邊縮邊量，直到剛好放進一頁（邊距、圖片上限也會跟著縮，所以要重量）
      const over = cur.body.scrollHeight - cur.body.clientHeight;
      if (over <= 1) break;
      const h = clones.reduce((a, c) => a + c.getBoundingClientRect().height, 0) || 1;
      k = Math.max(0.3, k * Math.max(0.5, (h - over - 2) / h));
      clones.forEach((c) => { c.style.zoom = k.toFixed(4); });
    }
    console.warn("區塊高於一頁，已縮小到 " + k.toFixed(2) + "：" + clones[0].tagName + "." + clones[0].className + " " + (clones[0].textContent || "").trim().slice(0, 20));
  };
  const rowGroups = (kids) => {
    const groups = []; let top = null;
    kids.forEach((k) => {
      const t = Math.round(k.getBoundingClientRect().top);
      if (groups.length && Math.abs(t - top) < 2) groups[groups.length - 1].push(k); else { groups.push([k]); top = t; }
    });
    return groups;
  };
  const placeEl = (e, anc) => {
    if (tryAppend([e], anc)) return;
    if (isAtom(e)) return forceAtom([e], anc);
    const kids = [...e.children], nanc = anc.concat(e);
    const grid = e.matches(SPLIT_GRID), units = grid ? rowGroups(kids) : keepGroups(kids);
    units.forEach((u) => {
      if (u[0].hasAttribute("data-break") && cur.count > 0) newPage();      // data-break：這個元素（或這一組）從新的一頁開始
      if (u.keep) return keepTogether(u, nanc);
      if (u.length === 1) return placeEl(u[0], nanc);
      if (!tryAppend(u, nanc)) forceAtom(u, nanc);
    });
  };
  // 網頁上標了 data-keep（單一容器）或 data-keep-start … data-keep-end（同一層的連續元素）：盡量放在同一頁
  const keepGroups = (kids) => {
    const out = []; let grp = null;
    kids.forEach((k) => {
      if (k.hasAttribute("data-keep-start")) { grp = [k]; } else if (grp) grp.push(k); else out.push(k.hasAttribute("data-keep") ? Object.assign([k], { keep: true }) : [k]);
      if (grp && k.hasAttribute("data-keep-end")) { grp.keep = true; out.push(grp); grp = null; }
    });
    if (grp) { console.warn("data-keep-start 沒有對到同一層的 data-keep-end，已略過：" + grp[0].tagName + " " + (grp[0].textContent || "").trim().slice(0, 20)); grp.forEach((k) => out.push([k])); }
    return out;
  };
  const keepTogether = (u, anc) => {
    if (tryAppend(u, anc)) return;                 // 目前這頁放得下
    if (cur.count > 0) newPage();                  // 放不下：整組移到新的一頁
    if (tryAppend(u, anc)) return;
    u.forEach((k) => placeEl(k, anc));             // 一頁也放不下：從這頁開始，照一般規則往下排
  };

  const innerHpx = (num(getComputedStyle(root).getPropertyValue("--pp-H")) - num(s["--print-margin-top"]) - num(s["--print-margin-bottom"])) * mmPx;
  newSheet();
  [...flow.children].forEach((node) => {
    if (cur.count > 0) newPage();                         // 封面、目錄、每個作品都從新的一頁開始
    if (!node.matches(".pp-work")) { forceAtom([node], []); return; }
    let prevShort = false;
    [...node.children].forEach((c, i) => {
      const short = c.getBoundingClientRect().height <= innerHpx * shortFrac;
      if (mode === "page" && i > 0) {
        if (prevShort && short && tryAppend([c], [node])) { prevShort = true; return; }   // 相鄰兩個短區塊：放得下就併在同一頁
        if (prevShort) { placeEl(c, [node]); prevShort = false; return; }                  // 短區塊後面接長區塊：接著放，放不下的部分自然換頁
        if (cur.count > 0) newPage();
      }
      placeEl(c, [node]);
      prevShort = short;
    });
  });

  // 錨點 id（目錄連結用）、目錄頁碼、SVG 字級
  host.querySelectorAll("[data-pp-anchor]").forEach((n) => { n.id = "pp-" + n.dataset.ppAnchor; });
  const pageOf = (n) => (n ? sheets.findIndex((sh) => sh.sheet.contains(n)) + 1 : 0);
  host.querySelectorAll(".pp-toc__row").forEach((row) => {
    const target = host.querySelector(`[data-pp-anchor="${row.dataset.ppTarget}"]`) || host.querySelector(`#pp-${row.dataset.ppWork}`);
    const pg = pageOf(target);
    if (pg) row.querySelector(".pp-toc__pg").textContent = pg;
  });
  bleedSoft(sheets);
  applyZoom();
  fitSvgText(host);
  const [size, orient] = s["--print-page-size"].split(/\s+/);
  const info = $(".pp-pages"); if (info) info.textContent = `預覽共 ${sheets.length} 頁（${size} ${orient === "landscape" ? "橫式" : "直式"}）`;
  host.dataset.pages = sheets.length;
  // 剛複製出來的圖片若還沒載入完，高度會暫時是 0：等載入後再排一次（最多兩次）
  const loading = [...host.querySelectorAll("img")].filter((i) => !i.complete);
  if (loading.length && pagAgain < 2) { pagAgain++; Promise.all(loading.map((i) => new Promise((ok) => { i.onload = i.onerror = ok; }))).then(paginate); } else pagAgain = 0;
}

// 灰底區塊（.section--soft）滿版：左右一律延伸到紙邊；在頁首就連上緣一起延伸；下一頁還有灰底接續時，往下延伸到紙底。灰底在本頁結束就維持原來的下緣。
function bleedSoft(sheets) {
  const firstSoft = (sh) => sh.body.querySelector(".section--soft");
  sheets.forEach((sh, i) => {
    sh.body.querySelectorAll(".section--soft").forEach((sec) => {
      const top = !sec.previousElementSibling && sec.parentElement === sh.body.firstElementChild;
      if (top) sec.classList.add("is-bleed-top");
      const last = !sec.nextElementSibling && sec.parentElement === sh.body.lastElementChild;
      const nx = sheets[i + 1] && firstSoft(sheets[i + 1]);
      if (last && nx && nx._src === sec._src) sec.classList.add("is-bleed-bottom");
    });
  });
  sheets.forEach((sh) => sh.body.querySelectorAll(".is-bleed-bottom").forEach((sec) => {   // 撐到紙底：量出內容下方還剩多少空間
    const room = sh.body.getBoundingClientRect().bottom - sec.getBoundingClientRect().bottom;
    sec.style.setProperty("--bleed-fill", Math.max(0, room) / (parseFloat(getComputedStyle(sec).zoom) || 1) + "px");
  }));
}

// 預覽縮放：整組頁面等比縮小，依視窗寬度自動換行
function applyZoom() {
  const doc = $(".pp-sheets"), scale = $(".pp-scale"), stage = $(".pp-stage");
  if (!doc || !scale || !stage) return;
  const z = options.zoom / 100;
  doc.style.width = Math.max(300, (stage.clientWidth - 48) / z) + "px";
  doc.style.transform = `scale(${z})`;
  scale.style.width = doc.offsetWidth * z + "px"; scale.style.height = doc.offsetHeight * z + "px";
}
// SVG 內文字：量出 svg 在紙上被放大的倍數（viewBox 寬 ÷ 顯示寬），存成 --svg-k，print.css 會把它乘進字級倍率
function fitSvgText(doc) {
  const z = doc.getBoundingClientRect().width / (doc.offsetWidth || 1) || 1;
  doc.querySelectorAll("svg[viewBox]").forEach((svg) => {
    const vb = svg.viewBox.baseVal, w = svg.getBoundingClientRect().width / z;
    if (vb && vb.width && w) svg.style.setProperty("--svg-k", (vb.width / w).toFixed(4));
  });
}
window.addEventListener("resize", () => applyZoom());

// ---------- 4. 取得並清理各作品頁 ----------
async function fetchMain(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(url + " " + res.status);
  const doc = new DOMParser().parseFromString(await res.text(), "text/html");
  return { doc, main: doc.querySelector("main") };
}

function loadImg(src) {
  return new Promise((ok) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

async function cleanWork(work, main) {
  // 整段拿掉：共用規則 + 該作品指定
  const dropSel = [".todo", ".visits", "[data-visits]", "script", "noscript", "iframe", "[data-demo]", ".site-header", ".site-footer", ...(work.drop || [])];
  dropSel.forEach((sel) => main.querySelectorAll(sel).forEach((n) => (n.closest("section") && sel !== ".todo" && /^(#|\[data-demo|iframe)/.test(sel) ? n.closest("section") : n).remove()));
  // 含 demo 的整個 section 拿掉（#demo 這類）
  (work.drop || []).forEach((sel) => main.querySelectorAll(sel).forEach((n) => n.remove()));

  main.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-visible"));
  if (work.titleZh) main.querySelectorAll("h1 .ygx-title__en").forEach((n) => { n.textContent = `${work.titleZh}　${n.textContent}`; });
  main.querySelectorAll("details").forEach((d) => {            // 收合段落在紙上一律展開：換成一般區塊、拿掉「點選展開」標題（跨頁複製時瀏覽器會補上預設的「詳細資訊」）
    const div = el("div"); [...d.attributes].forEach((a) => a.name !== "open" && div.setAttribute(a.name, a.value));
    div.append(...[...d.childNodes].filter((n) => n.nodeName !== "SUMMARY")); d.replaceWith(div);
  });
  (work.toc || []).forEach((t, i) => { if (t.anchor) main.querySelector(t.anchor)?.setAttribute("data-pp-anchor", `${work.key}-${i}`); });   // 目錄要量頁碼的位置（下一行會清掉所有 id）
  main.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));   // 避免不同頁的 id 撞名
  main.querySelectorAll("img").forEach((i) => { i.loading = "eager"; i.style.removeProperty("max-height"); });   // 網頁上寫在 img 上的高度上限不帶進來，改由面板的設定控制

  // 圖片槽（data-img）：檔案存在才放圖；不存在（還沒補圖）就整塊拿掉，不把「待補」佔位字印出來
  await Promise.all([...main.querySelectorAll("[data-img]")].map(async (slot) => {
    const img = await loadImg(slot.dataset.img);
    if (!img) { (slot.closest("figure") || slot).remove(); return; }
    img.className = "ph__img"; img.alt = slot.dataset.alt || ""; img.loading = "eager";
    slot.replaceChildren(img); slot.classList.add("has-img"); slot.removeAttribute("aria-hidden");
  }));

  // 直式圖片（高大於寬）加上 data-portrait，print.css 用另一個高度上限
  await Promise.all([...main.querySelectorAll("img")].map(async (i) => {
    if (i.closest(".board__frame")) return;
    const m = await loadImg(i.currentSrc || i.getAttribute("src"));
    if (m && m.naturalHeight > m.naturalWidth * 1.05) i.setAttribute("data-portrait", "");
  }));

  // 影片 → 海報圖
  main.querySelectorAll(".board__stills").forEach((s) => {
    const fr = s.closest(".board")?.querySelector(".board__frame");
    if (fr) { fr.remove(); s.classList.add("pp-stills"); s.querySelectorAll("img").forEach((i) => i.setAttribute("loading", "eager")); }
  });
  main.querySelectorAll("video").forEach((v) => {
    const fig = v.closest("figure");
    if (v.poster) {
      const img = el("img", { src: v.poster, alt: v.getAttribute("aria-label") || "", loading: "eager" });
      const box = el("div", { class: "pp-board" }); box.appendChild(img);
      (v.closest(".board__frame") || v).replaceWith(box);
    } else (fig || v).remove();
  });
  main.querySelectorAll(".board__empty").forEach((n) => n.remove());

  // 3D 模型 → 靜態圖 + 標註文字
  for (const m of main.querySelectorAll("annotated-model")) {
    const notes = [...m.querySelectorAll("annotation")].map((a) => `<li><strong>${a.getAttribute("title") || ""}</strong>${a.innerHTML}</li>`).join("");
    const shot = await snapshotModel(m.getAttribute("src"), m.getAttribute("camera-orbit"), m.getAttribute("variant-name")) || (work.modelFallback ? work.modelFallback : null);
    const wrap = el("div", { class: "pp-model" });
    if (shot) wrap.appendChild(el("img", { src: shot, alt: m.getAttribute("alt") || "", loading: "eager" }));
    wrap.appendChild(el("ol", {}, notes));
    m.replaceWith(wrap);
  }

  // 翻頁讀本：預設整段不放；選「縮圖總覽」才把全部頁面排成縮圖
  if (work.booklet) {
    const flip = main.querySelector(".flip");
    if (flip) {
      if (options.booklet === "none") {
        (flip.closest("section") || flip).remove();
      } else {
        const n = +(main.textContent.match(/共\s*(\d+)\s*頁/) || [])[1] || 36;
        const grid = el("div", { class: "pp-booklet" });
        for (let i = 1; i <= n; i++) grid.appendChild(el("img", { src: `${work.booklet.base}${String(i).padStart(2, "0")}.${work.booklet.ext}${window.__V?.[work.booklet.base] ? "?v=" + window.__V[work.booklet.base] : ""}`, alt: `讀本第 ${i} 頁`, loading: "eager" }));
        flip.replaceWith(grid);
        main.querySelectorAll(".flip__count, .note").forEach((x) => x.remove());
      }
    }
  }

  // 區塊編號（01、02…）：拿掉 demo、讀本等區塊後會跳號，這裡依順序重排
  let k = 0;
  main.querySelectorAll(".eyebrow").forEach((e) => {
    const m = e.textContent.match(/^(\d\d)(\s.*)$/);
    if (m) { k++; e.textContent = String(k).padStart(2, "0") + m[2]; }
  });

  // 連結：站內連結（導覽、#錨點）在紙上沒有用，拆成純文字；外部連結保留（PDF 裡可點）
  main.querySelectorAll("a[href]").forEach((a) => {
    const h = a.getAttribute("href");
    if (/^https?:/.test(h)) return;
    if (a.classList.contains("btn")) a.remove();
    else if (a.classList.contains("tag")) { const t = el("span", { class: a.className }); t.append(...a.childNodes); a.replaceWith(t); }   // 標籤保留外觀
    else a.replaceWith(...a.childNodes);
  });
  main.querySelectorAll(".btn-row").forEach((r) => { if (!r.querySelector("a")) r.remove(); });
  main.querySelectorAll("a[target]").forEach((a) => a.removeAttribute("target"));
}

// 把 3D 截圖四周的空白裁掉（只留模型本體加一點邊），這樣模型在紙上才會和草模圖一樣大
async function cropToContent(blob) {
  try {
    const url = URL.createObjectURL(blob), img = await loadImg(url);
    if (!img) return url;
    const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 <= x0 || y1 <= y0) return url;
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    const out = await new Promise((ok) => o.toBlob(ok, "image/png"));
    URL.revokeObjectURL(url);
    return URL.createObjectURL(out);
  } catch (e) { return URL.createObjectURL(blob); }
}

// 以 model-viewer 即時把 .glb 截成圖；任何一步失敗都回傳 null（由 fallback 圖頂替）
async function snapshotModel(src, orbit, variant) {
  try {
    await new Promise((ok, no) => {
      if (customElements.get("model-viewer")) return ok();
      const s = el("script", { type: "module", src: "/assets/vendor/model-viewer.min.js" });
      s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
    await customElements.whenDefined("model-viewer");
    const mv = document.createElement("model-viewer");
    mv.setAttribute("src", src);
    mv.setAttribute("camera-orbit", orbit || "28deg 80deg auto");
    if (variant) mv.setAttribute("variant-name", variant);
    mv.setAttribute("environment-image", "neutral");
    mv.setAttribute("shadow-intensity", "0.6");
    mv.style.cssText = "position:fixed;left:0;top:0;width:900px;height:900px;opacity:0;pointer-events:none;z-index:-1;background:#fff";
    document.body.appendChild(mv);
    await Promise.race([new Promise((ok) => mv.addEventListener("load", ok, { once: true })), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))]);
    await new Promise((r) => setTimeout(r, 600));   // 等第一幀畫好
    const blob = await mv.toBlob({ mimeType: "image/png" });
    mv.remove();
    return await cropToContent(blob);
  } catch (e) {
    console.warn("3D 模型截圖失敗，改用備用圖：", e);
    return null;
  }
}

// ---------- 圖片瘦身 ----------
// Chrome 輸出 PDF 時會把 WebP／大圖以幾乎無損方式嵌入，整份檔案很容易超過 30MB。
// 這裡依「圖片在紙上實際的大小 × 解析度 (dpi)」縮小後，用 JPEG（有透明度的用 PNG）重新編碼再交給列印。
let optToken = 0;
const optCache = new Map();   // 壓縮過的圖（blob 網址）：改設定、重新分頁後尺寸相同就直接沿用
async function optimizeImages(status) {
  const token = ++optToken;
  const s = settings();
  const dpi = num(s["--print-image-dpi"]) || 200, q = num(s["--print-image-quality"]) || 0.85;
  const imgs = [...document.querySelectorAll(".pp-sheets img")];
  let done = 0, before = 0, after = 0;
  let seen = 0; status(`圖片最佳化 0/${imgs.length}…`);
  for (const img of imgs) {
    setProgress(0.7 + 0.3 * (seen++) / Math.max(1, imgs.length));
    if (token !== optToken) return;                       // 設定又改了，這一輪作廢
    const orig = img.dataset.orig || (img.dataset.orig = img.currentSrc || img.src);
    const zr = img.getBoundingClientRect(), zf = options.zoom / 100, r = { width: zr.width / zf, height: zr.height / zf };
    if (!r.width || !r.height) continue;
    const src = await loadImg(orig);
    if (!src) continue;
    // 以顯示寬度為準；object-fit 的圖片框可能比圖片小，取寬高兩者較大的需求
    const need = Math.max((r.width / 96 * dpi) / src.naturalWidth, (r.height / 96 * dpi) / src.naturalHeight);
    const w = Math.max(1, Math.round(src.naturalWidth * Math.min(1, need)));
    const h = Math.max(1, Math.round(src.naturalHeight * (w / src.naturalWidth)));
    const key = `${orig}|${w}x${h}|${q}`;                   // 同一張圖、同樣輸出尺寸與品質：沿用上次壓縮的結果
    let hit = optCache.get(key);
    if (!hit) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(src, 0, 0, w, h);
      const probe = document.createElement("canvas"); probe.width = probe.height = 32;   // 有沒有透明度：縮成 32×32 再檢查，不必讀整張圖
      const pc = probe.getContext("2d", { willReadFrequently: true }); pc.drawImage(c, 0, 0, 32, 32);
      const px = pc.getImageData(0, 0, 32, 32).data;
      let alpha = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break; }
      if (!alpha) { ctx.globalCompositeOperation = "destination-over"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
      const blob = await new Promise((ok) => c.toBlob(ok, alpha ? "image/png" : "image/jpeg", q));
      if (!blob) continue;
      if (token !== optToken) return;
      hit = { url: URL.createObjectURL(blob), size: blob.size };
      optCache.set(key, hit);
    }
    img.src = hit.url; img.removeAttribute("srcset");
    after += hit.size; done++;
    if (done % 10 === 0) status(`圖片最佳化 ${done}/${imgs.length}…`);
  }
  await Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
  applyZoom(); setProgress(1);
  status(`完成：${imgs.length} 張圖片，最佳化後約 ${(after / 1048576).toFixed(1)} MB（不含文字與向量）。`);
}
let optTimer;
const scheduleOptimize = (status) => { clearTimeout(optTimer); optTimer = setTimeout(() => optimizeImages(status), 500); };

// ---------- 5. 組合整份文件 ----------
async function build(status) {
  const doc = $(".pp-flow");
  doc.replaceChildren();
  status("讀取網站內容…"); setProgress(0.02);
  const [home, ...pages] = await Promise.all([
    fetchMain("/").catch(() => null),
    ...WORKS.filter((w) => enabled.includes(w.key)).map((w) => fetchMain(w.url).then((r) => ({ ...r, work: w }))),
  ]);

  setProgress(0.1);
  const works = [];
  for (const [pi, p] of pages.entries()) {
    status(`整理：${p.work.key}…`);
    await cleanWork(p.work, p.main);
    setProgress(0.1 + 0.35 * (pi + 1) / pages.length);
    const h1 = p.main.querySelector("h1");
    const title = h1 ? (h1.textContent.trim() || h1.querySelector("img")?.alt || p.work.key) : p.work.key;
    const lead = p.main.querySelector(".lead")?.textContent.trim() || "";
    const subs = [...p.main.querySelectorAll("h2")].map((h) => h.textContent.trim());
    const section = el("section", { class: "pp-work", id: "pp-" + p.work.key });
    section.append(...p.main.children);
    works.push({ key: p.work.key, title, lead, subs, section, toc: p.work.toc, work: p.work });
  }

  // 封面
  const heroLead = home && home.main.querySelector(".hero .lead")?.textContent.trim();
  const tagline = home && home.main.querySelector(".hero h1")?.textContent.replace(/\s+/g, "").trim();
  const cover = el("section", { class: "pp-cover" }, `
    <img class="pp-qr" src="/assets/images/print/site-qr.png" alt="作品集網站 QR Code：rubychenhaii.github.io" width="512" height="512">
    <p class="pp-eyebrow">Portfolio</p>
    <h1>${AUTHOR.replace(" ", "<br>")}</h1>
    <p class="pp-sub">${tagline || ""}${heroLead ? `<span class="pp-sub__lead">${heroLead}</span>` : ""}</p>
    <div class="pp-bar"></div>
    <p class="pp-meta">作品集 · ${new Date().getFullYear()}.${String(new Date().getMonth() + 1).padStart(2, "0")}　·　互動版本：${location.host}</p>
    <p class="pp-meta pp-note">本文件內容取自作品集網站，由與 AI 協作撰寫的專屬 PDF 排版匯出程式編排而成。</p>`);
  doc.appendChild(cover);

  // 目錄
  if (options.toc) {
    const toc = el("section", { class: "pp-toc" }, `<p class="eyebrow">Contents</p><h2>目錄</h2><p class="pp-note">點選作品名稱，即可跳至對應頁面。</p>`);
    const ol = el("ol");
    let no = 0;
    works.forEach((w) => {
      (w.toc || [{ name: w.title, desc: w.lead }]).forEach((t, i) => {
        if (!t.sub) no++;   // 子條目（Priorities Focus）不編號，縮排在上一項底下
        const target = t.anchor ? `${w.key}-${i}` : "";   // 空字串＝該作品第一頁
        const li = el("li", t.sub ? { class: "pp-toc__sub" } : {}, `<a class="pp-toc__row" href="#pp-${w.key}${target ? "-" + i : ""}" data-pp-target="${target || w.key}" data-pp-work="${w.key}">${t.sub ? "" : `<span class="pp-toc__no">${String(no).padStart(2, "0")}</span>`}<span>${t.name}</span><span class="pp-toc__dots"></span><span class="pp-toc__pg">–</span></a>${t.desc ? `<p>${t.desc}</p>` : ""}`);
        ol.appendChild(li);
      });
    });
    toc.appendChild(ol);
    doc.appendChild(toc);
  }
  works.forEach((w) => doc.appendChild(w.section));
  // 互動風險圖：頁面是抓 HTML 來組的，腳本不會自動跑，這裡手動啟動（滑桿由 CSS 隱藏，只印預設狀態）
  if (doc.querySelector(".risk")) {
    if (!window.__riskInit) await new Promise((ok) => { const s = document.createElement("script"); s.src = "/assets/js/risk-chart.js"; s.onload = s.onerror = ok; document.head.appendChild(s); });
    doc.querySelectorAll(".risk").forEach((n) => window.__riskInit && window.__riskInit(n));
  }

  status("載入圖片…");
  const allImgs = [...doc.querySelectorAll("img")]; let loaded = 0;
  await Promise.all(allImgs.map(async (i) => {
    if (!i.complete) await new Promise((ok) => { i.onload = i.onerror = ok; });
    loaded++; setProgress(0.45 + 0.15 * loaded / allImgs.length);
  }));
  const n = doc.querySelectorAll("img").length;
  status(`完成：${works.length} 個作品、${n} 張圖片。`);
  return doc;
}

// ---------- 6. 調整面板（浮動視窗） ----------
function makeFloating(panel, head) {
  const KEY = "print-panel-v1";
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { /* ignore */ }
  const btn = head.querySelector("button");
  const place = (x, y) => {
    const r = panel.getBoundingClientRect();
    x = Math.min(Math.max(0, x), window.innerWidth - Math.min(r.width, 80));
    y = Math.min(Math.max(0, y), window.innerHeight - 40);
    panel.style.left = x + "px"; panel.style.top = y + "px"; panel.style.right = "auto";
    return [x, y];
  };
  const collapse = (on) => { panel.classList.toggle("is-collapsed", on); btn.textContent = on ? "+" : "−"; st.collapsed = on; localStorage.setItem(KEY, JSON.stringify(st)); };
  if (st.x != null) requestAnimationFrame(() => place(st.x, st.y));
  if (st.collapsed) collapse(true);
  btn.addEventListener("click", () => collapse(!panel.classList.contains("is-collapsed")));
  head.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = (ev) => place(ev.clientX - dx, ev.clientY - dy);
    const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); const r2 = panel.getBoundingClientRect(); st.x = r2.left; st.y = r2.top; localStorage.setItem(KEY, JSON.stringify(st)); };
    head.addEventListener("pointermove", move); head.addEventListener("pointerup", up);
  });
}

// ---------- 預設組（存在這台瀏覽器的 localStorage） ----------
const PRESET_KEY = "print-presets-v1";
const loadPresets = () => { try { return JSON.parse(localStorage.getItem(PRESET_KEY) || "{}"); } catch (e) { return {}; } };
const savePresets = (p) => localStorage.setItem(PRESET_KEY, JSON.stringify(p));
// 目前設定 → 一組可存的資料（不含預覽縮放，那只是看畫面用的）
const snapshotSettings = () => ({ vars: settings(), pages: [...enabled], opts: { toc: options.toc, footer: options.footer, booklet: options.booklet } });

// 套用一組設定：先清掉現有的覆寫，再寫入這組的值，重新載入頁面讓面板與版面一起更新
function applySnapshot(p, preset) {
  const known = new Set(CONTROLS.flatMap((g) => g.items.map((c) => c.v)));
  Object.keys(saved).filter((k) => k.startsWith("--")).forEach((k) => delete saved[k]);
  Object.entries(p.vars || {}).forEach(([k, v]) => { if (known.has(k)) saved[k] = String(v); });
  enabled = (p.pages || []).filter((k) => WORKS.some((w) => w.key === k));
  options = { ...options, ...(p.opts || {}), preset };
  persist(); location.reload();
}

// 設定檔（.json）：目前設定加上所有預設組，可帶到無痕視窗或其他瀏覽器匯入
const FILE_TAG = "print-settings";
function exportFile() {
  const data = { format: FILE_TAG, version: 1, current: snapshotSettings(), preset: options.preset, presets: loadPresets() };
  const a = el("a", { download: `print-settings-${new Date().toISOString().slice(0, 10)}.json`, href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })) });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function importFile(file) {
  const data = JSON.parse(await file.text());
  if (data.format !== FILE_TAG || !data.current) throw new Error("不是列印設定檔");
  savePresets({ ...loadPresets(), ...(data.presets || {}) });          // 同名的預設組以檔案為準
  applySnapshot(data.current, data.preset && data.presets?.[data.preset] ? data.preset : "");
}

function buildPresetBar() {
  const wrap = el("div", { class: "pp-presets" });
  wrap.appendChild(el("div", { class: "pp-sub" }, "預設組"));
  const row = el("div", { class: "pp-inline" });
  const sel = el("select", { "aria-label": "選擇預設組" });
  const msg = el("span", { class: "pp-status" });
  const fill = () => {
    const names = Object.keys(loadPresets());
    sel.replaceChildren(el("option", { value: "" }, names.length ? "（目前設定，未套用預設組）" : "（還沒有預設組）"), ...names.map((n) => { const o = el("option", { value: n }); o.textContent = n; return o; }));
    sel.value = names.includes(options.preset) ? options.preset : "";
  };
  fill();
  sel.addEventListener("change", () => {
    const p = loadPresets()[sel.value];
    if (!p) { options.preset = ""; persist(); return; }
    applySnapshot(p, sel.value);
  });
  row.append(el("span", {}, "套用"), sel);
  wrap.appendChild(row);

  const nameIn = el("input", { type: "text", placeholder: "預設組名稱", maxlength: "30", "aria-label": "預設組名稱" });
  nameIn.style.cssText = "font:inherit;padding:3px 6px;flex:1;min-width:0";
  const btn = (label, fn) => { const b = el("button", { type: "button" }, label); b.style.cssText = "font:inherit;padding:3px 12px;border-radius:999px;border:1px solid var(--text);background:var(--surface);cursor:pointer"; b.addEventListener("click", fn); return b; };
  let armed = null;   // 刪除要按兩次：第一次變成「確定刪除？」
  const done = (t) => { msg.textContent = t; fill(); };
  const saveAs = btn("另存新組", () => {
    const n = nameIn.value.trim(); if (!n) { msg.textContent = "請先輸入名稱"; return; }
    const all = loadPresets();
    if (all[n] && !(armed === "ow")) { armed = "ow"; msg.textContent = `「${n}」已存在，再按一次「另存新組」會覆蓋`; return; }
    armed = null; all[n] = snapshotSettings(); savePresets(all); options.preset = n; persist(); nameIn.value = ""; done(`已儲存「${n}」`);
  });
  const update = btn("更新所選", () => {
    const n = sel.value; if (!n) { msg.textContent = "請先在上方選一組"; return; }
    const all = loadPresets(); all[n] = snapshotSettings(); savePresets(all); done(`已用目前設定更新「${n}」`);
  });
  const del = btn("刪除所選", () => {
    const n = sel.value; if (!n) { msg.textContent = "請先在上方選一組"; return; }
    if (armed !== "del:" + n) { armed = "del:" + n; del.textContent = "確定刪除？"; return; }
    const all = loadPresets(); delete all[n]; savePresets(all); armed = null; del.textContent = "刪除所選"; options.preset = ""; persist(); done(`已刪除「${n}」`);
  });
  nameIn.addEventListener("input", () => { if (armed === "ow") armed = null; });
  const row2 = el("div", { class: "pp-inline" }); row2.append(nameIn, saveAs);
  const row3 = el("div", { class: "pp-inline" }); row3.append(update, del, msg);
  const file = el("input", { type: "file", accept: "application/json,.json", hidden: "" });
  file.addEventListener("change", async () => {
    try { if (file.files[0]) await importFile(file.files[0]); } catch (e) { msg.textContent = "匯入失敗：" + e.message; }
    file.value = "";
  });
  const row4 = el("div", { class: "pp-inline" });
  row4.append(btn("匯出設定檔", exportFile), btn("匯入設定檔", () => file.click()), file);
  wrap.append(row2, row3, row4);
  return wrap;
}

function buildPanel(rebuild) {
  const panel = el("div", { class: "pp-panel" });
  const head = el("div", { class: "pp-head" }, `<h1>作品集 PDF 輸出</h1><button type="button" aria-label="收合或展開視窗" title="收合／展開">−</button>`);
  const body = el("div", { class: "pp-body" });
  panel.append(head, body);
  body.innerHTML = `<p>這頁會讀取網站上目前的內容，並自己分頁（圖片與區塊不會被切到、頁碼與頁尾已畫在每一頁裡）。調整下方設定後按「列印／另存 PDF」，列印視窗請：<strong>另存為 PDF</strong>、<strong>紙張大小與下方「紙張」相同</strong>、<strong>縮放 100%</strong>、<strong>勾選「背景圖形」</strong>、<strong>關閉「頁首和頁尾」</strong>。Safari 請取消勾選「列印頁首與頁尾」。</p>`;
  makeFloating(panel, head);
  const checks = el("div", { class: "pp-checks" });
  WORKS.forEach((w) => {
    const l = el("label", {}, `<input type="checkbox" value="${w.key}" ${enabled.includes(w.key) ? "checked" : ""}> ${w.key}`);
    l.firstChild.addEventListener("change", () => { enabled = WORKS.map((x) => x.key).filter((k) => (k === w.key ? l.firstChild.checked : enabled.includes(k))); persist(); rebuild(); });
    checks.appendChild(l);
  });
  [["toc", "目錄"], ["footer", "頁碼"]].forEach(([k, label]) => {
    const l = el("label", {}, `<input type="checkbox" ${options[k] ? "checked" : ""}> ${label}`);
    l.firstChild.addEventListener("change", () => { options[k] = l.firstChild.checked; persist(); k === "toc" ? rebuild() : applySettings(); });
    checks.appendChild(l);
  });
  body.appendChild(el("div", { class: "pp-sub" }, "內容")); body.appendChild(checks);
  const bk = el("label", { class: "pp-inline" }, `衣構學讀本 <select><option value="none">不放（排除）</option><option value="thumbs">放縮圖總覽</option></select>`);
  bk.lastChild.value = options.booklet;
  bk.lastChild.addEventListener("change", () => { options.booklet = bk.lastChild.value; persist(); rebuild(); });
  body.appendChild(bk);
  const zm = el("label", { class: "pp-inline" }, `預覽縮放 <input type="range" min="25" max="100" step="5" value="${options.zoom}"> <span>${options.zoom}%</span>`);
  zm.querySelector("input").addEventListener("input", (e) => { options.zoom = +e.target.value; zm.querySelector("span").textContent = options.zoom + "%"; persist(); applyZoom(); });
  body.appendChild(zm);

  // ----- 預設組：把目前所有設定（紙張、邊界、字級、間距、圖片、內容勾選…）命名存起來，之後一鍵套用 -----
  body.appendChild(buildPresetBar());

  const det = el("details"); det.appendChild(el("summary", {}, "版面設定（邊界、間距、字級…）"));
  const s = settings();
  CONTROLS.forEach((g) => {
    det.appendChild(el("div", { class: "pp-sub" }, g.group));
    const grid = el("div", { class: "pp-grid" });
    g.items.forEach((c) => {
      const cur = s[c.v];
      const lab = el("label", {}, c.label);
      let input;
      if (c.type === "select") {
        input = el("select"); c.options.forEach(([val, name]) => input.appendChild(el("option", { value: val }, name))); input.value = cur;
      } else {
        input = el("input", { type: "number", min: c.min, max: c.max, step: c.step }); input.value = num(cur);
      }
      input.dataset.v = c.v;
      input.addEventListener("input", () => {
        if (c.type === "select") saved[c.v] = input.value;
        else if (input.value !== "") saved[c.v] = input.value + (c.unit || "");
        persist(); applySettings(); scheduleOptimize((t) => (status.textContent = t));
      });
      lab.appendChild(input); grid.appendChild(lab);
    });
    det.appendChild(grid);
  });
  body.appendChild(det);

  const act = el("div", { class: "pp-actions" });
  const printBtn = el("button", { class: "primary", type: "button" }, "列印／另存 PDF");
  printBtn.addEventListener("click", () => window.print());
  const reset = el("button", { type: "button" }, "還原預設值");
  reset.addEventListener("click", () => { Object.keys(saved).filter((k) => k.startsWith("--")).forEach((k) => { delete saved[k]; root.style.removeProperty(k); }); persist(); location.reload(); });
  const status = el("span", { class: "pp-status" });
  body.appendChild(el("p", { class: "pp-pages" }));
  body.appendChild(progBar("pp-prog--panel"));
  act.append(printBtn, reset, status);
  body.appendChild(act);
  return { panel, printBtn, setStatus: (t) => (status.textContent = t) };
}

// ---------- 啟動 ----------
(async function main() {
  const holder = el("div", { class: "pp-doc pp-sheets" }), flow = el("div", { class: "pp-doc pp-flow", "aria-hidden": "true" });
  const stage = el("div", { class: "pp-stage" }), scaleBox = el("div", { class: "pp-scale" });
  scaleBox.appendChild(holder); stage.appendChild(scaleBox);
  let ui;
  let running = false, again = false;
  const rebuild = async () => {
    if (running) { again = true; return; }
    running = true; ui.printBtn.disabled = true;
    try { await build(ui.setStatus); } catch (e) { ui.setStatus("讀取失敗：" + e.message); console.error(e); }
    setProgress(0.62); applySettings(); paginate(); setProgress(0.7); await optimizeImages(ui.setStatus); running = false; ui.printBtn.disabled = false;
    if (again) { again = false; rebuild(); }
  };
  ui = buildPanel(rebuild);
  document.body.append(progBar("pp-prog--top"), ui.panel, stage, flow);
  applySettings();
  await rebuild();
  document.body.dataset.ready = "1";
})();
