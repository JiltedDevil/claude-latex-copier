# Claude LaTeX Copier

在 [claude.ai](https://claude.ai) 對話頁面中，點擊任何 Claude 回應裡的數學公式，
即可自動把原始 LaTeX 複製到剪貼簿，並以行內格式 `$...$` 包裝。

例如點擊渲染後的 $E = mc^2$ → 剪貼簿得到 `$E = mc^2$`。

---

## 安裝（未上架，需手動載入）

適用於 **Brave** / **Chrome** / **Edge** 等 Chromium 系列瀏覽器。

1. 打開瀏覽器，網址列輸入：
   - Brave: `brave://extensions`
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
2. 右上角開啟「**開發人員模式**」(Developer mode)
3. 點擊左上「**載入未封裝項目**」(Load unpacked)
4. 選擇本專案資料夾（包含 `manifest.json` 的那層）
5. 確認擴充功能列表出現「Claude LaTeX Copier」且為啟用狀態

之後造訪 `https://claude.ai/*` 任何頁面即會自動生效。修改原始碼後，
回到擴充功能頁點該擴充上的「重新載入」(reload) 圖示即可套用。

---

## 使用方式

1. 在 claude.ai 開啟一段含有數學公式的對話
2. 滑鼠移到公式上 → 背景變淡藍色、游標變成手指圖示
3. **單擊** → 自動複製 `$LaTeX$` 到剪貼簿，公式上方浮現 "Copied!" 提示（1.2 秒後消失）
4. 想選取公式裡的文字？正常拖曳即可（位移 > 5px 視為拖曳，不會觸發複製）

---

## 開發 / 除錯

### 觀察 content script 的 console

content script 的 `console.log` / `console.warn` 會出現在 **claude.ai 頁面本身的 DevTools**，不在擴充功能頁。

1. 在 claude.ai 頁面按 `F12`（或右鍵 → 檢查）
2. 切到 **Console** 分頁
3. 左上方的「Top」下拉框可以切換 context；content script 預設就在 `top` (主 frame)，多半不需要切

擴充功能本身若有 service worker / background 錯誤，要從擴充功能管理頁的「檢視服務工作模式」連結進入。本擴充沒有 background script，所以基本上只看 claude.ai 頁面 console 即可。

### 改完原始碼怎麼套用

1. 編輯 `content.js` / `content.css` / `manifest.json`
2. 回到 `brave://extensions`，找到本擴充，點 **重新載入** 圖示（圓形箭頭）
3. 回 claude.ai 分頁，按 `Ctrl+R` 重新整理頁面（content script 不會自動重新注入到既有分頁）

### 確認 MutationObserver 真的有抓到

在 console 執行：
```js
document.querySelectorAll('.katex[data-latex-copier-attached]').length
```
得到的數字 = 已綁定點擊事件的公式數。應該等於頁面上 `.katex` 元素總數。

---

## 測試建議

請 Claude 產出一個包含公式的回應，最快驗證方式是丟下面這類 prompt：

> 「請用 LaTeX 寫出二次方程式的解、Maxwell 方程組、以及一個矩陣乘法範例。」

或更精準地包含行內與區塊兩種公式：

> 「給我一個包含行內公式 $a^2+b^2=c^2$ 和區塊公式（例如歐拉恆等式）的解釋。」

驗證項目：
- ✅ 行內公式 (`.katex`) 可以點擊複製
- ✅ 區塊公式 (`.katex-display` 包住的 `.katex`) 可以點擊複製，內容是內層 LaTeX 不含 `\displaystyle`
- ✅ 按住公式並拖曳選取文字 → 不會誤觸發複製
- ✅ Tooltip "Copied!" 出現在公式正上方且 1.2 秒淡出
- ✅ 對 `Ctrl+V` 或 `Cmd+V` 貼到任意文字編輯器，得到 `$...$` 包裝的 LaTeX

---

## 已知限制

- **僅支援 KaTeX 渲染的公式**。claude.ai 目前用 KaTeX，但若未來改用 MathJax / 圖片 / 其他渲染器，此擴充會失效（不會抓到 `<annotation encoding="application/x-tex">`）。
- **永遠用行內 `$...$` 包裝**。即使原始公式是區塊（`\[ ... \]` 或 `$$...$$`），複製出來的也是 `$...$`。如有需要可手動把 `$` 改成 `$$`。
- **`stopPropagation` 可能影響 claude.ai 原生互動**。例如若 claude.ai 有「點擊頁面其他位置關閉選單」的設計，點擊公式可能不會關閉那些選單。實務上使用沒明顯感受，但記在這裡。
- **不支援鍵盤觸發**。只有滑鼠點擊會觸發複製。
- **clipboard API 在頁面失焦時可能失敗**，已 fallback 到 `document.execCommand('copy')`，但極端情況下兩者都失敗會看到 "Copy failed" tooltip。

---

## 檔案結構

```
.
├── manifest.json         # MV3 設定
├── content.js            # 主邏輯：MutationObserver、事件綁定、複製、tooltip
├── content.css           # hover 樣式 + tooltip 樣式
├── icons/
│   ├── icon.svg          # 設計源檔（128×128 viewBox）
│   ├── icon16.png        # 工具列 / 擴充功能列表小圖
│   ├── icon48.png        # 擴充功能管理頁
│   └── icon128.png       # Chrome Web Store / 詳細頁
└── README.md
```

---

## 圖示替換

`icons/*.png` 是用 PowerShell + System.Drawing 程式化生成的**佔位圖示**，
品質僅夠識別用途，建議正式發佈前替換為設計師繪製的版本。

替換時保留檔名與尺寸即可（16×16、48×48、128×128，PNG 格式）。
源檔 [icons/icon.svg](icons/icon.svg) 可作為設計起點。

---

## 授權

尚未指定。本擴充為個人工具用途，無第三方依賴。
