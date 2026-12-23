import { parseDraftStore, serializeDraftStore, type DraftStore } from "@/domain/drafts";

const STORAGE_KEY = "streetlab-drafts";
const CHANGE_EVENT = "streetlab-drafts-change";

export type DraftsSnapshot =
  /** 伺服器端與 hydration 首次算繪 */
  | { state: "loading" }
  /** 瀏覽器不讓讀網站資料 */
  | { state: "blocked" }
  /** 有資料但讀不懂，不覆寫 */
  | { state: "corrupt"; raw: string }
  | ({ state: "ok" } & DraftStore);

export const LOADING_DRAFTS: DraftsSnapshot = { state: "loading" };
const BLOCKED: DraftsSnapshot = { state: "blocked" };

let cachedRaw: string | null | undefined;
let cached: DraftsSnapshot = LOADING_DRAFTS;

export function subscribeDrafts(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // 其他分頁改了草稿
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** useSyncExternalStore 要求內容沒變就回同一個物件 */
export function readDrafts(): DraftsSnapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return BLOCKED;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    const store = parseDraftStore(raw);
    cached = store ? { state: "ok", ...store } : { state: "corrupt", raw: raw ?? "" };
  }
  return cached;
}

/** 成功回 null，失敗回可以直接顯示的原因 */
export function writeDrafts(store: DraftStore): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, serializeDraftStore(store));
  } catch (error) {
    return error instanceof DOMException && error.name === "QuotaExceededError"
      ? "瀏覽器的儲存空間已滿，這次沒有存進去。請刪掉幾份草稿，或改用匯出 JSON 檔。"
      : "瀏覽器不允許儲存網站資料，這次沒有存進去。可以改用匯出 JSON 檔。";
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return null;
}

export function clearDrafts(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
