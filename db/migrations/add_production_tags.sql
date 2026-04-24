-- Add Production Tags table for production elements
DO $$ BEGIN
    CREATE TYPE production_tag_type AS ENUM ('PROP', 'WARDROBE', 'VEHICLE', 'SET', 'SPECIAL_EFFECT', 'STUNT', 'ANIMAL', 'OTHER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS production_tags (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE,
    element_id BIGINT REFERENCES elements(id) ON DELETE CASCADE,
    scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE,
    tag_type production_tag_type NOT NULL,
    description VARCHAR(255) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_production_tags_project ON production_tags(project_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_scene ON production_tags(scene_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_element ON production_tags(element_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_type ON production_tags(tag_type);

