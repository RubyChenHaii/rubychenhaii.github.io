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
    // 團隊作品：申請簡章要求註明個人貢獻，這段會放在標題區下方
    role: {
      title: "個人貢獻",
      html: "本作品為黃于珊、黃炫予與我三人共同創作、共同擁有。我負責：<strong>視覺設計</strong>（展板影片、讀本編排、LOGO）、<strong>展場規劃與 Blender 3D 圖</strong>。",
    },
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
    { v: "--print-shot-max-h", label: "App 截圖最大高度 (mm)", unit: "mm", min: 40, max: 250, step: 5 },
    { v: "--print-image-dpi", label: "圖片解析度 (dpi，越低檔案越小)", unit: "", min: 72, max: 400, step: 10 },
    { v: "--print-image-quality", label: "圖片品質 (0.1–1，越低檔案越小)", unit: "", min: 0.3, max: 1, step: 0.05 },
    { v: "--print-booklet-cols", label: "讀本縮圖每排頁數", unit: "", min: 2, max: 12, step: 1 },
    { v: "--print-section-break", label: "每個區塊另起一頁", type: "select", options: [["auto", "否（自動排版）"], ["page", "是"]] },
  ]},
];

const PAPER_MM = { A4: [210, 297], A3: [297, 420] };
const STORE = "print-settings-v2"   // v2：加入字級系統；舊版（v1）存的覆寫值不再沿用，避免蓋掉新預設;
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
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
  root.style.setProperty("--pp-paper-w", innerW + "mm");
  root.style.setProperty("--pp-page-h", innerH - 2 + "mm");
  const doc = $(".pp-doc"); if (doc) doc.dataset.orient = orient;
  // @page 規則不能用 var()，所以每次把實際數值寫成 <style>
  let st = $("#pp-page-style");
  if (!st) { st = el("style", { id: "pp-page-style" }); document.head.appendChild(st); }
  const footer = options.footer ? `
    @bottom-left { content: "${AUTHOR}　作品集"; font: ${s["--print-fs-footer"]} var(--font-en); color: var(--print-footer-color); }
    @bottom-right { content: counter(page); font: ${s["--print-fs-footer"]} var(--font-en); color: var(--print-footer-color); }` : "";
  root.style.setProperty("--pp-screen-break", s["--print-section-break"] === "page" ? "column" : "auto");
  scheduleLayout();
  st.textContent = `
    @page { size: ${s["--print-page-size"]}; margin: ${s["--print-margin-top"]} ${s["--print-margin-right"]} ${s["--print-margin-bottom"]} ${s["--print-margin-left"]}; ${footer} }
    @page :first { @bottom-left { content: none; } @bottom-right { content: none; } }`;
}

