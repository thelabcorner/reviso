import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { DiffText } from "./DiffText";
import { diffText } from "../lib/diff";
import type { RevisionDraft } from "../lib/types";

type RevisionEditorProps = {
  open: boolean;
  draft: RevisionDraft;
  onDraftChange: (draft: RevisionDraft) => void;
  onReset: () => void;
  onClose: () => void;
  onApply: () => void;
  reducedMotion: boolean;
};

export function RevisionEditor({
  open,
  draft,
  onDraftChange,
  onReset,
  onClose,
  onApply,
  reducedMotion,
}: RevisionEditorProps) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const titleRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const diff = useMemo(() => diffText(draft.before, draft.after), [draft.before, draft.after]);
  const canApply = draft.before !== draft.after;

  useEffect(() => {
    if (!open) return;
    setTab("write");
    const timer = window.setTimeout(() => titleRef.current?.focus(), 80);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canApply) {
        event.preventDefault();
        onApply();
        return;
      }
      if (event.key !== "Tab") return;
      const items = dialogRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])",
      );
      const focusable = items ? Array.from(items) : [];
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && window.document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && window.document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, canApply, onClose, onApply]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <button type="button" className="modal-scrim" aria-label="Close revision editor" onClick={onClose} />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
            className="editor-dialog"
            ref={dialogRef}
            initial={{ opacity: 0, y: 9, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.995 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="editor-heading">
              <div>
                <h2 id="editor-title">Create a revision</h2>
                <p>Edit either version. The comparison runs locally in this browser.</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close editor" onClick={onClose}>
                <X size={16} />
              </button>
            </header>
            <div className="editor-tabs">
              <div className="tab-list" role="tablist" aria-label="Revision editor view">
                {(["write", "preview"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={tab === item}
                    className={"tab-button" + (tab === item ? " selected" : "")}
                    onClick={() => setTab(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <button type="button" className="quiet-button" onClick={onReset}>
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
            </div>
            <div className="editor-body">
              <AnimatePresence mode="wait" initial={false}>
                {tab === "write" ? (
                  <motion.div
                    key="write"
                    className="editor-write"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                  >
                    <label className="field-label">
                      <span>Revision name</span>
                      <input
                        ref={titleRef}
                        value={draft.title}
                        maxLength={80}
                        placeholder="For example, Updated incident response terms"
                        onChange={(event) => onDraftChange({ ...draft, title: event.target.value })}
                      />
                    </label>
                    <div className="text-edit-grid">
                      <label className="field-label">
                        <span>Source text <small>Before</small></span>
                        <textarea
                          spellCheck
                          value={draft.before}
                          onChange={(event) => onDraftChange({ ...draft, before: event.target.value })}
                        />
                      </label>
                      <label className="field-label revised-field">
                        <span>Revised text <small>After</small></span>
                        <textarea
                          spellCheck
                          value={draft.after}
                          onChange={(event) => onDraftChange({ ...draft, after: event.target.value })}
                        />
                      </label>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="preview"
                    className="editor-preview"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14 }}
                  >
                    <p className="preview-legend"><span>Blue</span> New and replacement text</p>
                    <div className="preview-copy">
                      {draft.after ? (
                        <DiffText diff={diff} reducedMotion={reducedMotion} />
                      ) : (
                        <p className="empty-copy">The revised text is empty.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <footer className="editor-footer">
              <div className="editor-stats" aria-live="polite">
                {canApply ? (
                  <>
                    <strong>+{diff.stats.addedWords}</strong>
                    <span>−{diff.stats.removedWords}</span>
                    <small>{diff.stats.changedPhrases} changed phrases</small>
                  </>
                ) : (
                  <small>No text changes to apply yet.</small>
                )}
              </div>
              <div className="editor-actions">
                <button type="button" className="button button-outline" onClick={onClose}>Cancel</button>
                <button type="button" className="button button-primary" disabled={!canApply} onClick={onApply}>
                  <Check size={14} aria-hidden="true" /> Apply and animate <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}