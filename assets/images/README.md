# 圖片素材資料夾

網站用到的**所有圖片**都放在這裡（`assets/images/`），3D 模型放在 [`assets/models/`](../models/README.md)。

## 怎麼用

1. 把圖片依下表的**資料夾與檔名**放進來（檔名要完全一致，含大小寫與副檔名）。
2. 推送後，頁面會自動顯示；檔案不存在時，頁面維持灰色佔位框，不會出現破圖。
3. 圖片會以「填滿裁切」方式放進固定比例的框，所以請盡量照表上的比例準備，重要內容放在畫面中央。
4. 想加更多張（例如作品照片 `photo-03.webp`）：複製頁面裡既有的那一格，改檔名即可。

## 格式與大小建議

| 類型 | 格式 | 建議 |
| --- | --- | --- |
| 照片、截圖、草圖 | WebP（JPG 也可，但要改檔名副檔名與 HTML） | 寬 1600px 以內，單檔 300 KB 以內 |
| App 圖示 | PNG | 512×512，方形、**不要自己切圓角**（網站會自動裁切） |

> 檔案副檔名會被寫進 HTML。如果你想用 `.jpg` 或 `.png` 取代下表的 `.webp`，請告訴 Claude 一次改完，或自行搜尋取代。

## 檔名清單

### `home/`：首頁作品卡片（比例 16:10）

| 檔名 | 內容 |
| --- | --- |
| `card-priorities-focus.webp` | Priorities Focus 的 3D 模型截圖 |
| `card-priorities.webp` | Priorities 介面畫面 |
| `card-gymsuite.webp` | GymSuite 代表圖 |
| `card-yigouxue.webp` | 衣構學展場照片（不含組員入鏡） |

### `gymsuite/`：GymSuite 頁

| 檔名 | 內容 | 比例／尺寸 |
| --- | --- | --- |
| `icon-gymsuite.png` | GymSuite 圖示（頁首，顯示最大） | 512×512 |
| `icon-gymreco.png` | GymReco 圖示 | 512×512 |
| `icon-gymstats.png` | GymStats 圖示 | 512×512 |
| `sketch-gymreco.webp` | GymReco 介面草圖 | 3:4 |
| `result-gymreco.webp` | GymReco 成品截圖 | 3:4 |
| `sketch-gymstats.webp` | GymStats 介面草圖 | 3:4 |
| `result-gymstats.webp` | GymStats 成品截圖 | 3:4 |

> 三個 App 的圖示 GymSuite 專案裡已有（`gymsuite/shell/icons/`：`icon-512.png`、`app-gymreco.png`、`app-gymstats.png`），可直接複製過來改名。

### `priorities/`：Priorities 頁

| 檔名 | 內容 | 比例 |
| --- | --- | --- |
| `ui-draft.webp` | 桌面版介面草稿（已放好） | 原圖 |
| `result-1.webp` | 成品截圖（草圖對照用） | 16:9 |
| `result-2.webp` | 完成後主要畫面截圖 | 16:9 |
| `demo-poster.webp` | 螢幕錄影封面圖（影片檔放 `assets/video/priorities-demo.mp4`，之後再建資料夾） | 16:9 |

### `priorities-focus/`：Priorities Focus 頁

| 檔名 | 內容 | 比例 |
| --- | --- | --- |
| `sketch-1.webp` | 草圖 1：整體造型 | 16:10 |
| `sketch-2.webp` | 草圖 2：旋鈕與按鈕位置 | 16:10 |
| `poster.webp` | 3D 模型載入前的封面圖（可選，手機建議給） | 與模型視角相同 |

### `yigouxue/`：衣構學頁（不放含組員本人入鏡的照片）

| 檔名 | 內容 | 比例 |
| --- | --- | --- |
| `plan-3d.webp` | Blender 展場 3D 圖（四視角，白底置中） | 4:3 |
| `built-photo.webp` | 展場實景照片 | 16:10 |
| `structure.webp` | 結構分解圖 | 16:10 |
| `booklet/01.webp` … `36.webp` | 讀本翻頁預覽（由 PDF 轉出，寬 900px） | A5 直式 |
| `photo-01.webp`、`photo-02.webp` … | 作品與展場照片（最多 10 張） | 1:1 |

### `about/`：關於頁

| 檔名 | 內容 | 比例 |
| --- | --- | --- |
| `portrait.webp` | 個人照片或工作桌照片（可選） | 1:1 |
