"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { PageBuilder } from "@/components/PageBuilder";
import { UnknownBlock } from "@/components/blocks/UnknownBlock";
import { registry } from "@/components/registry";
import { resolveBlocks, type ResolvedBlock, type SkipReason } from "@/lib/resolveBlocks";
import {
  addBlock,
  clearSaved,
  duplicateBlock,
  loadSaved,
  MAX_BLOCKS,
  MAX_CHARS,
  moveBlock,
  parseEditorText,
  removeBlock,
  saveText,
  serialize,
} from "@/lib/sandbox";
import styles from "./sandbox.module.css";

interface SandboxEditorProps {
  /** The page's own data.json, used as the starting point and by "Reset". */
  defaultBlocks: unknown[];
  /** Delay before typing updates the preview. Tests pass 0. */
  debounceMs?: number;
}

/** In the sandbox, authors should see the placeholder for skipped blocks even in production builds. */
function VisibleFallback(props: { type?: string; reason?: SkipReason }) {
  return <UnknownBlock {...props} forceVisible />;
}

function describeStatus(block: ResolvedBlock): { label: string; ok: boolean } {
  if (block.kind === "known") return { label: "OK", ok: true };
  if (block.reason === "unsupported-type") return { label: "No component for this type", ok: false };
  if (block.reason === "invalid-props") return { label: `Invalid props: ${block.detail}`, ok: false };
  return { label: "Not a block", ok: false };
}

function entryType(entry: unknown): string {
  if (typeof entry === "object" && entry !== null && !Array.isArray(entry)) {
    const type = (entry as { type?: unknown }).type;
    if (typeof type === "string" && type) return type;
  }
  return "(invalid)";
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked by the browser (privacy settings)
  }
}

