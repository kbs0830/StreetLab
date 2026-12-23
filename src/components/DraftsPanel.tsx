"use client";

import { useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent } from "react";
import {
  designFileName,
  MAX_DESIGN_FILE_BYTES,
  parseDesignFile,
  serializeDesignFile,
} from "@/domain/design-file";
import { MAX_DRAFTS, type Draft, type DraftStore } from "@/domain/drafts";
import type { StreetDesign } from "@/domain/types";
import {
  clearDrafts,
  LOADING_DRAFTS,
  readDrafts,
  subscribeDrafts,
  writeDrafts,
} from "./drafts-store";

interface DraftsPanelProps {
  design: StreetDesign;
  /** 載入草稿或匯入檔案；由呼叫端記進復原紀錄 */
  onLoad: (design: StreetDesign) => void;
  onUseAsBaseline: (design: StreetDesign) => void;
}

const BUTTON =
  "min-h-10 rounded-sm border border-(--field-border) bg-(--bg) px-3 text-xs text-(--text) hover:border-(--accent) disabled:opacity-40";
const FIELD =
  "min-h-10 min-w-0 rounded-sm border border-(--field-border) bg-(--bg) px-2.5 text-xs text-(--text)";

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DraftsPanel({ design, onLoad, onUseAsBaseline }: DraftsPanelProps) {
  const snapshot = useSyncExternalStore(subscribeDrafts, readDrafts, () => LOADING_DRAFTS);
  /** null 代表沒改過，跟著目前設計的名稱 */
  const [saveName, setSaveName] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleted, setDeleted] = useState<{ draft: Draft; index: number } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean }>({
    text: "",
    error: false,
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const drafts = snapshot.state === "ok" ? snapshot.drafts : [];

  const report = (text: string) => setMessage({ text, error: false });
  const reportError = (text: string) => setMessage({ text, error: true });

  /** 以儲存區當下的內容為準再改，另一個分頁剛存的草稿才不會被蓋掉 */
  function update(change: (store: DraftStore) => Draft[] | string, done: string): boolean {
    const current = readDrafts();
    if (current.state !== "ok") {
      reportError("目前無法使用草稿匣。");
      return false;
    }
    const next = change(current);
    if (typeof next === "string") {
      reportError(next);
      return false;
    }
    const failure = writeDrafts({ drafts: next, unreadable: current.unreadable });
    if (failure) reportError(failure);
    else report(done);
    return !failure;
  }

  function handleSave(event: FormEvent) {
    event.preventDefault();
    const name = (saveName ?? design.name).trim();
    if (!name) {
      reportError("請先輸入草稿名稱。");
      return;
    }
    const draft: Draft = {
      id: `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      savedAt: Date.now(),
      design: { ...design, name },
    };
    const saved = update(
      (store) =>
        store.drafts.length >= MAX_DRAFTS
          ? `草稿匣最多 ${MAX_DRAFTS} 份，請先刪掉不用的。`
          : [draft, ...store.drafts],
      `已儲存草稿：${name}`,
    );
    if (saved) setSaveName(null);
  }

  function handleRename(event: FormEvent) {
    event.preventDefault();
    if (!renaming) return;
    const name = renaming.name.trim();
    if (!name) {
      reportError("草稿名稱不能空白。");
      return;
    }
    const done = update(
      (store) =>
        store.drafts.map((d) =>
          d.id === renaming.id ? { ...d, design: { ...d.design, name } } : d,
        ),
      `已重新命名為：${name}`,
    );
    if (done) setRenaming(null);
  }

  function handleDelete(draft: Draft) {
    let index = 0;
    const done = update((store) => {
      index = store.drafts.findIndex((d) => d.id === draft.id);
      return store.drafts.filter((d) => d.id !== draft.id);
    }, `已刪除草稿：${draft.design.name}`);
    if (done) {
      setDeleted({ draft, index });
      // 按鈕跟著草稿消失了，焦點移到儲存欄位
      nameRef.current?.focus();
    }
  }

  function handleUndoDelete() {
    if (!deleted) return;
    const done = update(
      (store) => store.drafts.toSpliced(Math.max(0, deleted.index), 0, deleted.draft),
      `已復原草稿：${deleted.draft.design.name}`,
    );
    if (done) {
      setDeleted(null);
      nameRef.current?.focus();
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // 清掉選取，同一個檔案修好後才能再選一次
    input.value = "";
    if (!file) return;
    if (file.size > MAX_DESIGN_FILE_BYTES) {
      reportError("匯入失敗：檔案超過 64 KB，不是 StreetLab 設計稿。");
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      reportError("匯入失敗：無法讀取這個檔案。");
      return;
    }
    const result = parseDesignFile(text);
    if (!result.ok) {
      reportError(`匯入失敗：${result.error}`);
      return;
    }
    onLoad(result.design);
    report(`已匯入：${result.design.name}。可用「復原」回到匯入前。`);
  }

  return (
    <section
      aria-label="草稿匣與設計檔"
      className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5"
    >
      <div>
        <h2 className="text-sm font-medium">草稿匣與設計檔 · Drafts</h2>
        <p className="text-xs text-(--muted)">
          草稿只存在這台裝置的這個瀏覽器，清除網站資料就會消失；要保存或交給別人，請匯出 JSON 檔。
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <form onSubmit={handleSave} className="flex min-w-0 flex-1 basis-full flex-wrap items-end gap-2 md:basis-96">
          <label className="flex min-w-0 flex-1 basis-48 flex-col gap-1 text-xs text-(--muted)">
            草稿名稱
            <input
              ref={nameRef}
              type="text"
              maxLength={80}
              value={saveName ?? design.name}
              onChange={(e) => setSaveName(e.target.value)}
              className={FIELD}
            />
          </label>
          <button type="submit" disabled={snapshot.state !== "ok"} className={BUTTON}>
            儲存目前設計
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            download(designFileName(design.name), serializeDesignFile(design));
            report("已匯出 JSON 設計檔。");
          }}
          className={BUTTON}
        >
          匯出 JSON 檔
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className={BUTTON}>
          匯入 JSON 檔
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label="選擇要匯入的設計檔"
          onChange={(e) => void handleImport(e)}
          className="hidden"
        />
      </div>

      <div aria-live="polite" data-drafts-status>
        {message.text && (
          <p
            className={`rounded-sm border px-3 py-2 text-xs ${
              message.error ? "border-(--warn) bg-(--warn-lt)" : "border-(--border) bg-(--bg)"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>

      {deleted && (
        <button type="button" onClick={handleUndoDelete} className={BUTTON}>
          復原刪除「{deleted.draft.design.name}」
        </button>
      )}

      {snapshot.state === "blocked" && (
        <p className="text-xs text-(--muted)">
          瀏覽器封鎖了網站資料，草稿匣無法使用；匯出與匯入 JSON 檔不受影響。
        </p>
      )}

      {snapshot.state === "corrupt" && (
        <div className="space-y-2 rounded-sm border border-(--warn) bg-(--warn-lt) p-3 text-xs">
          <p>瀏覽器裡的草稿資料讀不懂，可能已損毀或來自較新的版本。在清除之前不會覆寫它。</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => download("streetlab-drafts-backup.json", snapshot.raw)}
              className={BUTTON}
            >
              下載原始資料
            </button>
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                clearDrafts();
                setConfirmClear(false);
                report("已清除草稿資料。");
              }}
              className={BUTTON}
            >
              {confirmClear ? "確定清除，無法復原" : "清除草稿資料"}
            </button>
          </div>
        </div>
      )}

      {snapshot.state === "ok" && snapshot.unreadable.length > 0 && (
        <p className="text-xs text-(--muted)">
          另有 {snapshot.unreadable.length} 筆讀不懂的草稿，原樣保留但不列出。
        </p>
      )}

      {snapshot.state === "ok" && drafts.length === 0 && (
        <p className="text-xs text-(--muted)">還沒有草稿。</p>
      )}

      {drafts.length > 0 && (
        <ul aria-label="已儲存的草稿" className="space-y-2">
          {drafts.map((draft) => (
            <li
              key={draft.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-(--border) bg-(--bg) p-2.5"
            >
              {renaming?.id === draft.id ? (
                <form onSubmit={handleRename} className="flex min-w-0 flex-1 flex-wrap gap-2">
                  <input
                    type="text"
                    aria-label="新的草稿名稱"
                    maxLength={80}
                    autoFocus
                    value={renaming.name}
                    onChange={(e) => setRenaming({ id: draft.id, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setRenaming(null);
                    }}
                    className={`${FIELD} flex-1 basis-40`}
                  />
                  <button type="submit" className={BUTTON}>
                    確定
                  </button>
                  <button type="button" onClick={() => setRenaming(null)} className={BUTTON}>
                    取消
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="text-xs font-medium wrap-anywhere">{draft.design.name}</p>
                    <p className="font-mono text-[11px] text-(--muted)">
                      {draft.design.rowWidthM} m · {draft.design.segments.length} 段 ·{" "}
                      {new Date(draft.savedAt).toLocaleString("zh-TW", { hour12: false })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-label={`載入草稿：${draft.design.name}`}
                      onClick={() => {
                        onLoad(draft.design);
                        report(`已載入草稿：${draft.design.name}。可用「復原」回到載入前。`);
                      }}
                      className={BUTTON}
                    >
                      載入
                    </button>
                    <button
                      type="button"
                      aria-label={`設為對照基準：${draft.design.name}`}
                      onClick={() => {
                        onUseAsBaseline(draft.design);
                        report(`已把「${draft.design.name}」設為對照基準。`);
                      }}
                      className={BUTTON}
                    >
                      設為對照基準
                    </button>
                    <button
                      type="button"
                      aria-label={`重新命名草稿：${draft.design.name}`}
                      onClick={() => setRenaming({ id: draft.id, name: draft.design.name })}
                      className={BUTTON}
                    >
                      重新命名
                    </button>
                    <button
                      type="button"
                      aria-label={`刪除草稿：${draft.design.name}`}
                      onClick={() => handleDelete(draft)}
                      className={BUTTON}
                    >
                      刪除
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
