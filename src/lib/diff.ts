export type DiffSegment = {
  id: number;
  type: "equal" | "insert" | "delete" | "replace";
  before: string;
  after: string;
  changeIndex?: number;
};

export type DiffStats = {
  addedWords: number;
  removedWords: number;
  changedPhrases: number;
  unchangedWords: number;
};

export type TextDiff = {
  before: string;
  after: string;
  segments: DiffSegment[];
  stats: DiffStats;
  approximate: boolean;
};

type Operation = {
  type: "equal" | "delete" | "insert";
  text: string;
};

const MAX_ALIGNMENT_CELLS = 4_000_000;
const TOKEN_PATTERN = /\s+|[^\s]+/gu;
const WORD_PATTERN = /[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu;

function tokenize(text: string): string[] {
  return text.match(TOKEN_PATTERN) ?? [];
}

function wordCount(text: string): number {
  return text.match(WORD_PATTERN)?.length ?? 0;
}

function pushOperation(operations: Operation[], type: Operation["type"], text: string) {
  if (!text) return;
  const previous = operations.at(-1);
  if (previous?.type === type) previous.text += text;
  else operations.push({ type, text });
}

function fallbackOperations(before: string[], after: string[]): Operation[] {
  const operations: Operation[] = [];
  let prefix = 0;
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  ) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  pushOperation(operations, "equal", after.slice(0, prefix).join(""));
  pushOperation(operations, "delete", before.slice(prefix, before.length - suffix).join(""));
  pushOperation(operations, "insert", after.slice(prefix, after.length - suffix).join(""));
  pushOperation(operations, "equal", suffix ? after.slice(after.length - suffix).join("") : "");
  return operations;
}

function alignTokens(before: string[], after: string[]) {
  const cells = (before.length + 1) * (after.length + 1);
  if (cells > MAX_ALIGNMENT_CELLS) {
    return { operations: fallbackOperations(before, after), approximate: true };
  }

  const columns = after.length + 1;
  const table = new Uint32Array(cells);
  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      table[i * columns + j] =
        before[i] === after[j]
          ? table[(i + 1) * columns + j + 1] + 1
          : Math.max(table[(i + 1) * columns + j], table[i * columns + j + 1]);
    }
  }

  const operations: Operation[] = [];
  let i = 0;
  let j = 0;
  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      pushOperation(operations, "equal", after[j]);
      i += 1;
      j += 1;
    } else if (table[(i + 1) * columns + j] >= table[i * columns + j + 1]) {
      pushOperation(operations, "delete", before[i]);
      i += 1;
    } else {
      pushOperation(operations, "insert", after[j]);
      j += 1;
    }
  }
  while (i < before.length) {
    pushOperation(operations, "delete", before[i]);
    i += 1;
  }
  while (j < after.length) {
    pushOperation(operations, "insert", after[j]);
    j += 1;
  }

  return { operations, approximate: false };
}

function makeSegments(operations: Operation[]): DiffSegment[] {
  const segments: DiffSegment[] = [];
  let removed = "";
  let added = "";
  let changeIndex = 0;

  const flush = () => {
    if (!removed && !added) return;
    const formattingOnly = !removed.trim() && !added.trim();
    const type = formattingOnly
      ? "equal"
      : removed && added
        ? "replace"
        : removed
          ? "delete"
          : "insert";
    segments.push({
      id: segments.length,
      type,
      before: removed,
      after: added,
      changeIndex: formattingOnly ? undefined : changeIndex,
    });
    if (!formattingOnly) changeIndex += 1;
    removed = "";
    added = "";
  };

  for (const operation of operations) {
    if (operation.type === "equal") {
      flush();
      segments.push({
        id: segments.length,
        type: "equal",
        before: operation.text,
        after: operation.text,
      });
    } else if (operation.type === "delete") {
      removed += operation.text;
    } else {
      added += operation.text;
    }
  }
  flush();
  return segments;
}

/**
 * Compare two strings while preserving every space, line break, and character.
 * The LCS table is capped; large documents use a deterministic coarse fallback.
 */
export function diffText(before: string, after: string): TextDiff {
  if (before === after) {
    return {
      before,
      after,
      segments: before ? [{ id: 0, type: "equal", before, after }] : [],
      stats: {
        addedWords: 0,
        removedWords: 0,
        changedPhrases: 0,
        unchangedWords: wordCount(after),
      },
      approximate: false,
    };
  }

  const aligned = alignTokens(tokenize(before), tokenize(after));
  const segments = makeSegments(aligned.operations);
  const stats = segments.reduce<DiffStats>(
    (total, segment) => {
      if (segment.type === "equal") total.unchangedWords += wordCount(segment.after);
      if (segment.type === "insert" || segment.type === "replace") {
        total.addedWords += wordCount(segment.after);
      }
      if (segment.type === "delete" || segment.type === "replace") {
        total.removedWords += wordCount(segment.before);
      }
      if (segment.type !== "equal") total.changedPhrases += 1;
      return total;
    },
    { addedWords: 0, removedWords: 0, changedPhrases: 0, unchangedWords: 0 },
  );

  return { before, after, segments, stats, approximate: aligned.approximate };
}

export function splitForHighlight(text: string): string[] {
  return text.split(/(\s+)/u).filter(Boolean);
}

export type Word = { text: string; changed: boolean };
export type Tokenized = { gaps: string[]; words: Word[]; trailing: string };
export type WordDiff = {
  before: Tokenized;
  after: Tokenized;
  added: number;
  removed: number;
};

type MarkedPiece = { text: string; changed: boolean };

function tokenizeMarked(pieces: MarkedPiece[]): Tokenized {
  const gaps: string[] = [];
  const words: Word[] = [];
  let pendingGap = "";
  for (const piece of pieces) {
    for (const part of piece.text.split(/(\s+)/u).filter(Boolean)) {
      if (/^\s+$/u.test(part)) pendingGap += part;
      else {
        gaps.push(pendingGap);
        words.push({ text: part, changed: piece.changed });
        pendingGap = "";
      }
    }
  }
  return { gaps, words, trailing: pendingGap };
}

/**
 * Compatibility shape for the compact prototype. Both sides are produced by
 * the same bounded engine as diffText, so the two views cannot drift apart.
 */
export function diffWords(before: string, after: string): WordDiff {
  const diff = diffText(before, after);
  const beforePieces = diff.segments.map((segment) => ({
    text: segment.before,
    changed: segment.type === "delete" || segment.type === "replace",
  }));
  const afterPieces = diff.segments.map((segment) => ({
    text: segment.after,
    changed: segment.type === "insert" || segment.type === "replace",
  }));
  return {
    before: tokenizeMarked(beforePieces),
    after: tokenizeMarked(afterPieces),
    added: diff.stats.addedWords,
    removed: diff.stats.removedWords,
  };
}
