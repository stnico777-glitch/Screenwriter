import React from 'react';
import { act, render } from '@testing-library/react';
import { useYjsSceneSync, type UseYjsSceneSyncOptions } from './useYjsSceneSync';
import type { Element } from '../services/elementService';

type MockProviderInstance = {
  config: Record<string, unknown>;
  forceSync: jest.Mock<void, []>;
  destroy: jest.Mock<void, []>;
};

const mockProviderInstances: MockProviderInstance[] = [];

jest.mock('@hocuspocus/provider', () => ({
  HocuspocusProvider: function MockHocuspocusProvider(config: Record<string, unknown>) {
    const instance: MockProviderInstance = {
      config,
      forceSync: jest.fn(),
      destroy: jest.fn(),
    };
    mockProviderInstances.push(instance);
    return instance;
  },
}));

const seedElement = (sceneId: number): Element => ({
  id: 1,
  scene_id: sceneId,
  order_index: 0,
  type: 'ACTION',
  content: 'HELLO',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

const createDeferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

const createMockYDoc = (initialLength = 0) => {
  const currentLength = initialLength;
  return {
    getXmlFragment: () => ({
      get length() {
        return currentLength;
      },
    }),
  };
};

const createMockEditor = (blocks: Array<{ type?: string; text?: string }> = []) => ({
  getJSON: () => ({
    type: 'doc',
    content: blocks.map((block) => ({
      type: 'screenplayBlock',
      attrs: { type: block.type || 'ACTION' },
      content: block.text ? [{ type: 'text', text: block.text }] : [],
    })),
  }),
});

function HookHarness(props: UseYjsSceneSyncOptions) {
  useYjsSceneSync(props);
  return null;
}

describe('useYjsSceneSync initial seeding', () => {
  beforeEach(() => {
    mockProviderInstances.length = 0;
    jest.useRealTimers();
  });

  test('seeds only once when onSynced fires concurrently', async () => {
    const ydoc = createMockYDoc(0);
    const deferred = createDeferred<Element[]>();
    const loadSeedElements = jest.fn(() => deferred.promise);
    const applySeedElements = jest.fn();

    render(
      <HookHarness
        enabled
        projectId={10}
        sceneId={20}
        collabWsUrl="ws://localhost:1234"
        ydoc={ydoc as never}
        editor={createMockEditor() as never}
        loadSeedElements={loadSeedElements}
        applySeedElements={applySeedElements}
        saveProjection={async (elements) => elements}
      />
    );

    const provider = mockProviderInstances[0];
    expect(provider).toBeDefined();
    const onSynced = provider.config.onSynced as (() => Promise<void>) | undefined;
    expect(onSynced).toBeDefined();

    await act(async () => {
      const first = onSynced!();
      const second = onSynced!();
      deferred.resolve([seedElement(20)]);
      await Promise.all([first, second]);
    });

    expect(loadSeedElements).toHaveBeenCalledTimes(1);
    expect(applySeedElements).toHaveBeenCalledTimes(1);
    expect(provider.forceSync).toHaveBeenCalledTimes(1);
  });

  test('does not seed when Yjs doc already has content', async () => {
    const ydoc = createMockYDoc(1);
    const loadSeedElements = jest.fn(async () => [seedElement(20)]);
    const applySeedElements = jest.fn();
    const onRemoteContentLoaded = jest.fn();
    const originalRAF = window.requestAnimationFrame;
    window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    }) as typeof window.requestAnimationFrame;

    render(
      <HookHarness
        enabled
        projectId={10}
        sceneId={20}
        collabWsUrl="ws://localhost:1234"
        ydoc={ydoc as never}
        editor={createMockEditor([{ type: 'ACTION', text: 'Remote content' }]) as never}
        loadSeedElements={loadSeedElements}
        applySeedElements={applySeedElements}
        onRemoteContentLoaded={onRemoteContentLoaded}
        saveProjection={async (elements) => elements}
      />
    );

    const provider = mockProviderInstances[0];
    const onSynced = provider.config.onSynced as (() => Promise<void>) | undefined;

    await act(async () => {
      await onSynced?.();
    });

    expect(loadSeedElements).not.toHaveBeenCalled();
    expect(applySeedElements).not.toHaveBeenCalled();
    expect(onRemoteContentLoaded).toHaveBeenCalledTimes(1);
    window.requestAnimationFrame = originalRAF;
  });

  test('does not reseed after initial seed across repeated sync events', async () => {
    const ydoc = createMockYDoc(0);
    const loadSeedElements = jest.fn(async () => [seedElement(20)]);
    const applySeedElements = jest.fn();

    render(
      <HookHarness
        enabled
        projectId={10}
        sceneId={20}
        collabWsUrl="ws://localhost:1234"
        ydoc={ydoc as never}
        editor={createMockEditor() as never}
        loadSeedElements={loadSeedElements}
        applySeedElements={applySeedElements}
        saveProjection={async (elements) => elements}
      />
    );

    const provider = mockProviderInstances[0];
    const onSynced = provider.config.onSynced as (() => Promise<void>) | undefined;

    await act(async () => {
      for (let i = 0; i < 10; i++) {
        await onSynced?.();
      }
    });

    expect(loadSeedElements).toHaveBeenCalledTimes(1);
    expect(applySeedElements).toHaveBeenCalledTimes(1);
    expect(provider.forceSync).toHaveBeenCalledTimes(1);
  });

  test('seeds when synced doc only has placeholder block', async () => {
    const ydoc = createMockYDoc(1);
    const loadSeedElements = jest.fn(async () => [seedElement(20)]);
    const applySeedElements = jest.fn();

    render(
      <HookHarness
        enabled
        projectId={10}
        sceneId={20}
        collabWsUrl="ws://localhost:1234"
        ydoc={ydoc as never}
        editor={createMockEditor() as never}
        loadSeedElements={loadSeedElements}
        applySeedElements={applySeedElements}
        saveProjection={async (elements) => elements}
      />
    );

    const provider = mockProviderInstances[0];
    const onSynced = provider.config.onSynced as (() => Promise<void>) | undefined;

    await act(async () => {
      await onSynced?.();
    });

    expect(loadSeedElements).toHaveBeenCalledTimes(1);
    expect(applySeedElements).toHaveBeenCalledTimes(1);
    expect(provider.forceSync).toHaveBeenCalledTimes(1);
  });

  test('periodically force-syncs when unsynced changes exist', async () => {
    jest.useFakeTimers();
    const ydoc = createMockYDoc(1);

    render(
      <HookHarness
        enabled
        projectId={10}
        sceneId={20}
        collabWsUrl="ws://localhost:1234"
        ydoc={ydoc as never}
        editor={createMockEditor([{ type: 'ACTION', text: 'Remote content' }]) as never}
        loadSeedElements={async () => [seedElement(20)]}
        applySeedElements={jest.fn()}
        saveProjection={async (elements) => elements}
      />
    );

    const provider = mockProviderInstances[0];
    const onUnsyncedChanges = provider.config.onUnsyncedChanges as
      | ((payload: { unsyncedChanges: number }) => void)
      | undefined;

    await act(async () => {
      onUnsyncedChanges?.({ unsyncedChanges: 2 });
      jest.advanceTimersByTime(2000);
    });

    expect(provider.forceSync).toHaveBeenCalled();
  });
});
