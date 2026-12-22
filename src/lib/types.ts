export type MotionPreference = "system" | "reduced" | "full";

export type AnimationSettings = {
  highlightDuration: number;
  stagger: number;
  motion: MotionPreference;
};

export type RevisionDraft = {
  title: string;
  before: string;
  after: string;
};

export type DocumentVersion = {
  id: string;
  version: string;
  title: string;
  summary: string;
  author: string;
  initials: string;
  timestamp: string;
  text: string;
  sourceText?: string;
  custom?: boolean;
};

export type DocumentExample = {
  id: string;
  title: string;
  category: string;
  initialVersionId: string;
  versions: DocumentVersion[];
};

export type WorkspaceState = {
  documentId: string;
  currentByDocument: Record<string, string>;
  customByDocument: Record<string, DocumentVersion[]>;
  drafts: Record<string, RevisionDraft>;
  settings: AnimationSettings;
  compare: boolean;
};
