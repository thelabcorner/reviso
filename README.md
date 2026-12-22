<p align="center">
  <img src="assets/reviso-hero.svg" alt="Reviso. Word-level revisions, kept local. A v1.0 to v1.1 comparison with changed text and revision history." width="100%" />
</p>

# Reviso

Reviso is a local-first workspace for reviewing text revisions. It combines word-level changes, animated emphasis, revision history, and direct editing in one small browser app.

[![MIT License](https://img.shields.io/badge/license-MIT-101014.svg)](LICENSE)

## What it does

- Compare revisions with an exact-text-preserving word diff.
- Step forward and backward through a sample document's history.
- Create custom revisions by editing the source and revised text side by side.
- Replay changes with adjustable highlight duration and phrase stagger.
- Follow, reduce, or override the operating system motion preference.
- Inspect before and after text together in a static comparison.
- Keep custom revisions and workspace preferences in browser local storage.
- Export the current text, a Markdown change log, or a JSON workspace snapshot.
- Use the diff engine without React through the small core module.

Two sample histories ship with the app: a release announcement and a data-processing policy. They exercise the same revision workflow with short and long form text.

## Run locally

Requirements: Node.js 20.19 or newer.

~~~sh
npm install
npm run dev
~~~

Open the local URL printed by Vite. The production build and TypeScript check are:

~~~sh
npm run check
~~~

## Diff behavior

The core tokenizer keeps whitespace as literal text between words. For ordinary documents, a deterministic longest-common-subsequence alignment groups adjacent additions and removals into readable phrases. Reconstructing either side from its segments returns the original text, including line breaks and spacing.

The alignment table is bounded to four million token-pair cells. Larger inputs use a common-prefix and common-suffix fallback. That fallback still preserves both source strings exactly, but can mark a large middle region as one change. Word counts use Unicode letters and numbers; punctuation-only edits remain visible as changes.

## Project layout

- src/lib/diff.ts: framework-independent tokenizer, alignment, statistics, and compatibility word-token API.
- src/components/DiffText.tsx: static or animated rendering for either side of a diff.
- src/components/HistoryPanel.tsx: revision timeline and status.
- src/components/RevisionEditor.tsx: local editor with a live diff preview.
- src/data/examples.ts: built-in release and policy histories.
- src/lib/storage.ts: guarded local-storage parsing and persistence.

## Privacy and limits

Reviso has no backend and sends no document text over the network. Custom revisions and settings stay in the current browser profile's local storage unless the user exports them. Browser storage can be cleared by the user or evicted by the browser.

Reviso is an experimental document-review interface, not a legal redlining system. Its word-level alignment is designed for readable change emphasis; it does not provide semantic analysis or a guarantee that each replacement phrase is the only possible interpretation.

## License

MIT. See LICENSE.
