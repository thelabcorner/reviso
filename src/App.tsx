import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  Columns2,
  Download,
  FileDiff,
  FileJson,
  FileText,
  History,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DiffText } from "./components/DiffText";
import { HistoryPanel } from "./components/HistoryPanel";
import { RevisionEditor } from "./components/RevisionEditor";
import { DOCUMENTS } from "./data/examples";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { diffText } from "./lib/diff";
import { createDefaultWorkspace, loadWorkspace, saveWorkspace } from "./lib/storage";
import type { AnimationSettings, DocumentExample, DocumentVersion, RevisionDraft, WorkspaceState } from "./lib/types";

const DEFAULT_DRAFT: RevisionDraft = { title: "", before: "", after: "" };

function normalizeWorkspace(value: WorkspaceState): WorkspaceState {
  if (DOCUMENTS.some((item) => item.id === value.documentId)) return value;
  return { ...value, documentId: createDefaultWorkspace().documentId };
}

function initialBefore(versions: DocumentVersion[], index: number): string {
  const version = versions[index] ?? versions[0];
  if (!version) return "";
  return version.sourceText ?? versions[index - 1]?.text ?? version.text;
}

function wordCount(text: string) {
  return text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = window.document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  window.document.body.appendChild(field);
  field.select();
  const copied = window.document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Clipboard is unavailable.");
}

function getVersions(example: DocumentExample, workspace: WorkspaceState) {
  return [...example.versions, ...(workspace.customByDocument[example.id] ?? [])];
}

