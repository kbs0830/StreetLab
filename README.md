# StreetLab · 台灣人本街道斷面實驗室

> **道路寬度有限，分配方式決定了城市是為「車」還是為「人」設計。**

`StreetLab` 是一個面向台灣都市街道的人本交通斷面實驗室（免登入、純前端計算、網址即設計稿）。輸入一條常見的台灣路權寬度（12m、15m、20m、30m），用積木式編輯器重新分配人行道、庇護島、自行車道、公車／輕軌專用道、臨停卸貨區與車道寬度，即時對照：

- **每小時運人量（雙向合計與單向最大 PPHPD）**：小汽車 vs. 公車 vs. 輕軌 vs. 自行車 vs. 行人空間效率
- **行人淨寬與服務水準（Pedestrian LOS）**：依《市區道路及附屬工程設計標準》第 16 條檢查最小淨寬，LOS 門檻採《2022 年臺灣公路容量手冊》表 19.5，左右兩側分開評級
- **消防淨寬、開門區等法規診斷**：每條規則都能點開看條件、出處與查證狀態
- **安全穿越秒數與 Road Diet 診斷**：對比一般（`1.0 m/s`）與高齡者／推車（`0.8 m/s`）穿越時間，自動標出過寬車道、缺乏庇護島、缺少路側卸貨區等常見地雷
- **改善前後對照與跨國模板**：內建高雄 20m 現況→改善、15m 通學路、30m 輕軌幹道，以及日本福岡／荷蘭式街道同路權寬度對照

與姐妹專案 [SignalForge](https://github.com/kbs0830/SignalForge)（邊緣運算智慧號誌與路口微觀模擬）採同一套研究紀律：**所有規範數值與模型假設明確區分並標註出處，不編造法條與數據**（詳見 [docs/MODEL.md](docs/MODEL.md)）。

## 規劃與文件

- [docs/SPEC.md](docs/SPEC.md) — MVP v0.1 產品規格、架構邊界、URL 編碼與驗收條件
- [docs/MODEL.md](docs/MODEL.md) — 運輸學公式、法規出處與模型假設總表
- [CLAUDE.md](CLAUDE.md) — 開發規範與 AI 協作指引

## 快速開始

```bash
pnpm install
pnpm dev
```

驗證（型別檢查＋Lint＋單元測試一鍵完成）：

```bash
pnpm check
```

## 部署（Cloudflare Workers）

正式站 [street.kbs0830.com](https://street.kbs0830.com) 用 [vinext](https://github.com/cloudflare/vinext) 把同一份 Next.js 程式建成 Worker，設定在 `cloudflare.config.ts`。

```bash
pnpm build:vinext     # 建置
pnpm start:vinext     # 在本機的 Workers 執行環境預覽
pnpm exec cf auth login
pnpm deploy:vinext    # 建置並部署
```

`pnpm test:e2e` 預設測 Next.js 版；設環境變數 `E2E_TARGET=worker` 就改測 Worker 版，CI 兩種都跑。

## 技術棧

- **Framework**：Next.js 16（App Router、Turbopack）、React 19、TypeScript（嚴格模式）
- **Styling**：Tailwind CSS v4（`light-dark()` 淺／深色設計 token、日式簡約工程製圖風格）
- **Validation & URL State**：Zod v4、`nuqs`
- **Quality**：Vitest、Oxlint、Knip

## 授權

程式碼採 [MIT License](LICENSE.md)。你用本工具匯出的街道斷面圖與圖卡，可以自由用在簡報、報告與論文。

## 聯絡與作者

- Author：**PINGWEI LI**（[kbs0830.com](https://kbs0830.com)）
- Contact：[otemon.pcwork@gmail.com](mailto:otemon.pcwork@gmail.com)
