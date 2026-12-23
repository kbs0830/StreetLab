import { z } from "zod";
import { SEGMENT_CATALOG } from "./catalog";
import { streetDesignSchema, type StreetDesign } from "./types";

/** 24 段的設計稿不到 4 KB，留寬一點 */
export const MAX_DESIGN_FILE_BYTES = 64 * 1024;
const FILE_VERSION = 1;

type ImportResult = { ok: true; design: StreetDesign } | { ok: false; error: string };

export function serializeDesignFile(design: StreetDesign): string {
  return `${JSON.stringify({ version: FILE_VERSION, design }, null, 2)}\n`;
}

/** 檔名裡不能出現的字元換成底線 */
export function designFileName(name: string): string {
  // oxlint-disable-next-line no-control-regex
  const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim();
  return `${safe || "design"}.streetlab.json`;
}

/** 匯入檔的外層；id 一律重新編號，所以這裡不讀 */
const fileSchema = z.object({
  version: z.literal(FILE_VERSION),
  design: z.object({
    name: z.string().trim(),
    rowWidthM: z.number(),
    segments: z.array(z.record(z.string(), z.unknown())).max(24),
  }),
});

function describeIssue(issue: z.core.$ZodIssue): string {
  const [field, index, key] = issue.path;
  if (field === "name") return "設計名稱需為 1 到 80 個字。";
  if (field === "rowWidthM") return "路權寬度需為 8 到 40 公尺。";
  if (field === "segments" && typeof index === "number") {
    const at = `第 ${index + 1} 段`;
    if (key === "kind") return `${at}的元件種類無法辨識。`;
    if (key === "widthM") return `${at}的寬度不是有效的數字。`;
    if (key === "direction") return `${at}的行車方向無法辨識。`;
    return `${at}的內容格式不正確。`;
  }
  return "街道元件需為 1 到 24 段。";
}

function fail(error: string): ImportResult {
  return { ok: false, error };
}

/**
 * 解析 .streetlab.json。除了 schema，也擋下編輯器調不出來的寬度與方向。
 */
export function parseDesignFile(text: string): ImportResult {
  if (text.length > MAX_DESIGN_FILE_BYTES) return fail("檔案超過 64 KB，不是 StreetLab 設計稿。");

  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return fail("檔案內容不是 JSON，無法讀取。");
  }

  const file = fileSchema.safeParse(json);
  if (!file.success) {
    const [head, ...rest] = file.error.issues[0]!.path;
    if (head !== "design" || rest.length === 0) {
      return fail(`不是 StreetLab 設計稿：需要 version 為 ${FILE_VERSION} 與完整的 design 內容。`);
    }
    return fail(describeIssue({ ...file.error.issues[0]!, path: rest }));
  }

  const { design } = file.data;
  const parsed = streetDesignSchema.safeParse({
    ...design,
    segments: design.segments.map((seg, i) => ({ ...seg, id: `i${i + 1}` })),
  });
  if (!parsed.success) return fail(describeIssue(parsed.error.issues[0]!));

  for (const [i, seg] of parsed.data.segments.entries()) {
    const spec = SEGMENT_CATALOG[seg.kind];
    const at = `第 ${i + 1} 段（${spec.zh}）`;
    if (seg.widthM < spec.minWidthM || seg.widthM > spec.maxWidthM) {
      return fail(`${at}寬度 ${seg.widthM} m，超出可調範圍 ${spec.minWidthM} 到 ${spec.maxWidthM} m。`);
    }
    if (seg.direction && !spec.hasDirection) {
      return fail(`${at}沒有行車方向，檔案卻指定了方向。`);
    }
  }
  return { ok: true, design: parsed.data };
}