// ---------- 逐頁預覽 ----------
// 做法：用 CSS 多欄（每一欄 = 一張紙的內容區，欄高 = 紙高）讓瀏覽器照分頁規則切開內容，
// 再用背景畫出每張紙；寬度依頁數撐開。列印時（@media print）這些全部還原成一般流動排版。
let layoutRaf;
function scheduleLayout() { cancelAnimationFrame(layoutRaf); layoutRaf = requestAnimationFrame(layoutPages); }
function layoutPages() {
  const doc = $(".pp-doc"), scale = $(".pp-scale");
  if (!doc || !scale) return;
  const s = settings();
  const [size, orient] = s["--print-page-size"].split(/\s+/);
  const [pw, ph] = PAPER_MM[size] || PAPER_MM.A4;
  const W = orient === "landscape" ? ph : pw, H = orient === "landscape" ? pw : ph;
  const mT = num(s["--print-margin-top"]), mR = num(s["--print-margin-right"]), mB = num(s["--print-margin-bottom"]), mL = num(s["--print-margin-left"]);
  const innerW = W - mL - mR, innerH = H - mT - mB, gap = mL + mR, unit = innerW + gap;
  const st = doc.style;
  st.transform = "none";
  st.padding = `${mT}mm ${mR}mm ${mB}mm ${mL}mm`;
  st.height = innerH + "mm"; st.columnGap = gap + "mm"; st.columnWidth = "auto"; st.columnCount = "1"; st.width = innerW + "mm";
  const mmPx = 96 / 25.4;
  const extent = doc.scrollWidth - mL * mmPx;                 // 第一輪：一欄寬、其餘溢出，量出總寬
  const n = Math.max(1, Math.round((extent + gap * mmPx) / (unit * mmPx)));
  st.columnCount = String(n); st.width = n * innerW + (n - 1) * gap + "mm";
  st.backgroundSize = `${unit}mm 100%`;
  doc.dataset.pages = n;
  updateTocPages(doc, unit * mmPx, mL * mmPx);
  fitSvgText(doc);
  const z = options.zoom / 100;
  st.transform = `scale(${z})`;
  scale.style.width = doc.offsetWidth * z + "px"; scale.style.height = doc.offsetHeight * z + "px";
  const info = $(".pp-pages"); if (info) info.textContent = `預覽共 ${n} 頁（${size} ${orient === "landscape" ? "橫式" : "直式"}）`;
}
// SVG 內文字：量出 svg 在紙上被放大的倍數（viewBox 寬 ÷ 顯示寬），存成 --svg-k，print.css 會把它乘進字級倍率
function fitSvgText(doc) {
  doc.querySelectorAll("svg[viewBox]").forEach((svg) => {
    const vb = svg.viewBox.baseVal, w = svg.getBoundingClientRect().width;
    if (vb && vb.width && w) svg.style.setProperty("--svg-k", (vb.width / w).toFixed(4));
  });
}
// 目錄頁碼：以預覽的分欄位置換算（一欄＝一頁；封面是第 1 頁，頁碼和 PDF 頁尾一致）。
// 注意：瀏覽器的 target-counter() 在列印時不會算出頁碼，所以只能用預覽換算——預覽必須和列印版面一致（例如收合段落要先展開）。
function updateTocPages(doc, unitPx, padLeftPx) {
  const base = doc.getBoundingClientRect().left;
  doc.querySelectorAll(".pp-toc__row").forEach((row) => {
    const key = row.dataset.ppTarget;
    const target = doc.querySelector(`[data-pp-anchor="${key}"]`) || doc.querySelector(`#pp-${row.dataset.ppWork}`);
    if (!target) return;
    const x = target.getBoundingClientRect().left - base - padLeftPx;
    row.querySelector(".pp-toc__pg").textContent = Math.floor((x + 2) / unitPx) + 1;
  });
}
window.addEventListener("resize", () => scheduleLayout());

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
  const dropSel = [".todo", "script", "noscript", "iframe", "[data-demo]", ".site-header", ".site-footer", ...(work.drop || [])];
  dropSel.forEach((sel) => main.querySelectorAll(sel).forEach((n) => (n.closest("section") && sel !== ".todo" && /^(#|\[data-demo|iframe)/.test(sel) ? n.closest("section") : n).remove()));
  // 含 demo 的整個 section 拿掉（#demo 這類）
  (work.drop || []).forEach((sel) => main.querySelectorAll(sel).forEach((n) => n.remove()));

  main.querySelectorAll(".reveal").forEach((n) => n.classList.add("is-visible"));
  if (work.titleZh) main.querySelectorAll("h1 .ygx-title__en").forEach((n) => { n.textContent = `${work.titleZh}　${n.textContent}`; });
  main.querySelectorAll("details").forEach((d) => { d.open = true; });   // 收合段落在紙上一律展開（預覽與列印才會一致，頁碼才準）
  (work.toc || []).forEach((t, i) => { if (t.anchor) main.querySelector(t.anchor)?.setAttribute("data-pp-anchor", `${work.key}-${i}`); });   // 目錄要量頁碼的位置（下一行會清掉所有 id）
  main.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));   // 避免不同頁的 id 撞名
  main.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });

  // 圖片槽（data-img）：檔案存在才放圖；不存在（還沒補圖）就整塊拿掉，不把「待補」佔位字印出來
  await Promise.all([...main.querySelectorAll("[data-img]")].map(async (slot) => {
    const img = await loadImg(slot.dataset.img);
    if (!img) { (slot.closest("figure") || slot).remove(); return; }
    img.className = "ph__img"; img.alt = slot.dataset.alt || ""; img.loading = "eager";
    slot.replaceChildren(img); slot.classList.add("has-img"); slot.removeAttribute("aria-hidden");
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
    if (a.classList.contains("btn")) a.remove(); else a.replaceWith(...a.childNodes);
  });
  main.querySelectorAll(".btn-row").forEach((r) => { if (!r.querySelector("a")) r.remove(); });
  main.querySelectorAll("a[target]").forEach((a) => a.removeAttribute("target"));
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
    return URL.createObjectURL(blob);
  } catch (e) {
    console.warn("3D 模型截圖失敗，改用備用圖：", e);
    return null;
  }
}

