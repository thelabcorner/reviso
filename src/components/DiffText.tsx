import type { CSSProperties } from "react";
import { splitForHighlight, type DiffSegment, type TextDiff } from "../lib/diff";

type DiffTextProps = {
  diff: TextDiff;
  mode?: "after" | "before";
  animated?: boolean;
  runId?: number;
  highlightDuration?: number;
  stagger?: number;
  reducedMotion?: boolean;
  className?: string;
};

type ChangeStyle = CSSProperties & { "--change-delay": string };

function ChangedText({
  segment,
  mode,
  animated,
  runId,
  stagger,
  reducedMotion,
}: {
  segment: DiffSegment;
  mode: "after" | "before";
  animated: boolean;
  runId: number;
  stagger: number;
  reducedMotion: boolean;
}) {
  const text = mode === "before" ? segment.before : segment.after;
  const removed = mode === "before";
  return splitForHighlight(text).map((part, index) => {
    if (/^\s+$/u.test(part)) return <span key={String(segment.id) + "-space-" + index}>{part}</span>;
    const style: ChangeStyle = {
      "--change-delay": animated && !reducedMotion
        ? String((segment.changeIndex ?? 0) * stagger) + "ms"
        : "0ms",
    };
    return (
      <span
        key={String(runId) + "-" + String(segment.id) + "-" + index}
        className={removed ? "diff-token diff-removed" : "diff-token diff-added"}
        style={style}
      >
        {part}
      </span>
    );
  });
}

export function DiffText({
  diff,
  mode = "after",
  animated = false,
  runId = 0,
  highlightDuration = 1500,
  stagger = 70,
  reducedMotion = false,
  className = "",
}: DiffTextProps) {
  const style = {
    "--highlight-duration": String(highlightDuration) + "ms",
  } as CSSProperties;

  return (
    <div
      className={"diff-copy" + (animated ? " diff-animated" : "") + (reducedMotion ? " diff-reduced" : "") + (className ? " " + className : "")}
      style={style}
      data-diff-mode={mode}
    >
      {diff.segments.map((segment) => {
        if (segment.type === "equal") {
          const text = mode === "before" ? segment.before : segment.after;
          return <span key={"equal-" + segment.id}>{text}</span>;
        }
        if (mode === "after" && segment.type === "delete") return null;
        if (mode === "before" && segment.type === "insert") return null;
        return (
          <span key={String(runId) + "-segment-" + segment.id}>
            <ChangedText
              segment={segment}
              mode={mode}
              animated={animated}
              runId={runId}
              stagger={stagger}
              reducedMotion={reducedMotion}
            />
          </span>
        );
      })}
    </div>
  );
}