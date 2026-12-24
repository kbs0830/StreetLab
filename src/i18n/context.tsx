"use client";

import { createContext, use } from "react";
import type { Dict } from "./zh";

export const I18nContext = createContext<Dict | null>(null);

export function useT(): Dict {
  const dict = use(I18nContext);
  if (!dict) throw new Error("缺少語系 Provider");
  return dict;
}
