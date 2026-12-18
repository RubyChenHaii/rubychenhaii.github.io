/* ==========================================================================
   <annotated-model>：可拖曳旋轉的 3D 模型 + SVG 指引線標註
   --------------------------------------------------------------------------
   用法（需要先載入 model-viewer、annotated-model.css 與這支 js）：

     <annotated-model src="/assets/models/xxx.glb" alt="模型說明"
                      poster="/assets/images/priorities-focus/poster.webp" auto-rotate>
       <annotation position="0m 0.5m 0.1m" normal="0 1 0" side="right"
                   title="實體旋鈕">轉動切換任務</annotation>
       <annotation position="-0.28m 0.52m 0.28m" side="left" title="按鈕">…</annotation>
     </annotated-model>

   屬性：
     src          GLB 模型路徑（必填）
     alt          無障礙文字說明
     poster       載入前顯示的靜態圖（可省略；手機建議給）
     auto-rotate  自動緩慢旋轉（使用者開啟「減少動態」時會自動關掉）
     camera-orbit 預設視角，格式同 model-viewer，例如 "30deg 70deg auto"
   <annotation> 屬性：
     position  模型座標（x y z，單位 m，model-viewer 格式）
     normal    該點的表面法線，預設 "0 1 0"，用來判斷熱點是否被模型擋住
     side      標註文字放在 left 或 right，預設 right
     title     標註標題（內文寫在標籤裡面）

   怎麼取得 position：在 model-viewer 裡點模型表面，用
   modelViewer.positionAndNormalFromPoint(x, y) 可以得到座標與法線
   （或開 demo 頁，點模型就會在 console 印出可以直接貼的屬性）。
   ========================================================================== */

const MV_SRC = "https://unpkg.com/@google/model-viewer@4.0.0/dist/model-viewer.min.js";

