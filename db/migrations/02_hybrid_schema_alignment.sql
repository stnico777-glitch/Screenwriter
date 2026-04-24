-- Hybrid schema alignment migration
-- Purpose: reconcile older Supabase/local schema variants with current backend expectations.

-- 1) Align beat board naming from older singular table to pluralized model.
DO $$
BEGIN
  IF to_regclass('public.beat_board') IS NOT NULL AND to_regclass('public.beat_boards') IS NULL THEN
    ALTER TABLE beat_board RENAME TO beat_boards;
  END IF;
END $$;

-- 2) Ensure beat_boards has expected column shape.
ALTER TABLE IF EXISTS beat_boards
  ADD COLUMN IF NOT EXISTS name VARCHAR(255);

UPDATE beat_boards
SET name = COALESCE(name, title, 'Main Board')
WHERE name IS NULL;

ALTER TABLE IF EXISTS beat_boards
  ALTER COLUMN name SET DEFAULT 'Main Board';

ALTER TABLE IF EXISTS beat_boards
  ALTER COLUMN name SET NOT NULL;

ALTER TABLE IF EXISTS beat_boards
  DROP COLUMN IF EXISTS order_index,
  DROP COLUMN IF EXISTS title,
  DROP COLUMN IF EXISTS description,
  DROP COLUMN IF EXISTS linked_scene_id;

DO $$
BEGIN
  IF to_regclass('public.beat_columns') IS NULL THEN
    CREATE TABLE beat_columns (
      id BIGSERIAL PRIMARY KEY,
      beat_board_id BIGINT REFERENCES beat_boards(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      order_index INTEGER NOT NULL,
      color VARCHAR(7) DEFAULT '#007bff',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (beat_board_id, order_index)
    );
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.beats') IS NULL THEN
    CREATE TABLE beats (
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
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_beat_boards_project ON beat_boards(project_id);
CREATE INDEX IF NOT EXISTS idx_beat_columns_board ON beat_columns(beat_board_id);
CREATE INDEX IF NOT EXISTS idx_beats_board ON beats(beat_board_id);
CREATE INDEX IF NOT EXISTS idx_beats_column ON beats(column_id);

-- 3) Align production_tags to controller expectations.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'production_tag_type') THEN
    CREATE TYPE production_tag_type AS ENUM ('PROP', 'WARDROBE', 'VEHICLE', 'SET', 'SPECIAL_EFFECT', 'STUNT', 'ANIMAL', 'OTHER');
  END IF;
END $$;

ALTER TABLE IF EXISTS production_tags
  ADD COLUMN IF NOT EXISTS scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS description VARCHAR(255),
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE IF EXISTS production_tags
  ALTER COLUMN tag_type TYPE production_tag_type USING tag_type::production_tag_type;

UPDATE production_tags
SET description = COALESCE(description, tag_value)
WHERE description IS NULL;

ALTER TABLE IF EXISTS production_tags
  ALTER COLUMN description SET NOT NULL;

ALTER TABLE IF EXISTS production_tags
  DROP COLUMN IF EXISTS tag_value;

CREATE INDEX IF NOT EXISTS idx_production_tags_project ON production_tags(project_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_scene ON production_tags(scene_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_element ON production_tags(element_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_type ON production_tags(tag_type);
