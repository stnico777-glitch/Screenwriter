-- Y.js document state per scene for Google Docs-style live sync (Hocuspocus persistence).
-- One row per scene; ydoc_state is the binary Y encoding (Y.encodeStateAsUpdate(ydoc)).
CREATE TABLE IF NOT EXISTS scene_ydoc_state (
  scene_id INTEGER PRIMARY KEY REFERENCES scenes(id) ON DELETE CASCADE,
  ydoc_state BYTEA NOT NULL DEFAULT '\x',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_scene_ydoc_state_updated_at ON scene_ydoc_state(updated_at);
