const STORAGE_KEY = "streetlab-theme";
const CHANGE_EVENT = "streetlab-theme-change";

export type ThemeChoice = "auto" | "light" | "dark";

/** 首屏繪製前執行（見 layout.tsx），避免先閃一下錯的配色 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("${STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function readTheme(): ThemeChoice {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : "auto";
}

/** 選到和系統相同的配色時存成 auto，之後就繼續跟著系統 */
export function saveTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === "auto") delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    if (choice === "auto") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // 瀏覽器不讓存（例如封鎖網站資料）時，只在這次瀏覽有效
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
