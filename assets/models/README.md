# 3D 素材資料夾

網站用到的 **3D 模型**都放在這裡（`assets/models/`），圖片放在 [`assets/images/`](../images/README.md)。

## 格式

- 只用 **GLB**（`.glb`，單一檔案、含材質與貼圖）。從 Blender 匯出：File → Export → glTF 2.0，格式選 `glTF Binary (.glb)`，勾選 Apply Modifiers。
- 單檔建議 **5 MB 以內**（手機載入速度）。貼圖盡量 2048px 以內，面數壓低。
- 模型朝向：Blender 匯出預設 +Y Up 即可；請把模型原點放在底部中心附近，旋轉時才不會偏離畫面。

## 檔名清單

| 檔名 | 用在哪裡 | 狀態 |
| --- | --- | --- |
| `priorities-focus.glb` | Priorities Focus 頁的可拖曳 3D 標註 | Blender 建模版，含三組配色（Focus_Light 預設、Focus_Dark、De Stijl，用 glTF Material Variants），約 2.4 MB |
| `placeholder.glb` | 只給 demo 頁使用的佔位模型 | 可保留 |
| `yigouxue-venue.glb` | 衣構學頁的展場 3D 圖（可選，之後可換成可拖曳的 3D） | 可選 |

## 換上正式模型

放進 `priorities-focus.glb` 之後，需要改一行：`work/priorities-focus/index.html` 裡 `<annotated-model src="/assets/models/placeholder.glb" …>` 的 `src` 改成 `/assets/models/priorities-focus.glb`，並補上各標註點座標（用法見 `assets/js/annotated-model.js` 開頭註解）。這一步可以請 Claude 代做。
