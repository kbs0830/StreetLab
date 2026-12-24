import { z } from "zod";
import { SEGMENT_CATALOG } from "./catalog";
import { streetDesignSchema, type SegmentKind, type StreetDesign } from "./types";

/** 24 段的設計稿不到 4 KB，留寬一點 */
export const MAX_DESIGN_FILE_BYTES = 64 * 1024;
const FILE_VERSION = 1;

export type DesignFileError =
  | { id: "tooLarge" | "notJson" | "name" | "rowWidth" | "segmentCount" }
  | { id: "notDesign"; version: number }
  | { id: "kind" | "width" | "direction" | "segment"; at: number }
  | { id: "range"; at: number; kind: SegmentKind; widthM: number; minM: number; maxM: number }
  | { id: "noDirection"; at: number; kind: SegmentKind };

type ImportResult = { ok: true; design: StreetDesign } | { ok: false; error: DesignFileError };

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

function describeIssue(issue: z.core.$ZodIssue): DesignFileError {
  const [field, index, key] = issue.path;
  if (field === "name") return { id: "name" };
  if (field === "rowWidthM") return { id: "rowWidth" };
  if (field === "segments" && typeof index === "number") {
    const at = index + 1;
    if (key === "kind") return { id: "kind", at };
    if (key === "widthM") return { id: "width", at };
    if (key === "direction") return { id: "direction", at };
    return { id: "segment", at };
  }
  return { id: "segmentCount" };
}

function fail(error: DesignFileError): ImportResult {
  return { ok: false, error };
}

/**
 * 解析 .streetlab.json。除了 schema，也擋下編輯器調不出來的寬度與方向。
 */
export function parseDesignFile(text: string): ImportResult {
  if (text.length > MAX_DESIGN_FILE_BYTES) return fail({ id: "tooLarge" });

  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return fail({ id: "notJson" });
  }

  const file = fileSchema.safeParse(json);
  if (!file.success) {
    const [head, ...rest] = file.error.issues[0]!.path;
    if (head !== "design" || rest.length === 0) {
      return fail({ id: "notDesign", version: FILE_VERSION });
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
    const at = i + 1;
    const { kind, widthM } = seg;
    const { minWidthM: minM, maxWidthM: maxM } = spec;
    if (widthM < minM || widthM > maxM) return fail({ id: "range", at, kind, widthM, minM, maxM });
    if (seg.direction && !spec.hasDirection) return fail({ id: "noDirection", at, kind });
  }
  return { ok: true, design: parsed.data };
}
