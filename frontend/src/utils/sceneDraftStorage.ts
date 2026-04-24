import type { Element } from '../services/elementService';

const DRAFT_PREFIX = 'screenwriter:scene-draft:v1';

export interface SceneDraftSnapshot {
  version: 1;
  projectId: number;
  sceneId: number;
  checksum: string;
  updatedAtMs: number;
  elements: Element[];
}

export type PreferredSceneSource = 'server' | 'draft';

export interface PreferredSceneResult {
  source: PreferredSceneSource;
  elements: Element[];
}

const getDraftKey = (projectId: number, sceneId: number): string =>
  `${DRAFT_PREFIX}:${projectId}:${sceneId}`;

const parseTimestamp = (value: string | undefined): number => {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getLatestServerTimestampMs = (elements: Element[]): number =>
  elements.reduce((latest, element) => Math.max(latest, parseTimestamp(element.updated_at)), 0);

export const saveSceneDraft = (draft: Omit<SceneDraftSnapshot, 'version'>): void => {
  if (typeof window === 'undefined') return;
  const key = getDraftKey(draft.projectId, draft.sceneId);
  const payload: SceneDraftSnapshot = {
    version: 1,
    ...draft,
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota/privacy mode failures and continue best-effort.
  }
};

export const loadSceneDraft = (projectId: number, sceneId: number): SceneDraftSnapshot | null => {
  if (typeof window === 'undefined') return null;
  const key = getDraftKey(projectId, sceneId);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SceneDraftSnapshot>;
    if (
      parsed.version !== 1 ||
      parsed.projectId !== projectId ||
      parsed.sceneId !== sceneId ||
      typeof parsed.checksum !== 'string' ||
      typeof parsed.updatedAtMs !== 'number' ||
      !Array.isArray(parsed.elements)
    ) {
      return null;
    }
    return parsed as SceneDraftSnapshot;
  } catch {
    return null;
  }
};

export const clearSceneDraft = (projectId: number, sceneId: number): void => {
  if (typeof window === 'undefined') return;
  const key = getDraftKey(projectId, sceneId);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures during cleanup.
  }
};

export const choosePreferredSceneElements = (
  serverElements: Element[],
  serverChecksum: string,
  draft: SceneDraftSnapshot | null
): PreferredSceneResult => {
  if (!draft) {
    return { source: 'server', elements: serverElements };
  }
  if (draft.checksum === serverChecksum) {
    return { source: 'server', elements: serverElements };
  }

  const serverUpdatedAtMs = getLatestServerTimestampMs(serverElements);
  if (draft.updatedAtMs >= serverUpdatedAtMs) {
    return { source: 'draft', elements: draft.elements };
  }
  return { source: 'server', elements: serverElements };
};

