"use client";

// 一個語系一個進入點，瀏覽器只下載目前語言的字典
import type { ReactNode } from "react";
import { I18nContext } from "../context";
import { en } from "../en";

export function EnProvider({ children }: { children: ReactNode }) {
  return <I18nContext value={en}>{children}</I18nContext>;
}