function getCurrentIndex(example: DocumentExample, versions: DocumentVersion[], workspace: WorkspaceState) {
  const requested = workspace.currentByDocument[example.id] ?? example.initialVersionId;
  const index = versions.findIndex((version) => version.id === requested);
  return index >= 0 ? index : Math.max(0, versions.findIndex((version) => version.id === example.initialVersionId));
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => normalizeWorkspace(loadWorkspace()));
  const activeDocument = DOCUMENTS.find((item) => item.id === workspace.documentId) ?? DOCUMENTS[0];
  const versions = useMemo(
    () => getVersions(activeDocument, workspace),
    [activeDocument, workspace.customByDocument],
  );
  const currentIndex = getCurrentIndex(activeDocument, versions, workspace);
  const currentVersion = versions[currentIndex] ?? versions[0];
  const [transition, setTransition] = useState(() => ({
    documentId: activeDocument.id,
    before: initialBefore(versions, currentIndex),
  }));
  const previousText = transition.documentId === activeDocument.id
    ? transition.before
    : initialBefore(versions, currentIndex);

  const [runId, setRunId] = useState(1);
  const [settling, setSettling] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "session">("saved");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [announcement, setAnnouncement] = useState("Revision workspace loaded.");
  const toastTimer = useRef<number | null>(null);
  const editorOpener = useRef<HTMLElement | null>(null);
  const settings = workspace.settings;
  const reducedMotion = useReducedMotion(settings.motion);

  const draft = workspace.drafts[activeDocument.id] ?? {
    ...DEFAULT_DRAFT,
    before: currentVersion?.text ?? "",
    after: currentVersion?.text ?? "",
  };
  const diff = useMemo(
    () => diffText(previousText, currentVersion?.text ?? ""),
    [previousText, currentVersion?.text],
  );
  const nextVersion = versions[currentIndex + 1];
  const words = wordCount(currentVersion?.text ?? "");
  const sections = (currentVersion?.text ?? "").split(/\n\s*\n/u).filter(Boolean).length;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSaveStatus(saveWorkspace(workspace) ? "saved" : "session");
    }, 180);
    setSaveStatus("saving");
    return () => window.clearTimeout(timer);
  }, [workspace]);

  useEffect(() => {
    setSettling(diff.stats.changedPhrases > 0);
    if (diff.stats.changedPhrases === 0) return;
    const staggerTime = reducedMotion ? 0 : Math.max(0, diff.stats.changedPhrases - 1) * settings.stagger;
    const timer = window.setTimeout(
      () => setSettling(false),
      settings.highlightDuration + staggerTime + 320,
    );
    return () => window.clearTimeout(timer);
  }, [runId, diff.stats.changedPhrases, settings.highlightDuration, settings.stagger, reducedMotion]);

  useEffect(() => {
    const priorOverflow = window.document.body.style.overflow;
    if (editorOpen || historyOpen) window.document.body.style.overflow = "hidden";
    return () => {
      window.document.body.style.overflow = priorOverflow;
    };
  }, [editorOpen, historyOpen]);

  useEffect(() => {
    window.document.title = currentVersion?.title
      ? currentVersion.title + " — Reviso"
      : "Reviso — Revision workspace";
  }, [currentVersion?.title]);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  const replay = useCallback(() => {
    setRunId((value) => value + 1);
    setAnnouncement("Replaying " + diff.stats.changedPhrases + " changed phrases.");
  }, [diff.stats.changedPhrases]);

  const selectVersion = useCallback((index: number) => {
    const destination = versions[index];
    if (!destination) return;
    if (index === currentIndex) {
      replay();
      setHistoryOpen(false);
      return;
    }
    const transitionDiff = diffText(currentVersion.text, destination.text);
    setTransition({ documentId: activeDocument.id, before: currentVersion.text });
    setWorkspace((value) => ({
      ...value,
      currentByDocument: { ...value.currentByDocument, [activeDocument.id]: destination.id },
      drafts: {
        ...value.drafts,
        [activeDocument.id]: { title: "", before: destination.text, after: destination.text },
      },
    }));
    setRunId((value) => value + 1);
    setHistoryOpen(false);
    setAnnouncement(
      destination.version + (index > currentIndex ? " applied. " : " restored. ") +
      transitionDiff.stats.addedWords + " words added and " +
      transitionDiff.stats.removedWords + " removed.",
    );
  }, [activeDocument.id, currentIndex, currentVersion.text, replay, versions]);

  const selectDocument = useCallback((id: string) => {
    const destination = DOCUMENTS.find((item) => item.id === id);
    if (!destination || destination.id === activeDocument.id) return;
    const destinationVersions = getVersions(destination, workspace);
    const destinationIndex = getCurrentIndex(destination, destinationVersions, workspace);
    const destinationVersion = destinationVersions[destinationIndex];
    setTransition({
      documentId: destination.id,
      before: initialBefore(destinationVersions, destinationIndex),
    });
    setWorkspace((value) => ({
      ...value,
      documentId: destination.id,
      drafts: value.drafts[destination.id]
        ? value.drafts
        : {
            ...value.drafts,
            [destination.id]: {
              title: "",
              before: destinationVersion.text,
              after: destinationVersion.text,
            },
          },
    }));
    setRunId((value) => value + 1);
    setAnnouncement(destination.title + " loaded.");
  }, [activeDocument.id, workspace]);

  const updateDraft = useCallback((value: RevisionDraft) => {
    setWorkspace((state) => ({
      ...state,
      drafts: { ...state.drafts, [activeDocument.id]: value },
    }));
  }, [activeDocument.id]);

  const resetDraft = useCallback(() => {
    const baseline = currentVersion.text;
    updateDraft({ title: "", before: baseline, after: baseline });
  }, [currentVersion.text, updateDraft]);

  const openEditor = useCallback(() => {
    editorOpener.current = window.document.activeElement as HTMLElement | null;
    setExportOpen(false);
    setSettingsOpen(false);
    setEditorOpen(true);
  }, []);

  const closeEditor = useCallback(() => {
    setEditorOpen(false);
    window.setTimeout(() => editorOpener.current?.focus(), 0);
  }, []);

  const applyDraft = useCallback(() => {
    if (draft.before === draft.after) return;
    const transitionDiff = diffText(draft.before, draft.after);
    const customCount = workspace.customByDocument[activeDocument.id]?.length ?? 0;
    const identifier = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : String(Date.now());
    const version: DocumentVersion = {
      id: "custom-" + identifier,
      version: "Custom " + String(customCount + 1),
      title: draft.title.trim() || "Untitled revision",
      summary: "Custom revision with " + transitionDiff.stats.addedWords + " added and " +
        transitionDiff.stats.removedWords + " removed words across " +
        transitionDiff.stats.changedPhrases + " changed phrases.",
      author: "You",
      initials: "YO",
      timestamp: new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date()),
      text: draft.after,
      sourceText: draft.before,
      custom: true,
    };
    setTransition({ documentId: activeDocument.id, before: draft.before });
    setWorkspace((value) => ({
      ...value,
      customByDocument: {
        ...value.customByDocument,
        [activeDocument.id]: [...(value.customByDocument[activeDocument.id] ?? []), version],
      },
      currentByDocument: { ...value.currentByDocument, [activeDocument.id]: version.id },
      drafts: {
        ...value.drafts,
        [activeDocument.id]: { title: "", before: draft.after, after: draft.after },
      },
    }));
    setRunId((value) => value + 1);
    closeEditor();
    setAnnouncement(version.version + " applied with " + transitionDiff.stats.changedPhrases + " changed phrases.");
    showToast(version.version + " applied and saved locally");
  }, [activeDocument.id, closeEditor, draft, showToast, workspace.customByDocument]);

  const exportMarkdown = useCallback(() => {
    const history = versions
      .slice(0, currentIndex + 1)
      .map((version) => "- **" + version.version + " — " + version.title + "** (" +
        version.author + ", " + version.timestamp + ")\n  " + version.summary)
      .join("\n");
    const markdown = [
      "# " + activeDocument.title,
      "",
      "Exported revision: " + currentVersion.version,
      "",
      "## Change summary",
      "",
      "- Added words: " + diff.stats.addedWords,
      "- Removed words: " + diff.stats.removedWords,
      "- Changed phrases: " + diff.stats.changedPhrases,
      "",
      "## Version history",
      "",
      history,
      "",
      "## Before this transition",
      "",
      diff.before,
      "",
      "## Updated text",
      "",
      diff.after,
      "",
    ].join("\n");
    downloadFile("reviso-change-log.md", markdown, "text/markdown;charset=utf-8");
    setExportOpen(false);
    showToast("Markdown change log downloaded");
  }, [activeDocument.title, currentIndex, currentVersion.version, diff, showToast, versions]);

  const exportJson = useCallback(() => {
    const snapshot = {
      document: activeDocument,
      exportedAt: new Date().toISOString(),
      currentVersion,
      previousText: diff.before,
      changeStats: diff.stats,
      versions,
      animationSettings: settings,
    };
    downloadFile("reviso-workspace.json", JSON.stringify(snapshot, null, 2), "application/json");
    setExportOpen(false);
    showToast("Workspace snapshot downloaded");
  }, [activeDocument, currentVersion, diff, settings, showToast, versions]);

  const updateSettings = useCallback((patch: Partial<AnimationSettings>) => {
    setWorkspace((value) => ({
      ...value,
      settings: { ...value.settings, ...patch },
    }));
  }, []);

  const toggleCompare = useCallback(() => {
    setWorkspace((value) => ({ ...value, compare: !value.compare }));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExportOpen(false);
        setSettingsOpen(false);
        setHistoryOpen(false);
        setEditorOpen(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      if (editorOpen || historyOpen || target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (!event.metaKey && !event.ctrlKey && event.key.toLowerCase() === "r") {
        event.preventDefault();
        replay();
      }
      if (!event.metaKey && !event.ctrlKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        toggleCompare();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editorOpen, historyOpen, replay, toggleCompare]);

  const readMinutes = Math.max(1, Math.ceil(words / 220));

  return (
    <MotionConfig reducedMotion={reducedMotion ? "always" : "never"}>
      <div className="app-shell">
        <div className="sr-only" aria-live="polite">{announcement}</div>
        <motion.header
          className="topbar"
          initial={{ opacity: 0, y: -7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="brand-block">
            <a href="#document" className="brand" aria-label="Reviso home">
              <span className="brand-mark"><FileDiff size={17} strokeWidth={1.8} /></span>
              <span>reviso</span>
            </a>
            <span className="topbar-divider" />
            <span className="workspace-path">Revision workspace</span>
          </div>
          <div className="topbar-actions">
            <span className="save-status" aria-live="polite">
              <CheckCircle2 size={14} aria-hidden="true" />
              {saveStatus === "saving" ? "Saving locally…" : saveStatus === "saved" ? "Saved locally" : "Session only"}
            </span>
            <button type="button" className="button button-outline history-mobile-button" onClick={() => setHistoryOpen(true)}>
              <History size={14} aria-hidden="true" /> History
            </button>
            <span className="avatar user-avatar" aria-label="Workspace editor">YO</span>
          </div>
        </motion.header>

        <div className="workspace-layout">
          <main id="document" className="document-main">
            <div className="document-width">
              <motion.section
                className="page-heading"
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.04 }}
              >
                <div className="eyebrow">{activeDocument.category}</div>
                <div className="heading-row">
                  <div>
                    <div className="title-and-status">
                      <h1>{activeDocument.title}</h1>
                      <span className="review-pill">{currentIndex === versions.length - 1 ? "Current" : "In review"}</span>
                    </div>
                    <p className="document-subtitle">
                      {currentVersion.version} · Edited by {currentVersion.author} · {currentVersion.timestamp}
                    </p>
                  </div>
                  <button type="button" className="button button-outline new-revision" onClick={openEditor}>
                    <Plus size={14} aria-hidden="true" /> New revision
                  </button>
                </div>
              </motion.section>

              <section className="document-switcher" aria-label="Example documents">
                <span className="switcher-label">Example</span>
                <div className="switcher-options">
                  {DOCUMENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={activeDocument.id === item.id}
                      className={"switcher-button" + (activeDocument.id === item.id ? " selected" : "")}
                      onClick={() => selectDocument(item.id)}
                    >
                      {item.id === "policy" ? "Data policy" : "Release note"}
                    </button>
                  ))}
                </div>
              </section>

              <div className="toolbar">
                <div className="toolbar-group">
                  <button
                    type="button"
                    className={"button button-outline" + (workspace.compare ? " pressed" : "")}
                    aria-pressed={workspace.compare}
                    onClick={toggleCompare}
                  >
                    <Columns2 size={14} aria-hidden="true" /> Compare
                    <kbd>C</kbd>
                  </button>
                  <button type="button" className="button button-outline" onClick={replay}>
                    <RotateCcw size={14} aria-hidden="true" /> Replay
                    <kbd>R</kbd>
                  </button>

                  <div className="popover-anchor">
                    <button
                      type="button"
                      className={"button button-outline" + (settingsOpen ? " pressed" : "")}
                      aria-expanded={settingsOpen}
                      onClick={() => {
                        setSettingsOpen((value) => !value);
                        setExportOpen(false);
                      }}
                    >
                      <SlidersHorizontal size={14} aria-hidden="true" /> Motion
                    </button>
                    <AnimatePresence>
                      {settingsOpen && (
                        <>
                          <button className="popover-dismiss" type="button" aria-label="Close motion settings" onClick={() => setSettingsOpen(false)} />
                          <motion.section
                            className="popover settings-popover"
                            aria-label="Animation settings"
                            initial={{ opacity: 0, y: -4, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -3, scale: 0.99 }}
                            transition={{ duration: 0.14 }}
                          >
                            <h2>Revision motion</h2>
                            <p className="popover-help">Tune the emphasis without moving unchanged text.</p>
                            <label className="range-label">
                              <span><strong>Highlight duration</strong><output>{(settings.highlightDuration / 1000).toFixed(1)}s</output></span>
                              <input
                                type="range"
                                min="500"
                                max="2500"
                                step="100"
                                value={settings.highlightDuration}
                                onChange={(event) => updateSettings({ highlightDuration: Number(event.target.value) })}
                              />
                              <span className="range-ends"><small>0.5s</small><small>2.5s</small></span>
                            </label>
                            <label className="range-label">
                              <span><strong>Phrase stagger</strong><output>{settings.stagger}ms</output></span>
                              <input
                                type="range"
                                min="0"
                                max="160"
                                step="10"
                                value={settings.stagger}
                                onChange={(event) => updateSettings({ stagger: Number(event.target.value) })}
                              />
                              <span className="range-ends"><small>Together</small><small>160ms</small></span>
                            </label>
                            <label className="select-label">
                              <span>Motion preference</span>
                              <select
                                value={settings.motion}
                                onChange={(event) => updateSettings({ motion: event.target.value as AnimationSettings["motion"] })}
                              >
                                <option value="system">Follow system</option>
                                <option value="reduced">Reduced motion</option>
                                <option value="full">Full motion</option>
                              </select>
                            </label>
                            <p className="motion-note">
                              {reducedMotion
                                ? "Reduced motion is active. Change color cues remain visible without movement or stagger."
                                : "Changed phrases fade upward briefly; unchanged text stays still."}
                            </p>
                            <button type="button" className="button button-primary popover-replay" onClick={() => { replay(); setSettingsOpen(false); }}>
                              <RotateCcw size={13} aria-hidden="true" /> Replay with settings
                            </button>
                          </motion.section>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="toolbar-group">
                  <div className="popover-anchor">
                    <button
                      type="button"
                      className="button button-outline"
                      aria-expanded={exportOpen}
                      onClick={() => {
                        setExportOpen((value) => !value);
                        setSettingsOpen(false);
                      }}
                    >
                      <Download size={14} aria-hidden="true" /> Export <ChevronDown size={13} aria-hidden="true" />
                    </button>
                    <AnimatePresence>
                      {exportOpen && (
                        <>
                          <button className="popover-dismiss" type="button" aria-label="Close export menu" onClick={() => setExportOpen(false)} />
                          <motion.div
                            className="popover export-popover"
                            initial={{ opacity: 0, y: -4, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -3, scale: 0.99 }}
                            transition={{ duration: 0.14 }}
                          >
                            <button
                              type="button"
                              className="export-item"
                              onClick={() => {
                                downloadFile("reviso-updated-text.txt", currentVersion.text, "text/plain;charset=utf-8");
                                setExportOpen(false);
                                showToast("Updated text downloaded");
                              }}
                            >
                              <FileText size={16} aria-hidden="true" /><span><strong>Updated text</strong><small>Plain text · .txt</small></span>
                            </button>
                            <button type="button" className="export-item" onClick={exportMarkdown}>
                              <FileDiff size={16} aria-hidden="true" /><span><strong>Change log</strong><small>Before, after, and history · .md</small></span>
                            </button>
                            <button type="button" className="export-item" onClick={exportJson}>
                              <FileJson size={16} aria-hidden="true" /><span><strong>Workspace snapshot</strong><small>Versions and settings · .json</small></span>
                            </button>
                            <div className="menu-rule" />
                            <button
                              type="button"
                              className="export-item"
                              onClick={async () => {
                                try {
                                  await copyText(currentVersion.text);
                                  showToast("Updated text copied");
                                } catch {
                                  showToast("Clipboard access is unavailable");
                                }
                                setExportOpen(false);
                              }}
                            >
                              <Clipboard size={16} aria-hidden="true" /><span><strong>Copy updated text</strong><small>Copy to clipboard</small></span>
                            </button>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                  <button type="button" className="button button-primary" onClick={() => nextVersion ? selectVersion(currentIndex + 1) : openEditor()}>
                    {nextVersion ? "Apply " + nextVersion.version : "Create revision"}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <motion.article
                className="document-card"
                aria-label="Updated document text"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <header className="card-heading">
                  <div className="card-heading-label">
                    <span>Updated text</span>
                    <span className="revision-badge">{currentVersion.version}</span>
                  </div>
                  <span className="settle-indicator" aria-live="polite">
                    <i className={settling ? "is-settling" : ""} />
                    {settling ? diff.stats.changedPhrases + " changes highlighted" : "Settled"}
                  </span>
                </header>
                <div className="document-copy-wrap">
                  <DiffText
                    diff={diff}
                    animated
                    runId={runId}
                    highlightDuration={settings.highlightDuration}
                    stagger={settings.stagger}
                    reducedMotion={reducedMotion}
                    className="primary-copy"
                  />
                </div>
                <footer className="card-footer">
                  <div className="diff-legend">
                    <span><i className="legend-swatch">Aa</i> New or replacement</span>
                    <strong>+{diff.stats.addedWords}</strong>
                    <span className="removed-count">−{diff.stats.removedWords}</span>
                  </div>
                  <span className="motion-caption">
                    {(settings.highlightDuration / 1000).toFixed(1)}s highlight · {reducedMotion ? "reduced motion" : settings.stagger + "ms stagger"}
                    {diff.approximate ? " · coarse alignment" : ""}
                  </span>
                </footer>
              </motion.article>

              <div className="document-meta">
                <span>{words} words · {sections} sections</span>
                <span>{readMinutes} min read</span>
              </div>

              <AnimatePresence initial={false}>
                {workspace.compare && (
                  <motion.section
                    className="comparison-card"
                    aria-label="Before and after comparison"
                    initial={{ opacity: 0, height: 0, y: 7 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: 4 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <header className="comparison-heading">
                      <div>
                        <h2>Before and after</h2>
                        <p>Static comparison · {currentVersion.title}</p>
                      </div>
                      <button type="button" className="icon-button" aria-label="Close comparison" onClick={toggleCompare}>
                        <X size={15} />
                      </button>
                    </header>
                    <div className="comparison-grid">
                      <section>
                        <header><span>Before</span><small>−{diff.stats.removedWords} words</small></header>
                        <DiffText diff={diff} mode="before" reducedMotion className="comparison-copy before-copy" />
                      </section>
                      <section>
                        <header><span>After</span><small>+{diff.stats.addedWords} words</small></header>
                        <DiffText diff={diff} mode="after" reducedMotion className="comparison-copy after-copy" />
                      </section>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              <section className="detail-grid" aria-label="Revision details">
                <article>
                  <span>Precision</span>
                  <p>Word-level matching leaves {diff.stats.unchangedWords} unchanged words still.</p>
                </article>
                <article>
                  <span>Accessibility</span>
                  <p>{reducedMotion
                    ? "Reduced motion is active. Changes remain identifiable by color and labels."
                    : "System motion preferences are followed automatically and can be overridden."}</p>
                </article>
                <article>
                  <span>Continuity</span>
                  <p>Spaces and paragraph breaks survive every edit, restore, and custom revision.</p>
                </article>
              </section>
              <p className="keyboard-note">
                Shortcuts: <kbd>R</kbd> replay · <kbd>C</kbd> compare · <kbd>Esc</kbd> close panels
              </p>
            </div>
          </main>

          <motion.div
            className="desktop-history"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.32, delay: 0.12 }}
          >
            <div className="history-sticky">
              <HistoryPanel versions={versions} currentIndex={currentIndex} onSelect={selectVersion} />
            </div>
          </motion.div>
        </div>

        <AnimatePresence>
          {historyOpen && (
            <motion.div
              className="mobile-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button type="button" className="drawer-scrim" aria-label="Close revision history" onClick={() => setHistoryOpen(false)} />
              <motion.div
                className="mobile-drawer"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <HistoryPanel versions={versions} currentIndex={currentIndex} onSelect={selectVersion} onClose={() => setHistoryOpen(false)} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <RevisionEditor
          open={editorOpen}
          draft={draft}
          onDraftChange={updateDraft}
          onReset={resetDraft}
          onClose={closeEditor}
          onApply={applyDraft}
          reducedMotion={reducedMotion}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 7, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
            >
              <Check size={14} aria-hidden="true" /> {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
