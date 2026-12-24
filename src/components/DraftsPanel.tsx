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
import { useT } from "@/i18n/context";
import { displayName } from "@/i18n/names";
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
  const t = useT();
  const d = t.drafts;
  const shown = (name: string) => displayName(t, name);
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
      reportError(d.unavailable);
      return false;
    }
    const next = change(current);
    if (typeof next === "string") {
      reportError(next);
      return false;
    }
    const failure = writeDrafts({ drafts: next, unreadable: current.unreadable });
    if (failure) reportError(d[failure]);
    else report(done);
    return !failure;
  }

  function handleSave(event: FormEvent) {
    event.preventDefault();
    // 沒改過名稱時存原名，換語言仍會跟著翻譯
    const name = (saveName ?? design.name).trim();
    if (!name) {
      reportError(d.needName);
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
          ? d.limit(MAX_DRAFTS)
          : [draft, ...store.drafts],
      d.saved(shown(name)),
    );
    if (saved) setSaveName(null);
  }

  function handleRename(event: FormEvent) {
    event.preventDefault();
    if (!renaming) return;
    const name = renaming.name.trim();
    if (!name) {
      reportError(d.emptyName);
      return;
    }
    const done = update(
      (store) =>
        store.drafts.map((item) =>
          item.id === renaming.id ? { ...item, design: { ...item.design, name } } : item,
        ),
      d.renamed(shown(name)),
    );
    if (done) setRenaming(null);
  }

  function handleDelete(draft: Draft) {
    let index = 0;
    const done = update((store) => {
      index = store.drafts.findIndex((item) => item.id === draft.id);
      return store.drafts.filter((item) => item.id !== draft.id);
    }, d.deleted(shown(draft.design.name)));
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
      d.restored(shown(deleted.draft.design.name)),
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
      reportError(d.tooLarge);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      reportError(d.unreadableFile);
      return;
    }
    const result = parseDesignFile(text);
    if (!result.ok) {
      reportError(d.importFailed(t.fileError(result.error)));
      return;
    }
    onLoad(result.design);
    report(d.imported(shown(result.design.name)));
  }

  return (
    <section
      aria-label={d.region}
      className="space-y-3 rounded-sm border border-(--border) bg-(--surface) p-4 sm:p-5"
    >
      <div>
        <h2 className="text-sm font-medium">{d.heading}</h2>
        <p className="text-xs text-(--muted)">
          {d.intro}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <form onSubmit={handleSave} className="flex min-w-0 flex-1 basis-full flex-wrap items-end gap-2 md:basis-96">
          <label className="flex min-w-0 flex-1 basis-48 flex-col gap-1 text-xs text-(--muted)">
            {d.name}
            <input
              ref={nameRef}
              type="text"
              maxLength={80}
              value={saveName ?? shown(design.name)}
              onChange={(e) => setSaveName(e.target.value)}
              className={FIELD}
            />
          </label>
          <button type="submit" disabled={snapshot.state !== "ok"} className={BUTTON}>
            {d.save}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            download(designFileName(shown(design.name)), serializeDesignFile(design));
            report(d.exported);
          }}
          className={BUTTON}
        >
          {d.exportJson}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className={BUTTON}>
          {d.importJson}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label={d.chooseFile}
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
          {d.undoDelete(shown(deleted.draft.design.name))}
        </button>
      )}

      {snapshot.state === "blocked" && (
        <p className="text-xs text-(--muted)">
          {d.blocked}
        </p>
      )}

      {snapshot.state === "corrupt" && (
        <div className="space-y-2 rounded-sm border border-(--warn) bg-(--warn-lt) p-3 text-xs">
          <p>{d.corrupt}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => download("streetlab-drafts-backup.json", snapshot.raw)}
              className={BUTTON}
            >
              {d.downloadRaw}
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
                report(d.cleared);
              }}
              className={BUTTON}
            >
              {confirmClear ? d.confirmClear : d.clear}
            </button>
          </div>
        </div>
      )}

      {snapshot.state === "ok" && snapshot.unreadable.length > 0 && (
        <p className="text-xs text-(--muted)">
          {d.hidden(snapshot.unreadable.length)}
        </p>
      )}

      {snapshot.state === "ok" && drafts.length === 0 && (
        <p className="text-xs text-(--muted)">{d.empty}</p>
      )}

      {drafts.length > 0 && (
        <ul aria-label={d.list} className="space-y-2">
          {drafts.map((draft) => (
            <li
              key={draft.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-(--border) bg-(--bg) p-2.5"
            >
              {renaming?.id === draft.id ? (
                <form onSubmit={handleRename} className="flex min-w-0 flex-1 flex-wrap gap-2">
                  <input
                    type="text"
                    aria-label={d.newName}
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
                    {d.confirm}
                  </button>
                  <button type="button" onClick={() => setRenaming(null)} className={BUTTON}>
                    {d.cancel}
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="text-xs font-medium wrap-anywhere">{shown(draft.design.name)}</p>
                    <p className="font-mono text-[11px] text-(--muted)">
                      {d.meta(draft.design.rowWidthM, draft.design.segments.length)} ·{" "}
                      {new Date(draft.savedAt).toLocaleString(t.locale, { hour12: false })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-label={d.loadLabel(shown(draft.design.name))}
                      onClick={() => {
                        onLoad(draft.design);
                        report(d.loaded(shown(draft.design.name)));
                      }}
                      className={BUTTON}
                    >
                      {d.load}
                    </button>
                    <button
                      type="button"
                      aria-label={d.baselineLabel(shown(draft.design.name))}
                      onClick={() => {
                        onUseAsBaseline(draft.design);
                        report(d.baselineSet(shown(draft.design.name)));
                      }}
                      className={BUTTON}
                    >
                      {d.baseline}
                    </button>
                    <button
                      type="button"
                      aria-label={d.renameLabel(shown(draft.design.name))}
                      onClick={() => setRenaming({ id: draft.id, name: shown(draft.design.name) })}
                      className={BUTTON}
                    >
                      {d.rename}
                    </button>
                    <button
                      type="button"
                      aria-label={d.removeLabel(shown(draft.design.name))}
                      onClick={() => handleDelete(draft)}
                      className={BUTTON}
                    >
                      {d.remove}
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