// 只載入一次 model-viewer
let mvPromise;
function loadModelViewer() {
  if (customElements.get("model-viewer")) return Promise.resolve();
  if (!mvPromise) {
    mvPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = MV_SRC;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return mvPromise;
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const SVG_NS = "http://www.w3.org/2000/svg";

class AnnotatedModel extends HTMLElement {
  connectedCallback() {
    if (this._built) return;
    this._built = true;

    // 1. 先把 <annotation> 的內容讀出來，再清空
    this._items = [...this.querySelectorAll("annotation")].map((el, i) => ({
      n: i + 1,
      position: el.getAttribute("position"),
      normal: el.getAttribute("normal") || "0 1 0",
      side: el.getAttribute("side") === "left" ? "left" : "right",
      title: el.getAttribute("title") || "",
      text: el.innerHTML.trim(),
    }));
    this.textContent = "";

    // 2. 組出結構：左欄 | 舞台（model-viewer + 圓點） | 右欄，加上蓋住整個元件的 SVG
    this._left = this._el("div", "am__col am__col--left");
    this._right = this._el("div", "am__col am__col--right");
    this._stage = this._el("div", "am__stage");
    this._svg = document.createElementNS(SVG_NS, "svg");
    this._svg.setAttribute("class", "am__svg");
    this._svg.setAttribute("aria-hidden", "true");

    this._mv = document.createElement("model-viewer");
    this._mv.setAttribute("src", this.getAttribute("src") || "");
    this._mv.setAttribute("alt", this.getAttribute("alt") || "3D 模型");
    this._mv.setAttribute("camera-controls", "");
    this._mv.setAttribute("touch-action", "pan-y");      // 手機上垂直捲動不被模型吃掉
    this._mv.setAttribute("interaction-prompt", "none");
    this._mv.setAttribute("shadow-intensity", "1");
    this._mv.setAttribute("exposure", "1");
    this._mv.setAttribute("environment-image", "neutral");
    if (this.hasAttribute("variant-name")) this._mv.setAttribute("variant-name", this.getAttribute("variant-name"));
    if (this.hasAttribute("poster")) this._mv.setAttribute("poster", this.getAttribute("poster"));
    if (this.hasAttribute("camera-orbit")) this._mv.setAttribute("camera-orbit", this.getAttribute("camera-orbit"));
    if (this.hasAttribute("auto-rotate") && !reducedMotion.matches) this._mv.setAttribute("auto-rotate", "");
    this._stage.appendChild(this._mv);

    // 3. 每個標註 → 一顆圓點 + 一張文字卡片 + 一條線
    this._items.forEach((it) => {
      const dot = this._el("button", "am__dot");
      dot.slot = `hotspot-${it.n}`;
      dot.type = "button";
      dot.textContent = it.n;
      dot.setAttribute("aria-label", it.title);
      dot.dataset.position = it.position;
      dot.dataset.normal = it.normal;
      dot.dataset.visibilityAttribute = "visible";   // model-viewer 會依是否朝向鏡頭，開關 data-visible
      this._mv.appendChild(dot);

      const label = this._el("div", "am__label");
      label.dataset.n = it.n;
      label.style.setProperty("--am-n", it.n);
      label.innerHTML = `<strong>${it.title}</strong><span>${it.text}</span>`;
      (it.side === "left" ? this._left : this._right).appendChild(label);

      const line = document.createElementNS(SVG_NS, "line");
      const end = document.createElementNS(SVG_NS, "circle");
      end.setAttribute("r", "3");
      this._svg.append(line, end);

      it.dot = dot; it.label = label; it.line = line; it.end = end;
      label.addEventListener("mouseenter", () => dot.classList.add("is-active"));
      label.addEventListener("mouseleave", () => dot.classList.remove("is-active"));
    });

    this.append(this._left, this._stage, this._right, this._svg);
    const hint = this._el("p", "am__hint");
    hint.textContent = "拖曳旋轉・雙指或滾輪縮放";
    this.append(hint);

    // 4. 載入 model-viewer，並在每個畫面更新時重畫指引線
    // 接近畫面（提前 600px）才下載 model-viewer 與模型，首屏不被拖慢
    const go = () => loadModelViewer().then(() => this._start()).catch(() => {
      this._stage.innerHTML = '<p class="muted" style="text-align:center">3D 檢視器載入失敗，請重新整理。</p>';
    });
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver(([en]) => {
        if (en.isIntersecting) { near.disconnect(); go(); }
      }, { rootMargin: "600px 0px" });
      near.observe(this);
    } else go();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._ro && this._ro.disconnect();
  }

  _el(tag, cls) { const e = document.createElement(tag); e.className = cls; return e; }

  _start() {
    // 材質切換（glTF KHR_materials_variants）：模型有多組配色時，在舞台下方顯示按鈕
    const buildSwitcher = () => {
      const names = this._mv.availableVariants || [];
      if (names.length < 2 || this._switcher) return;
      const labels = { Focus_Light: "Light", Focus_Dark: "Dark" };
      const order = ["Focus_Light", "Focus_Dark"];
      const sorted = [...names].sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
      const cur = this._mv.variantName || sorted[0];
      this._switcher = this._el("div", "am__variants");
      this._switcher.setAttribute("role", "group");
      this._switcher.setAttribute("aria-label", "切換配色");
      sorted.forEach((n) => {
        const b = this._el("button", "am__variant");
        b.type = "button";
        b.textContent = labels[n] || n;
        b.setAttribute("aria-pressed", String(n === cur));
        b.addEventListener("click", () => {
          this._mv.variantName = n;
          this._switcher.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        });
        this._switcher.appendChild(b);
      });
      this.insertBefore(this._switcher, this.querySelector(".am__hint"));
    };
    this._mv.addEventListener("load", buildSwitcher);
    if (this._mv.loaded) buildSwitcher();   // 模型可能在 _start 之前就載完了

    // 開發用：點模型，在 console 印出可以直接貼進 <annotation> 的 position / normal
    this._mv.addEventListener("click", (e) => {
      if (!this.hasAttribute("debug")) return;
      const r = this._mv.getBoundingClientRect();
      const hit = this._mv.positionAndNormalFromPoint(e.clientX - r.left, e.clientY - r.top);
      if (hit) {
        const f = (v) => `${v.x.toFixed(3)}m ${v.y.toFixed(3)}m ${v.z.toFixed(3)}m`;
        console.log(`<annotation position="${f(hit.position)}" normal="${hit.normal.x.toFixed(2)} ${hit.normal.y.toFixed(2)} ${hit.normal.z.toFixed(2)}" title="">`);
      }
    });

    // 只有在畫面上時才每幀更新（省電）
    const loop = () => { this._update(); this._raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(this._raf);
      if (en.isIntersecting) loop();
    });
    io.observe(this);
  }

  // 把線的兩端接起來：一端是文字卡片靠模型那一側的中點，一端是圓點的畫面位置
  _update() {
    if (getComputedStyle(this._svg).display === "none") return;   // 窄螢幕不畫線
    const host = this.getBoundingClientRect();
    for (const it of this._items) {
      const visible = it.dot.hasAttribute("data-visible");
      it.label.classList.toggle("is-hidden", !visible);
      it.line.style.opacity = it.end.style.opacity = visible ? 1 : 0;

      const l = it.label.getBoundingClientRect();
      const d = it.dot.getBoundingClientRect();
      const x1 = (it.side === "left" ? l.right + 8 : l.left - 8) - host.left;
      const y1 = l.top + l.height / 2 - host.top;
      const x2 = d.left + d.width / 2 - host.left;
      const y2 = d.top + d.height / 2 - host.top;
      it.line.setAttribute("x1", x1); it.line.setAttribute("y1", y1);
      it.line.setAttribute("x2", x2); it.line.setAttribute("y2", y2);
      it.end.setAttribute("cx", x1);  it.end.setAttribute("cy", y1);
    }
  }
}

customElements.define("annotated-model", AnnotatedModel);
