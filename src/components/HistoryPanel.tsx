import { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, Clock3, History, X } from "lucide-react";
import { diffText } from "../lib/diff";
import type { DocumentVersion } from "../lib/types";

type HistoryPanelProps = {
  versions: DocumentVersion[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose?: () => void;
};

export function HistoryPanel({ versions, currentIndex, onSelect, onClose }: HistoryPanelProps) {
  const diffs = useMemo(
    () => versions.map((version, index) => {
      if (index === 0 && !version.sourceText) return null;
      return diffText(version.sourceText ?? versions[index - 1]?.text ?? "", version.text);
    }),
    [versions],
  );

  return (
    <aside className="history-panel" aria-label="Revision history">
      <header className="history-heading">
        <div className="history-title">
          <History size={16} aria-hidden="true" />
          <h2>Revision history</h2>
          <span className="count-pill">{versions.length}</span>
        </div>
        {onClose && (
          <button type="button" className="icon-button mobile-only" aria-label="Close revision history" onClick={onClose}>
            <X size={16} />
          </button>
        )}
      </header>
      <div className="history-scroll">
        <div className="history-meta">
          <span>Newest first</span>
          <span>{currentIndex + 1} of {versions.length}</span>
        </div>
        <ol className="history-list">
          {versions.map((version, index) => ({ version, index })).reverse().map(({ version, index }) => {
            const current = index === currentIndex;
            const applied = index < currentIndex;
            const diff = diffs[index];
            return (
              <motion.li layout="position" key={version.id} transition={{ duration: 0.18 }}>
                <button
                  type="button"
                  className={"history-item" + (current ? " is-current" : "")}
                  onClick={() => onSelect(index)}
                  aria-current={current ? "step" : undefined}
                >
                  <span className="history-item-top">
                    <span className="version-label">{version.version}</span>
                    <span className={"version-status" + (current ? " current" : "")}>
                      {index <= currentIndex ? <Check size={12} aria-hidden="true" /> : <Clock3 size={12} aria-hidden="true" />}
                      {current ? "Current" : applied ? "Earlier" : "Next"}
                    </span>
                  </span>
                  <span className="history-item-title">
                    {version.title}
                    <ArrowRight size={14} aria-hidden="true" className="history-arrow" />
                  </span>
                  <span className="history-summary">{version.summary}</span>
                  <span className="history-item-bottom">
                    <span className="author">
                      <span className="avatar">{version.initials}</span>
                      <span>{version.author}</span>
                    </span>
                    {diff && diff.stats.changedPhrases > 0 && (
                      <span className="history-delta">
                        <span>+{diff.stats.addedWords}</span>
                        <span>−{diff.stats.removedWords}</span>
                      </span>
                    )}
                  </span>
                  <span className="timestamp">{version.timestamp}</span>
                </button>
              </motion.li>
            );
          })}
        </ol>
      </div>
      <footer className="history-footer">
        Select a later revision to apply it, or an earlier one to restore it. Each transition starts from the text currently on screen.
      </footer>
    </aside>
  );
}