# StreetLab MVP v0.1 規格書

## 1. 產品定位

StreetLab 是一個面向台灣都市街道的**互動式路權分配與人本交通試算工具**。
使用者可在單一頁面選擇台灣常見都市道路寬度（`12m`、`15m`、`20m`、`30m` 或自訂 `8–40m`），增減並調整各街道元件寬度，即時看到：

1. **斷面剖面視覺化（SVG）**：清楚標示每個元件的名稱、公尺寬度、總寬度與剩餘／超出的路權。
2. **空間運人效率**：各運具每小時最大運人量（雙向合計，人／小時）對比。
3. **行人與安全診斷**：有效人行道淨寬、Pedestrian LOS、高齡者／成人過街秒數、法規與工程風險提示。
4. **改善前後對照（Before / After）**：支援同一路權寬度的前後差異比較，並透過網址或圖片分享。

## 2. MVP 範圍界線（避免範圍膨脹）

### 包含（v0.1）
- 路權寬度選擇（12m / 15m / 20m / 30m / 自訂 8–40m，步進 `0.25m` 或 `0.5m`）
- 14 種台灣在地化街道元件：
  - 行人：`sidewalk`（實體人行道）、`marked-sidewalk`（標線型人行道）、`arcade`（騎樓）、`buffer`（設施／植栽帶）、`refuge-island`（中央庇護島）
  - 慢車：`bike-lane-protected`（實體分隔自行車道）、`bike-lane-painted`（標線自行車道）
  - 大眾運輸：`bus-lane`（公車專用道）、`lrt-lane`（輕軌路權）
  - 機動車與路側：`motor-lane`（汽機車車道）、`scooter-lane`（機車道）、`left-turn-lane`（左轉專用道）、`curb-zone`（停車格／臨停卸貨避車彎）、`bus-bay`（公車停靠彎）
- 6 組預設情境（高雄 20m 現況、高雄 20m 人本改善、15m 通學路改善、30m 高雄輕軌幹道、日本福岡 20m、荷蘭 20m）
- 步行遮蔭與透水比例、案例庫（示意斷面）與 5 關改造挑戰（`docs/MODEL.md` §5、§6）
- 純函式計算引擎（`src/domain/metrics.ts`）＋ 完整單元測試
- URL 編碼分享（`?w=20&s=...`）與改善前後對照模式
- 一鍵匯出高解析 SVG / PNG 分享圖卡
- 完整鍵盤操作（取代純滑鼠拖曳，符合 WCAG 2.2 2.5.7 Dragging Movements）

### 暫不包含（留待 v0.2+）
- 會員登入／雲端存檔（設計存在 URL；`localStorage` 只記深淺色設定與草稿匣，復原紀錄只留在記憶體）
- 路口轉向微觀動畫（由姐妹專案 `SignalForge` 負責）
- 多語完整翻譯（v0.1 先以台灣繁體中文＋英文專業術語雙標為主，預留 i18n 結構）

## 3. URL 狀態格式（`src/domain/url-codec.ts`）

使用簡潔、人類可讀且可防呆驗證的格式：

```text
?w=20&s=sw:2.5,bf:0.75,bp:1.5,ml:3.0,ri:2.0,ml:3.0,cz:2.0,bp:1.5,bf:0.75,sw:3.0
```

- `ch`：進行中的挑戰代號；不認得的值忽略

- `w`：總路權寬度（公尺，範圍 `8`–`40`）
- `s`：由左至右的元件序列，每項為 `<短代碼>:<寬度公尺>`，車道可再加 `:<方向>`（`u` 上行、`d` 下行、`b` 雙向共用；省略代表依位置自動判斷）
- 匯入時全面經由 Zod schema 驗證；非法值自動退回預設模板而不崩潰。

### 深層連結與嵌入頁

- `?preset=<模板 id>`：沒有 `w`／`s` 時載入該模板，`name` 可覆蓋名稱；有 `w`／`s` 時以 `w`／`s` 為準。編輯後網址改寫成 `w`／`s` 並移除 `preset`。`cmp=<模板 id>` 指定對照基準。不存在的 id 退回預設模板並在畫面告知。
- `/embed`：同一組參數的唯讀頁（斷面圖、運人容量、高齡者過街秒數、行人 LOS、改善前後切換、開啟完整編輯器的連結），標記 `noindex`。沒有指定對照基準時比預設模板；目前設計就是預設模板時不顯示切換。
- 框架嵌入：只有路徑完全等於 `/embed` 時，CSP `frame-ancestors` 放行 `'self'`、`https://kbs0830.com`、`https://www.kbs0830.com`，且不送 `X-Frame-Options`；其他路徑一律 `frame-ancestors 'none'` 加 `X-Frame-Options: DENY`（`src/proxy.ts`）。
- `robots.txt`、`sitemap.xml` 與首頁的 `WebApplication` JSON-LD。

### 本機草稿匣、設計檔與列印報告

- 草稿匣存在 `localStorage` 的 `streetlab-drafts`（`{version: 1, drafts}`，上限 50 份）：儲存、載入（可用「復原」退回）、重新命名、刪除（可復原）、設為對照基準。讀不懂的資料不覆寫。
- `.streetlab.json`：`{version: 1, design}`，上限 64 KB。匯入時 id 重新編號，並拒收編輯器調不出來的寬度與行車方向。
- 列印／PDF 報告：只用 `@media print` 與 `window.print()`，A4、固定淺色；含改善前後斷面圖、分運具運人容量、過街時間與 LOS、診斷與出處、公式、免責聲明與分享網址的 QR Code（網址太長時只印文字）。進階模型參數不在分享網址裡。

## 4. 驗收標準（Definition of Done）

1. 所有預設模板的元件寬度總和精確等於其宣告的 `rowWidthM`（單元測試保證）。
2. 計算指標在 `src/domain/metrics.test.ts`、診斷規則在 `src/domain/diagnostics.test.ts` 有邊界測試覆蓋。
3. 編輯器可在 375px 手機與 1440px 桌機流暢操作，支援鍵盤左移／右移／加減寬度／刪除。
4. `pnpm check`（`tsc --noEmit` + `oxlint` + `vitest run`）與 `pnpm build` 零錯誤通過。
