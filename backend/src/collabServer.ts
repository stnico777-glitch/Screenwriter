/**
 * Hocuspocus WebSocket server for Y.js document sync (Google Docs-style live saving).
 * Run with: npx ts-node src/collabServer.ts
 * Or: npm run build && node dist/collabServer.js
 *
 * Document name format: project:{projectId}:scene:{sceneId}
 * Persistence: scene_ydoc_state table (scene_id, ydoc_state BYTEA).
 */
import dotenv from 'dotenv';
import { pool } from './config/database';
import { loadEnv } from './config/env';
import { verifyAccessToken } from './utils/jwtVerifier';

dotenv.config();
const env = loadEnv();

const COLLAB_PORT = parseInt(process.env.COLLAB_PORT || '1234', 10);
const ALLOW_DEV_COLLAB_ANON =
  process.env.COLLAB_ALLOW_DEV_ANON === 'true' ||
  (process.env.COLLAB_ALLOW_DEV_ANON !== 'false' && env.nodeEnv === 'development');
const ACCESS_CACHE_TTL_MS = 15_000;

function parseDocumentName(documentName: string): { projectId: number; sceneId: number } | null {
  const match = /^project:(\d+):scene:(\d+)$/.exec(documentName);
  if (!match) return null;
  return { projectId: parseInt(match[1], 10), sceneId: parseInt(match[2], 10) };
}

const sceneMappingCache = new Map<string, { value: boolean; expiresAt: number }>();
const sceneAccessCache = new Map<string, { value: boolean; expiresAt: number }>();

const getCachedBoolean = (
  cache: Map<string, { value: boolean; expiresAt: number }>,
  key: string
): boolean | null => {
  const cached = cache.get(key);
  if (!cached) return null;
  if (cached.expiresAt < Date.now()) {
    cache.delete(key);
    return null;
  }
  return cached.value;
};

const setCachedBoolean = (
  cache: Map<string, { value: boolean; expiresAt: number }>,
  key: string,
  value: boolean
) => {
  cache.set(key, { value, expiresAt: Date.now() + ACCESS_CACHE_TTL_MS });
};

const logTiming = (operation: string, startMs: number, data: Record<string, unknown>) => {
  console.info('[collab.timing]', {
    operation,
    durationMs: Date.now() - startMs,
    ...data,
  });
};

async function validateSceneMapping(projectId: number, sceneId: number): Promise<boolean> {
  const cacheKey = `${projectId}:${sceneId}`;
  const cached = getCachedBoolean(sceneMappingCache, cacheKey);
  if (cached !== null) return cached;
  const startMs = Date.now();
  const result = await pool.query(
    'SELECT 1 FROM scenes WHERE id = $1 AND project_id = $2',
    [sceneId, projectId]
  );
  const valid = result.rows.length > 0;
  setCachedBoolean(sceneMappingCache, cacheKey, valid);
  logTiming('validateSceneMapping', startMs, { projectId, sceneId, valid, cacheHit: false });
  return valid;
}

async function checkSceneAccess(projectId: number, sceneId: number, userId: string): Promise<boolean> {
  const cacheKey = `${projectId}:${sceneId}:${userId}`;
  const cached = getCachedBoolean(sceneAccessCache, cacheKey);
  if (cached !== null) return cached;
  const startMs = Date.now();
  if (ALLOW_DEV_COLLAB_ANON && userId === 'dev-anon') {
    const result = await pool.query(
      'SELECT 1 FROM scenes s JOIN projects p ON p.id = s.project_id WHERE p.id = $1 AND s.id = $2',
      [projectId, sceneId]
    );
    const allowed = result.rows.length > 0;
    setCachedBoolean(sceneAccessCache, cacheKey, allowed);
    logTiming('checkSceneAccess.devAnon', startMs, { projectId, sceneId, allowed, cacheHit: false });
    return allowed;
  }
  const result = await pool.query(
    `SELECT 1
       FROM scenes s
       JOIN projects p ON p.id = s.project_id
      WHERE s.id = $1
        AND s.project_id = $2
        AND p.user_id = $3`,
    [sceneId, projectId, userId]
  );
  const allowed = result.rows.length > 0;
  setCachedBoolean(sceneAccessCache, cacheKey, allowed);
  setCachedBoolean(sceneMappingCache, `${projectId}:${sceneId}`, allowed);
  logTiming('checkSceneAccess.user', startMs, { projectId, sceneId, allowed, cacheHit: false });
  return allowed;
}

// Dynamic require for ESM-compatible packages (Hocuspocus uses CJS build)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Server } = require('@hocuspocus/server');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Database } = require('@hocuspocus/extension-database');

