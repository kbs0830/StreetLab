"use client";

import { useState, type ComponentProps } from "react";

interface DraftInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "onBlur"> {
  value: string;
  onCommit: (text: string) => void;
}

/**
 * 輸入途中允許暫時無效的內容（例如要打 25 時的「2」、清空名稱），
 * 由 onCommit 決定是否採用；離開欄位後顯示回實際值。
 */
export function DraftInput({ value, onCommit, ...rest }: DraftInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...rest}
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(e.target.value);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
