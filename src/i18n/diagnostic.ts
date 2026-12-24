import type { Diagnostic } from "../domain/types";
import type { Dict } from "./zh";

export function diagnosticText(t: Dict, d: Diagnostic): { title: string; detail: string } {
  // 表格的鍵就是 id，型別上無法由聯集對回各自的函式
  const build = t.diagnostics[d.id] as (value: Diagnostic) => { title: string; detail: string };
  return build(d);
}
