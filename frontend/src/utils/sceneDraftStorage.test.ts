import type { Element } from '../services/elementService';
import {
  choosePreferredSceneElements,
  clearSceneDraft,
  loadSceneDraft,
  saveSceneDraft,
} from './sceneDraftStorage';

const makeElement = (content: string, updatedAt: string): Element => ({
  id: 1,
  scene_id: 77,
  order_index: 0,
  type: 'ACTION',
  content,
  created_at: updatedAt,
  updated_at: updatedAt,
});

describe('sceneDraftStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('saves and loads a scene draft snapshot', () => {
    const elements = [makeElement('typed draft', '2026-03-11T10:00:00.000Z')];
    saveSceneDraft({
      projectId: 10,
      sceneId: 20,
      checksum: 'checksum-a',
      updatedAtMs: 1_700_000_000_000,
      elements,
    });

    const loaded = loadSceneDraft(10, 20);
    expect(loaded).not.toBeNull();
    expect(loaded?.checksum).toBe('checksum-a');
    expect(loaded?.elements[0]?.content).toBe('typed draft');
  });

  test('clears a scene draft snapshot', () => {
    saveSceneDraft({
      projectId: 10,
      sceneId: 20,
      checksum: 'checksum-a',
      updatedAtMs: Date.now(),
      elements: [makeElement('draft', '2026-03-11T10:00:00.000Z')],
    });

    clearSceneDraft(10, 20);
    expect(loadSceneDraft(10, 20)).toBeNull();
  });

  test('prefers local draft when draft is newer and checksum differs', () => {
    const serverElements = [makeElement('server', '2026-03-11T09:00:00.000Z')];
    const draft = {
      version: 1 as const,
      projectId: 10,
      sceneId: 20,
      checksum: 'draft-checksum',
      updatedAtMs: Date.parse('2026-03-11T10:00:00.000Z'),
      elements: [makeElement('draft', '2026-03-11T10:00:00.000Z')],
    };

    const preferred = choosePreferredSceneElements(serverElements, 'server-checksum', draft);
    expect(preferred.source).toBe('draft');
    expect(preferred.elements[0]?.content).toBe('draft');
  });

  test('prefers server when checksums match', () => {
    const serverElements = [makeElement('server', '2026-03-11T11:00:00.000Z')];
    const draft = {
      version: 1 as const,
      projectId: 10,
      sceneId: 20,
      checksum: 'server-checksum',
      updatedAtMs: Date.parse('2026-03-11T12:00:00.000Z'),
      elements: [makeElement('draft', '2026-03-11T12:00:00.000Z')],
    };

    const preferred = choosePreferredSceneElements(serverElements, 'server-checksum', draft);
    expect(preferred.source).toBe('server');
    expect(preferred.elements[0]?.content).toBe('server');
  });
});

