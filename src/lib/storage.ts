import type { DocumentVersion, WorkspaceState } from "./types";

export const STORAGE_KEY = "reviso-workspace-v1";

const DEFAULT_SETTINGS = {
  highlightDuration: 1500,
  stagger: 70,
  motion: "system" as const,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStringMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

function readVersion(value: unknown): DocumentVersion | null {
  if (!isRecord(value)) return null;
  const required = ["id", "version", "title", "summary", "author", "initials", "timestamp", "text"];
  if (!required.every((key) => typeof value[key] === "string")) return null;
  return {
    id: value.id as string,
    version: value.version as string,
    title: value.title as string,
    summary: value.summary as string,
    author: value.author as string,
    initials: value.initials as string,
    timestamp: value.timestamp as string,
    text: value.text as string,
    sourceText: typeof value.sourceText === "string" ? value.sourceText : undefined,
    custom: value.custom === true,
  };
}

function readCustomMap(value: unknown): Record<string, DocumentVersion[]> {
  if (!isRecord(value)) return {};
  const result: Record<string, DocumentVersion[]> = {};
  for (const [key, items] of Object.entries(value)) {
    if (!Array.isArray(items)) continue;
    result[key] = items.map(readVersion).filter((item): item is DocumentVersion => Boolean(item && item.custom));
  }
  return result;
}

function readDraftMap(value: unknown) {
  if (!isRecord(value)) return {};
  const result: WorkspaceState["drafts"] = {};
  for (const [key, draft] of Object.entries(value)) {
    if (!isRecord(draft)) continue;
    if (
      typeof draft.title === "string" &&
      typeof draft.before === "string" &&
      typeof draft.after === "string"
    ) {
      result[key] = { title: draft.title, before: draft.before, after: draft.after };
    }
  }
  return result;
}

export function createDefaultWorkspace(): WorkspaceState {
  return {
    documentId: "policy",
    currentByDocument: {},
    customByDocument: {},
    drafts: {},
    settings: { ...DEFAULT_SETTINGS },
    compare: false,
  };
}

export function loadWorkspace(): WorkspaceState {
  const fallback = createDefaultWorkspace();
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value)) return fallback;

    const settings = isRecord(value.settings) ? value.settings : {};
    const motion =
      settings.motion === "reduced" || settings.motion === "full" || settings.motion === "system"
        ? settings.motion
        : DEFAULT_SETTINGS.motion;
    const duration =
      typeof settings.highlightDuration === "number" && Number.isFinite(settings.highlightDuration)
        ? Math.max(0, Math.min(4000, settings.highlightDuration))
        : DEFAULT_SETTINGS.highlightDuration;
    const stagger =
      typeof settings.stagger === "number" && Number.isFinite(settings.stagger)
        ? Math.max(0, Math.min(200, settings.stagger))
        : DEFAULT_SETTINGS.stagger;

    return {
      documentId: typeof value.documentId === "string" ? value.documentId : fallback.documentId,
      currentByDocument: readStringMap(value.currentByDocument),
      customByDocument: readCustomMap(value.customByDocument),
      drafts: readDraftMap(value.drafts),
      settings: { highlightDuration: duration, stagger, motion },
      compare: typeof value.compare === "boolean" ? value.compare : fallback.compare,
    };
  } catch {
    return fallback;
  }
}

export function saveWorkspace(workspace: WorkspaceState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}
