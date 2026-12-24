import { STREET_CASES } from "../domain/cases";
import { STREET_PRESETS } from "../domain/presets";
import type { Dict } from "./zh";

const cache = new WeakMap<Dict, ReadonlyMap<string, string>>();

function builtIn(t: Dict): ReadonlyMap<string, string> {
  let names = cache.get(t);
  if (!names) {
    names = new Map([
      ...STREET_CASES.flatMap((c): [string, string][] => [
        [c.before.name, t.cases.schematicName(t.caseText[c.id].before)],
        [c.after.name, t.cases.schematicName(t.caseText[c.id].after)],
      ]),
      ...STREET_PRESETS.map((p): [string, string] => [p.design.name, t.presets[p.id].name]),
      ["自訂斷面", t.customDesign],
      ["自訂基準", t.customBaseline],
    ]);
    cache.set(t, names);
  }
  return names;
}

/** 內建模板與案例的名稱只在顯示時翻譯；使用者自己打的名稱原樣回傳 */
export function displayName(t: Dict, name: string): string {
  return builtIn(t).get(name) ?? name;
}