const databaseExtension = new Database({
  fetch: async ({ documentName }: { documentName: string }) => {
    const fetchStartMs = Date.now();
    const parsed = parseDocumentName(documentName);
    if (!parsed) {
      console.warn('[collab.fetch] invalid document name', { documentName });
      return null;
    }
    const { sceneId, projectId } = parsed;
    const validScene = await validateSceneMapping(projectId, sceneId);
    if (!validScene) {
      console.warn('[collab.fetch] scene mapping mismatch', { documentName, projectId, sceneId });
      return null;
    }
    const result = await pool.query(
      'SELECT ydoc_state FROM scene_ydoc_state WHERE scene_id = $1',
      [sceneId]
    );
    if (result.rows.length === 0 || !result.rows[0].ydoc_state) {
      console.info('[collab.fetch] miss', { projectId, sceneId });
      logTiming('collab.fetch', fetchStartMs, { projectId, sceneId, hit: false });
      return null;
    }
    const buf = result.rows[0].ydoc_state as Buffer;
    console.info('[collab.fetch] hit', { projectId, sceneId, size: buf.length });
    logTiming('collab.fetch', fetchStartMs, { projectId, sceneId, hit: true, size: buf.length });
    return new Uint8Array(buf);
  },
  store: async ({ documentName, state }: { documentName: string; state: Buffer }) => {
    const storeStartMs = Date.now();
    const parsed = parseDocumentName(documentName);
    if (!parsed) {
      console.warn('[collab.store] invalid document name', { documentName });
      return;
    }
    const { sceneId, projectId } = parsed;
    const validScene = await validateSceneMapping(projectId, sceneId);
    if (!validScene) {
      console.warn('[collab.store] scene mapping mismatch', { documentName, projectId, sceneId });
      return;
    }
    await pool.query(
      `INSERT INTO scene_ydoc_state (scene_id, ydoc_state, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (scene_id) DO UPDATE SET ydoc_state = $2, updated_at = CURRENT_TIMESTAMP`,
      [sceneId, state]
    );
    console.info('[collab.store] persisted', {
      projectId,
      sceneId,
      size: state.length,
      at: new Date().toISOString(),
    });
    logTiming('collab.store', storeStartMs, { projectId, sceneId, size: state.length });
  },
});

const server = new Server({
  name: 'screenwriter-collab',
  port: COLLAB_PORT,
  debounce: 500,
  maxDebounce: 2000,
  unloadImmediately: true,
  quiet: env.nodeEnv !== 'development',
  extensions: [databaseExtension],
  async onAuthenticate({ documentName, token }: { documentName: string; token: string }) {
    const authStartMs = Date.now();
    const parsed = parseDocumentName(documentName);
    try {
      if (!token) throw new Error('Authentication required');
      const identity = await verifyAccessToken(token);
      if (!parsed) throw new Error('Invalid document name');
      const hasAccess = await checkSceneAccess(parsed.projectId, parsed.sceneId, identity.userId);
      if (!hasAccess) throw new Error('Access denied to this project');
      console.info('[collab.auth] success', {
        userId: identity.userId,
        projectId: parsed.projectId,
        sceneId: parsed.sceneId,
      });
      logTiming('collab.auth.success', authStartMs, {
        userId: identity.userId,
        projectId: parsed.projectId,
        sceneId: parsed.sceneId,
      });
      return { userId: identity.userId, username: identity.username };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn('[collab.auth] failed', {
        projectId: parsed?.projectId ?? null,
        sceneId: parsed?.sceneId ?? null,
        reason,
      });
      if (ALLOW_DEV_COLLAB_ANON && parsed) {
        const hasDevAccess = await checkSceneAccess(parsed.projectId, parsed.sceneId, 'dev-anon');
        if (hasDevAccess) {
          console.warn('[collab.auth] allowing dev anonymous connection', {
            projectId: parsed.projectId,
            sceneId: parsed.sceneId,
          });
          logTiming('collab.auth.devAnon', authStartMs, {
            projectId: parsed.projectId,
            sceneId: parsed.sceneId,
          });
          return { userId: 'dev-anon', username: 'dev-anon' };
        }
      }
      logTiming('collab.auth.failed', authStartMs, {
        projectId: parsed?.projectId ?? null,
        sceneId: parsed?.sceneId ?? null,
      });
      throw error;
    }
  },
});

server.listen(COLLAB_PORT, () => {
  console.log(`Hocuspocus collab server listening on port ${COLLAB_PORT}`);
});
