# CLAUDE.md — StreetLab

台灣人本街道斷面實驗室（獨立專案，與 `SignalForge` 互補：SignalForge 做號誌控制與路口微觀模擬，StreetLab 做街道斷面路權分配與運輸學試算）。

> 保持本檔精簡（< 4 KB）。詳細規格見 `docs/SPEC.md`，運輸公式與法規出處見 `docs/MODEL.md`。

---

## 不可違反的原則

1. **身分與隱私**：頁面、文件、`<title>`、OG 圖一律只使用 **PINGWEI LI**，不寫中文本名；聯絡信箱一律 `otemon.pcwork@gmail.com`。
2. **學術與法規誠實（比照 SignalForge）**：
   - 引用法規（《市區道路及附屬工程設計規範》、《2022 年臺灣公路容量手冊》、HCM、NACTO、日本《道路構造令》、荷蘭 CROW）時，**只寫實際查證過的條文與數值**。
   - 沒有原始一手文件佐證的參數，一律明確標註為 `模型假設（未查證）` 並記錄於 `docs/MODEL.md`，不可編造條號、表號或數據。
3. **純前端、免登入、網址即狀態**：核心計算放 `src/domain/` 純 TypeScript 函式（不依賴 React／瀏覽器 API），確保單元測試快速且未來可無痛抽換或編入 WASM。

---

## 設計方向

延續 `kbs0830.com` 的**日式簡約工程製圖感**（大量留白、細線、克制動態、單一強調色）：

| Token | 淺色 | 深色 | 用途 |
|---|---|---|---|
| `--bg` | `#fafaf8` | `#0f0f0d` | 主背景 |
| `--surface` | `#f0ede8` | `#1a1916` | 卡片／控制面板 |
| `--text` | `#1a1a1a` | `#eceae4` | 主文字 |
| `--muted` | `#6b6b6b` | `#9c9990` | 次要說明（需符合 WCAG AA ≥ 4.5:1） |
| `--accent` | `#2d5a8e` | `#6295cc` | 唯一強調色 |
| `--warn` | `#b45309` | `#f59e0b` | 僅用於安全／法規警告 |

- **Tailwind v4 規則**：主題 CSS 變數一律用小括號（`bg-(--accent)`、`text-(--muted)`），禁止方括號寫變數（`bg-[var(--accent)]`）。
- **無障礙基準**：以 **WCAG 2.2 AA** 為目標（焦點可見、鍵盤可完整操作拖曳與寬度增減、表單邊框對比 ≥ 3:1、尊重 `prefers-reduced-motion`）。
- **文案**：台灣繁體中文優先，雙語標題用 `中文 · English`，語氣克制客觀，避免浮誇驚嘆號。

---

## 技術棧與寫法規範

- **Next.js 16 + React 19 + TypeScript（`strict` + `erasableSyntaxOnly` + `verbatimModuleSyntax` + `noUncheckedIndexedAccess`）+ Tailwind CSS v4**
- **Zod v4**：所有序列化格式（URL 參數、匯入／匯出 JSON、預設模板）皆透過 Zod schema 驗證。
- **URL 狀態**：使用 `nuqs` 或 `src/domain/url-codec.ts`，禁止手寫 `history.replaceState(null, ...)` 洗掉 Next.js 路由狀態。
- **現代寫法**：不寫 `enum`／`namespace`／`forwardRef`；CSS 色彩優先使用 `light-dark()`；SVG 剖面圖優先用純宣告式元件以便直接匯出高解析 PNG/SVG。

---

## 目錄結構

```text
src/
  domain/         # 純運輸學與法規核心（零 React 依賴，必寫 Vitest 單元測試）
    types.ts      # 斷面與元件 Zod schema + 型別
    catalog.ts    # 各街道元件預設寬度、最小／最大寬度、運量參數與出處標記
    metrics.ts    # 運量、分側 LOS、穿越秒數
    diagnostics.ts, rules.ts  # 診斷與規則出處
    presets.ts    # 台灣（高雄 20m／15m 通學路／30m 輕軌）與日本／荷蘭對照模板
    url-codec.ts  # 精簡可分享的 URL 編解碼器
  components/     # UI 元件（SVG 斷面圖、積木編輯器、指標面板、Before/After 對照）
  app/            # Next.js App Router 頁面與 OG 圖
docs/
  SPEC.md         # MVP 規格與驗收標準
  MODEL.md        # 運輸學公式、參數出處與假設清冊
```

---

## 開發與驗證指令

每次提交前跑完單一驗證入口：

```bash
pnpm check        # typecheck (tsc --noEmit) + oxlint + vitest run
```

其他常用指令：
- `pnpm dev` — 本機開發伺服器
- `pnpm build` — 正式站建置檢查
- `pnpm test:unit` — 只跑單元測試
- `pnpm check:dead` — 用 `knip` 檢查未使用檔案與匯出
