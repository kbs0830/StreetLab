import { Suspense } from "react";
import { EmbedView } from "@/components/EmbedView";
import { resolveBaseline } from "@/domain/baseline";
import { buildShareQuery, resolveDesign } from "@/domain/deep-link";
import { DEFAULT_PRESET } from "@/domain/presets";
import { encodeStreetParams } from "@/domain/url-codec";
import type { Dict } from "@/i18n/zh";
import { sitePath } from "../site";
import type { SearchParams } from "./metadata";

/** 唯讀嵌入頁：參數與首頁相同，在伺服器端解析完才交給畫面 */
export async function EmbedPage({ t, searchParams }: { t: Dict; searchParams: SearchParams }) {
  const query = await searchParams;
  const read = (key: string) => [query[key]].flat()[0] ?? null;

  const current = resolveDesign({
    w: read("w"),
    s: read("s"),
    preset: read("preset"),
    name: read("name"),
  });
  const baseline = resolveBaseline({
    cmp: read("cmp"),
    bw: read("bw"),
    bs: read("bs"),
    bn: read("bn"),
  });
  // 沒指定對照基準時比預設模板；兩者相同就沒有東西可切換
  const sameAsDefault =
    encodeStreetParams(current.design).s === encodeStreetParams(DEFAULT_PRESET.design).s;
  const before = baseline.enabled || !sameAsDefault ? baseline.design : null;

  const notices = [
    current.unknownPreset && ("unknownPreset" as const),
    current.invalidQuery && ("invalidQuery" as const),
    baseline.invalid && ("invalidBaseline" as const),
  ].filter((id) => id !== false);

  return (
    <main>
      <Suspense>
        <EmbedView
          design={current.design}
          before={before}
          editorHref={`${sitePath(t.home)}?${buildShareQuery(current.design, baseline.enabled ? baseline : null)}`}
          notices={notices}
        />
      </Suspense>
    </main>
  );
}