export function SandboxEditor({ defaultBlocks, debounceMs = 300 }: SandboxEditorProps) {
  const defaultText = useMemo(() => serialize(defaultBlocks), [defaultBlocks]);

  const [text, setText] = useState(defaultText);
  // What the preview shows: always the last *valid* list, plus the error of the latest attempt (if any).
  const [view, setView] = useState<{ blocks: unknown[]; error: string | null }>(() => {
    const first = parseEditorText(defaultText);
    return { blocks: first.ok ? first.blocks : [], error: first.ok ? null : first.error };
  });
  const [notice, setNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [newType, setNewType] = useState(Object.keys(registry)[0] ?? "");
  const ready = useRef(false);

  // Restore the saved draft after mount (localStorage does not exist on the server, so reading it
  // during the first render would cause a hydration mismatch).
  useEffect(() => {
    const saved = loadSaved(browserStorage());
    if (saved !== null) {
      const parsed = parseEditorText(saved);
      if (parsed.ok) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with an external system (localStorage) on mount
        setText(saved);
        setView({ blocks: parsed.blocks, error: null });
        setNotice("Restored your saved draft.");
      }
    }
    ready.current = true;
  }, []);

  // Debounced: typing updates the preview and the saved draft a moment later.
  useEffect(() => {
    const timer = setTimeout(() => {
      const parsed = parseEditorText(text);
      if (parsed.ok) {
        setView({ blocks: parsed.blocks, error: null });
        if (ready.current) saveText(browserStorage(), text);
      } else {
        setView((previous) => ({ blocks: previous.blocks, error: parsed.error })); // keep the last good preview
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [text, debounceMs]);

  // The structure controls act on what is typed *right now*, and only when it is valid.
  const current = parseEditorText(text);
  const outline = current.ok ? current.blocks : view.blocks;
  const resolved = resolveBlocks(outline);
  const skipped = resolved.filter((b) => b.kind === "unknown").length;
  const canEdit = current.ok;
  const atLimit = outline.length >= MAX_BLOCKS;

  function apply(transform: (blocks: unknown[]) => unknown[]) {
    if (!current.ok) return;
    const next = transform(current.blocks);
    setText(serialize(next));
    setView({ blocks: next, error: null }); // immediate, no debounce for button actions
    saveText(browserStorage(), serialize(next));
  }

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setText(defaultText);
    const parsed = parseEditorText(defaultText);
    setView({ blocks: parsed.ok ? parsed.blocks : [], error: null });
    clearSaved(browserStorage());
    setNotice("Reset to the page's data.json.");
  }

  function download() {
    if (!current.ok) return;
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "page.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = ""; // lets the same file be picked again
    if (!file) return;
    if (file.size > MAX_CHARS * 4) {
      setNotice(`That file is too large (maximum is about ${MAX_CHARS} characters).`);
      return;
    }
    const content = await file.text();
    const parsed = parseEditorText(content);
    if (!parsed.ok) {
      setNotice(`Could not load ${file.name}: ${parsed.error}`);
      return;
    }
    setText(content);
    setView({ blocks: parsed.blocks, error: null });
    setNotice(`Loaded ${file.name}.`);
  }

  const status = view.error ?? `Valid JSON · ${outline.length} blocks${skipped ? ` · ${skipped} skipped` : ""}`;

  return (
    <div className={styles.root}>
      <div className={styles.editor}>
        <div className={styles.toolbar} role="group" aria-label="Editor actions">
          <label className={styles.field}>
            <span>Block type</span>
            <select value={newType} onChange={(e) => setNewType(e.target.value)}>
              {Object.entries(registry).map(([type, def]) => (
                <option key={type} value={type}>
                  {def.meta.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => apply((b) => addBlock(b, newType))} disabled={!canEdit || atLimit}>
            Add block
          </button>
          <button type="button" onClick={() => apply((b) => b)} disabled={!canEdit}>
            Format
          </button>
          <button type="button" onClick={download} disabled={!canEdit}>
            Download
          </button>
          <label className={styles.upload}>
            <span>Upload</span>
            <input type="file" accept=".json,application/json" onChange={upload} />
          </label>
          <button type="button" className={styles.danger} onClick={reset} onBlur={() => setConfirmReset(false)}>
            {confirmReset ? "Click again to reset" : "Reset"}
          </button>
        </div>

        <label htmlFor="sandbox-json" className={styles.label}>
          Page JSON
        </label>
        <textarea
          id="sandbox-json"
          className={styles.textarea}
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          rows={22}
          aria-invalid={view.error !== null}
          aria-describedby="sandbox-status"
        />
        <p id="sandbox-status" role="status" className={view.error ? styles.error : styles.ok}>
          {status}
        </p>
        {view.error && <p className={styles.hint}>The preview keeps showing the last valid version.</p>}
        <p className={styles.notice} role="status">
          {notice}
        </p>

        <h2 className={styles.heading}>Blocks</h2>
        {!canEdit && <p className={styles.hint}>Fix the JSON to use these controls.</p>}
        {outline.length === 0 ? (
          <p className={styles.hint}>No blocks yet. Use “Add block”.</p>
        ) : (
          <ol className={styles.outline} aria-label="Blocks outline">
            {outline.map((entry, i) => {
              const status = describeStatus(resolved[i]!);
              const type = entryType(entry);
              const n = i + 1;
              return (
                <li key={i} className={styles.row} data-status={status.ok ? "ok" : "warn"}>
                  <div className={styles.rowInfo}>
                    <span className={styles.index}>{n}</span>
                    <code>{type}</code>
                    <span className={styles.status}>{status.label}</span>
                  </div>
                  <div className={styles.rowActions}>
                    <button type="button" disabled={!canEdit || i === 0} onClick={() => apply((b) => moveBlock(b, i, -1))} aria-label={`Move block ${n} (${type}) up`}>
                      ↑
                    </button>
                    <button type="button" disabled={!canEdit || i === outline.length - 1} onClick={() => apply((b) => moveBlock(b, i, 1))} aria-label={`Move block ${n} (${type}) down`}>
                      ↓
                    </button>
                    <button type="button" disabled={!canEdit || atLimit} onClick={() => apply((b) => duplicateBlock(b, i))} aria-label={`Duplicate block ${n} (${type})`}>
                      Duplicate
                    </button>
                    <button type="button" disabled={!canEdit} onClick={() => apply((b) => removeBlock(b, i))} aria-label={`Remove block ${n} (${type})`}>
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <section className={styles.preview} aria-label="Live preview" data-testid="sandbox-preview">
        <PageBuilder blocks={view.blocks} fallback={VisibleFallback} silent />
      </section>
    </div>
  );
}
