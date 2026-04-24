-- Add Beat Board table for visual story planning
CREATE TABLE IF NOT EXISTS beat_boards (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL DEFAULT 'Main Board',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, name)
);

CREATE TABLE IF NOT EXISTS beat_columns (
    id BIGSERIAL PRIMARY KEY,
    beat_board_id BIGINT REFERENCES beat_boards(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    order_index INTEGER NOT NULL,
    color VARCHAR(7) DEFAULT '#007bff',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (beat_board_id, order_index)
);

CREATE TABLE IF NOT EXISTS beats (
    id BIGSERIAL PRIMARY KEY,
    beat_board_id BIGINT REFERENCES beat_boards(id) ON DELETE CASCADE,
    column_id BIGINT REFERENCES beat_columns(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#ffffff',
    order_index INTEGER NOT NULL,
    linked_scene_id BIGINT REFERENCES scenes(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (column_id, order_index)
);

CREATE INDEX IF NOT EXISTS idx_beats_board ON beats(beat_board_id);
CREATE INDEX IF NOT EXISTS idx_beats_column ON beats(column_id);
CREATE INDEX IF NOT EXISTS idx_beat_columns_board ON beat_columns(beat_board_id);

