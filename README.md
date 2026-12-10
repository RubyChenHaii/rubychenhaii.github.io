# 陳昱任 Ruby Chen — 作品集網站

網址：<https://rubychenhaii.github.io>

純 HTML / CSS / JavaScript 的靜態網站，部署在 GitHub Pages。

## 授權

本儲存庫**不是**開源專案，保留一切權利（見 [LICENSE](LICENSE)），並依內容類型分別規範如下：

| 內容 | 授權 |
| --- | --- |
| 作品內容：文字、圖片、影像、3D 模型、設計稿 | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant)（姓名標示、非商業性、禁止改作） |
| 網站程式碼：HTML、CSS、JavaScript | [PolyForm Strict 1.0.0](LICENSES/PolyForm-Strict-1.0.0.md) |
| GymReco、GymStats、GymSuite 等 App | 獨立專案，各自採用自己的授權（例如 MIT），不受本儲存庫約束 |
| 衣構學 | 三位創作者共同擁有；網站僅列名，不公開組員照片 |

## 結構

```
index.html              首頁
about/                  關於
work/gymsuite/          GymSuite（整合 GymReco、GymStats）
work/gym/               舊網址，轉址到 work/gymsuite/
demo/                   <annotated-model> 3D 標註元件範例（開發用，noindex）
assets/css/tokens.css  設計變數（顏色、字體、寬度、圓角）：想全站調色或換字體，只改這個
assets/css/base.css    全站共用元件（導覽列、按鈕、卡片、頁尾、淡入…）
assets/css/home.css    首頁專用
assets/css/project.css 所有作品頁共用（標題區、草圖對照、系統圖…）
assets/css/about.css、gymsuite.css、yigouxue.css、priorities.css   單頁專用
assets/css/annotated-model.css  3D 標註元件（Priorities 頁用）
assets/js/main.js       捲動淡入、手機外框 demo 切換
assets/js/annotated-model.js   3D 標註元件（用法在檔案開頭註解）
assets/images/          所有圖片（檔名清單見 assets/images/README.md）
assets/models/          GLB 模型（檔名清單見 assets/models/README.md）
```

## 本機預覽

```sh
python3 -m http.server 8000
# 開啟 http://localhost:8000
```

頁面路徑都用根目錄絕對路徑（`/assets/...`），請從專案根目錄啟動伺服器。

## 待補內容

頁面中以橘色虛線框標示的 `.todo` 區塊都是待補內容，上線前請全部處理並刪除。
另外：首頁的 Email、CV 連結，以及各頁圖片與 3D 模型（照 `assets/images/README.md`、`assets/models/README.md` 的檔名放進去即可）。

## CSS 架構規則（新增樣式請照這個放）

每頁載入順序：`tokens.css` → `base.css` → `home.css` 或 `project.css` → 該頁自己的檔案。

1. 顏色、字體、間距、圓角先加到 `tokens.css` 變成變數，其他檔案只用 `var(--…)`，不要寫死數值。
2. 兩頁以上共用的放 `base.css`（全站）或 `project.css`（作品頁）；首頁專用放 `home.css`。
3. 只有一頁用到的放該頁自己的檔案（`gymsuite.css`、`yigouxue.css`…）。新頁面就新增 `頁名.css`。
4. 不在 HTML 裡寫 `<style>`；一次性的小微調可以暫時用 inline style。

### 文字行寬

行寬有三組固定值，定義在 `tokens.css`：`--measure-narrow`（28em）、`--measure`（40em，標準）、`--measure-wide`（56em）。在文字區塊加上 class 即可套用：`measure-narrow`、`measure`、`measure-wide`，或 `measure-none`（不限寬）。`.lead` 與 `.prose` 預設使用標準值；一般 `<p>` 不限寬。

## 輸出 PDF 作品集

開啟 `/print/`（本機：`python3 -m http.server 8000` 後開 `http://localhost:8000/print/`）。這頁會讀取目前網站上的各作品頁，去掉導覽列、影片、3D 模型、線上 demo 與「待補」註解，排成可直接列印的版本；網站更新後重新開啟即為最新版。

- 順序與要收錄的作品：`assets/js/print.js` 最上方的 `WORKS`。
- 邊界、間距、字級、圖片解析度等預設值：`assets/css/tokens.css` 最下方的 `--print-*` 變數；頁面上的面板也可以暫時調整。
- 版面規則：`assets/css/print.css`（只作用於 `/print/`）。
