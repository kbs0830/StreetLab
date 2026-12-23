import { z } from "zod";
import { SEGMENT_CATALOG } from "./catalog";
import { streetDesignSchema, type StreetDesign } from "./types";

export const MAX_DRAFTS = 50;
const STORE_VERSION = 1;

/** 草稿要能寫回網址，所以和網址解碼一樣拒收「沒有方向性的元件卻帶方向」 */
const draftSchema = z.object({
  id: z.string().min(1),
  savedAt: z.number(),
  design: streetDesignSchema.refine((design) =>
    design.segments.every((seg) => !seg.direction || SEGMENT_CATALOG[seg.kind].hasDirection),
  ),
});

export interface Draft {
  id: string;
  savedAt: number;
  design: StreetDesign;
}

export interface DraftStore {
  drafts: Draft[];
  /** 讀不懂的項目原樣留著，寫回時一起寫，不替使用者丟資料 */
  unreadable: unknown[];
}

const storeSchema = z.object({ version: z.literal(STORE_VERSION), drafts: z.array(z.unknown()) });

/** raw 為 null 代表還沒存過；整包讀不懂回 null（呼叫端不可覆寫） */
export function parseDraftStore(raw: string | null): DraftStore | null {
  if (raw === null) return { drafts: [], unreadable: [] };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const store = storeSchema.safeParse(json);
  if (!store.success) return null;

  const result: DraftStore = { drafts: [], unreadable: [] };
  const seen = new Set<string>();
  for (const item of store.data.drafts) {
    const draft = draftSchema.safeParse(item);
    if (draft.success && !seen.has(draft.data.id)) {
      seen.add(draft.data.id);
      result.drafts.push(draft.data);
    } else {
      result.unreadable.push(item);
    }
  }
  return result;
}

export function serializeDraftStore({ drafts, unreadable }: DraftStore): string {
  return JSON.stringify({ version: STORE_VERSION, drafts: [...drafts, ...unreadable] });
}
