/* 全站共用腳本：捲動淡入、手機外框 demo 切換 */

// ---------- 1. 捲動淡入：給元素加 class="reveal" 就會生效 ----------
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// ---------- 圖片槽 ----------
// 任何帶 data-img 的元素（.ph 佔位圖、.app-icon 圖示）：檔案存在才換成圖片，不存在就保留佔位內容。
// 所以只要把圖片放進 assets/images/ 並用指定檔名，不需要改 HTML。檔名清單見 assets/images/README.md。
document.querySelectorAll("[data-img]").forEach((slot) => {
  const img = new Image();
  img.className = "ph__img";
  img.alt = slot.dataset.alt || "";
  img.decoding = "async";
  img.onload = () => {
    slot.replaceChildren(img);
    slot.classList.add("has-img");
    slot.removeAttribute("aria-hidden");
  };
  img.src = slot.dataset.img;   // 404 時 onload 不會觸發，佔位內容原樣保留
});

// ---------- 2. 手機外框 demo ----------
// 結構：<div data-demo> 裡面有按鈕 [data-src][data-title]，以及一個 .phone__screen
// 按鈕的 data-src 是 demo 網址；沒有填（空字串）就顯示「待上線」佔位。
// iframe 在使用者第一次切到該 App 時才載入，避免一進頁面就抓三個 App。
document.querySelectorAll("[data-demo]").forEach((root) => {
  const tabs = [...root.querySelectorAll(".demo-tabs button")];
  const screen = root.querySelector(".phone__screen");
  const empty = screen.querySelector(".phone__empty");
  const openLink = root.querySelector("[data-demo-open]");
  let frame = null;

  function show(btn) {
    tabs.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    const src = btn.dataset.src;
    if (openLink) {
      openLink.href = btn.dataset.open || src || "#";   // 開新分頁用完整版網址（不帶 ?embed=1）
      openLink.setAttribute("aria-disabled", src ? "false" : "true");
    }
    if (!src) {                        // 還沒有 demo
      if (frame) frame.hidden = true;
      empty.hidden = false;
      empty.textContent = `${btn.textContent} 的 demo 將放在這裡`;
      return;
    }
    empty.hidden = true;
    if (!frame) {
      frame = document.createElement("iframe");
      frame.loading = "lazy";
      frame.setAttribute("allow", "fullscreen");
      screen.appendChild(frame);
    }
    frame.hidden = false;
    frame.title = `${btn.textContent} demo`;
    if (frame.getAttribute("src") !== src) frame.src = src;
  }

  tabs.forEach((b) => b.addEventListener("click", () => show(b)));
  show(tabs.find((b) => b.getAttribute("aria-pressed") === "true") || tabs[0]);
});

/* ---------- 造訪統計（GoatCounter，不使用 cookie）----------
   全站計入造訪；關於頁底的小數字是彩蛋，讀取失敗或尚未開放時整個隱藏。 */
(function () {
  if (/^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
  var gc = document.createElement('script');
  gc.async = true;
  gc.src = 'https://gc.zgo.at/count.js';
  gc.setAttribute('data-goatcounter', 'https://rubychenhaii.goatcounter.com/count');
  document.head.appendChild(gc);

  var out = document.querySelector('[data-visits]');
  if (!out) return;
  fetch('https://rubychenhaii.goatcounter.com/counter/TOTAL.json')
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (d) {
      var n = d && (d.count_unique || d.count);
      if (!n) return;
      out.textContent = '第 ' + String(n).replace(/\s/g, '') + ' 位訪客';
      out.hidden = false;
    })
    .catch(function () {});
})();
