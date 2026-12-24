import { BASE_PATH } from "../site";
import type { Metadata } from "next";
import { EmbedView } from "@/components/EmbedView";
import { resolveBaseline } from "@/domain/baseline";
import { buildShareQuery, resolveDesign } from "@/domain/deep-link";
import { DEFAULT_PRESET } from "@/domain/presets";
import { encodeStreetParams } from "@/domain/url-codec";

export const metadata: Metadata = {
  title: "StreetLab 嵌入檢視",
  robots: { index: false, follow: true },
};

/** 唯讀嵌入頁：參數與首頁相同，在伺服器端解析完才交給畫面 */
export default async function EmbedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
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
    current.unknownPreset && "網址指定的模板不存在，已改用預設模板。",
    current.invalidQuery && "網址中的斷面參數格式無效，已自動退回預設模板。",
    baseline.invalid && "網址中的對照基準參數格式無效，已自動退回預設模板。",
  ].filter((text) => typeof text === "string");

  return (
    <main>
      <EmbedView
        design={current.design}
        before={before}
        editorHref={`${BASE_PATH || "/"}?${buildShareQuery(current.design, baseline.enabled ? baseline : null)}`}
        notices={notices}
      />
    </main>
  );
}