// ---------- 圖片瘦身 ----------
// Chrome 輸出 PDF 時會把 WebP／大圖以幾乎無損方式嵌入，整份檔案很容易超過 30MB。
// 這裡依「圖片在紙上實際的大小 × 解析度 (dpi)」縮小後，用 JPEG（有透明度的用 PNG）重新編碼再交給列印。
let optToken = 0;
async function optimizeImages(status) {
  const token = ++optToken;
  const s = settings();
  const dpi = num(s["--print-image-dpi"]) || 200, q = num(s["--print-image-quality"]) || 0.85;
  const imgs = [...document.querySelectorAll(".pp-doc img")];
  let done = 0, before = 0, after = 0;
  for (const img of imgs) {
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
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(src, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    let alpha = false; for (let i = 3; i < px.length; i += 4 * 7) if (px[i] < 250) { alpha = true; break; }
    if (!alpha) { ctx.globalCompositeOperation = "destination-over"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    const blob = await new Promise((ok) => c.toBlob(ok, alpha ? "image/png" : "image/jpeg", q));
    if (!blob) continue;
    if (token !== optToken) return;
    if (img.dataset.blobUrl) URL.revokeObjectURL(img.dataset.blobUrl);
    const url = URL.createObjectURL(blob);
    img.dataset.blobUrl = url;
    img.src = url; img.removeAttribute("srcset");
    after += blob.size; done++;
    if (done % 10 === 0) status(`圖片最佳化 ${done}/${imgs.length}…`);
  }
  await Promise.all(imgs.map((i) => (i.complete ? 1 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
  scheduleLayout();
  status(`完成：${imgs.length} 張圖片，最佳化後約 ${(after / 1048576).toFixed(1)} MB（不含文字與向量）。`);
}
let optTimer;
const scheduleOptimize = (status) => { clearTimeout(optTimer); optTimer = setTimeout(() => optimizeImages(status), 500); };

// ---------- 5. 組合整份文件 ----------
async function build(status) {
  const doc = $(".pp-doc");
  doc.replaceChildren();
  status("讀取網站內容…");
  const [home, ...pages] = await Promise.all([
    fetchMain("/").catch(() => null),
    ...WORKS.filter((w) => enabled.includes(w.key)).map((w) => fetchMain(w.url).then((r) => ({ ...r, work: w }))),
  ]);

  const works = [];
  for (const p of pages) {
    status(`整理：${p.work.key}…`);
    await cleanWork(p.work, p.main);
    const h1 = p.main.querySelector("h1");
    const title = h1 ? (h1.textContent.trim() || h1.querySelector("img")?.alt || p.work.key) : p.work.key;
    const lead = p.main.querySelector(".lead")?.textContent.trim() || "";
    const subs = [...p.main.querySelectorAll("h2")].map((h) => h.textContent.trim());
    const section = el("section", { class: "pp-work", id: "pp-" + p.work.key });
    section.append(...p.main.children);
    if (p.work.role) {
      const head = section.querySelector(".page-head");
      const box = el("aside", { class: "pp-role" }, `<h3>${p.work.role.title}</h3><p>${p.work.role.html}</p>`);
      (head && head.parentNode === section ? head : section.firstChild).after(box);
    }
    works.push({ key: p.work.key, title, lead, subs, section, toc: p.work.toc, work: p.work });
  }

  // 封面
  const heroLead = home && home.main.querySelector(".hero .lead")?.textContent.trim();
  const tagline = home && home.main.querySelector(".hero h1")?.textContent.replace(/\s+/g, "").trim();
  const cover = el("section", { class: "pp-cover" }, `
    <img class="pp-qr" src="/assets/images/print/site-qr.png" alt="作品集網站 QR Code：rubychenhaii.github.io" width="512" height="512">
    <p class="pp-eyebrow">Portfolio</p>
    <h1>${AUTHOR.replace(" ", "<br>")}</h1>
    <p class="pp-sub">${tagline || ""}${heroLead ? "<br>" + heroLead : ""}</p>
    <div class="pp-bar"></div>
    <p class="pp-meta">作品集 · ${new Date().getFullYear()}.${String(new Date().getMonth() + 1).padStart(2, "0")}　·　互動版本：${location.host}</p>`);
  doc.appendChild(cover);

  // 目錄
  if (options.toc) {
    const toc = el("section", { class: "pp-toc" }, `<p class="eyebrow">Contents</p><h2>目錄</h2>`);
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
  // 目錄用的錨點：給量頁碼的元素一個 id，PDF 裡目錄也能點過去
  doc.querySelectorAll("[data-pp-anchor]").forEach((n) => { n.id = "pp-" + n.dataset.ppAnchor; });
  // 互動風險圖：頁面是抓 HTML 來組的，腳本不會自動跑，這裡手動啟動（滑桿由 CSS 隱藏，只印預設狀態）
  if (doc.querySelector(".risk")) {
    if (!window.__riskInit) await new Promise((ok) => { const s = document.createElement("script"); s.src = "/assets/js/risk-chart.js"; s.onload = s.onerror = ok; document.head.appendChild(s); });
    doc.querySelectorAll(".risk").forEach((n) => window.__riskInit && window.__riskInit(n));
  }

  status("載入圖片…");
  await Promise.all([...doc.querySelectorAll("img")].map((i) => (i.complete ? 1 : new Promise((ok) => { i.onload = i.onerror = ok; }))));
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
    // 套用：先清掉現有的覆寫，再寫入這組的值，重新載入頁面讓面板與版面一起更新
    Object.keys(saved).filter((k) => k.startsWith("--")).forEach((k) => delete saved[k]);
    Object.entries(p.vars || {}).forEach(([k, v]) => { saved[k] = v; });
    enabled = (p.pages || []).filter((k) => WORKS.some((w) => w.key === k));
    options = { ...options, ...(p.opts || {}), preset: sel.value };
    persist(); location.reload();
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
  wrap.append(row2, row3);
  return wrap;
}

function buildPanel(rebuild) {
  const panel = el("div", { class: "pp-panel" });
  const head = el("div", { class: "pp-head" }, `<h1>作品集 PDF 輸出</h1><button type="button" aria-label="收合或展開視窗" title="收合／展開">−</button>`);
  const body = el("div", { class: "pp-body" });
  panel.append(head, body);
  body.innerHTML = `<p>這頁會讀取網站上目前的內容，排成可列印的版本。調整下方設定後，按「列印／另存 PDF」，在 Chrome 列印視窗：<strong>目的地選「另存為 PDF」</strong>、<strong>邊界選「預設」</strong>（尺寸與邊界已由本頁設定）、<strong>勾選「背景圖形」</strong>、<strong>關閉「頁首和頁尾」</strong>（本頁已有自己的頁碼）。</p>`;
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
  zm.querySelector("input").addEventListener("input", (e) => { options.zoom = +e.target.value; zm.querySelector("span").textContent = options.zoom + "%"; persist(); layoutPages(); });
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
  act.append(printBtn, reset, status);
  body.appendChild(act);
  return { panel, printBtn, setStatus: (t) => (status.textContent = t) };
}

// ---------- 啟動 ----------
(async function main() {
  const holder = el("div", { class: "pp-doc" });
  const stage = el("div", { class: "pp-stage" }), scaleBox = el("div", { class: "pp-scale" });
  scaleBox.appendChild(holder); stage.appendChild(scaleBox);
  let ui;
  let running = false, again = false;
  const rebuild = async () => {
    if (running) { again = true; return; }
    running = true; ui.printBtn.disabled = true;
    try { await build(ui.setStatus); } catch (e) { ui.setStatus("讀取失敗：" + e.message); console.error(e); }
    applySettings(); await optimizeImages(ui.setStatus); running = false; ui.printBtn.disabled = false;
    if (again) { again = false; rebuild(); }
  };
  ui = buildPanel(rebuild);
  document.body.append(ui.panel, stage);
  applySettings();
  window.addEventListener("beforeprint", applySettings);
  await rebuild();
  document.body.dataset.ready = "1";
})();
