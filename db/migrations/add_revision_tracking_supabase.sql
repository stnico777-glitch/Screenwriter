-- Supabase-Compatible Revision Tracking Migration
-- Run this in Supabase SQL Editor

-- 1. Create Revision Status Enum
DO $$ BEGIN
    CREATE TYPE revision_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Project Revision Settings Table
CREATE TABLE IF NOT EXISTS project_revision_settings (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE UNIQUE NOT NULL,
    revision_mode_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Element Revisions Table
CREATE TABLE IF NOT EXISTS element_revisions (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    element_id BIGINT REFERENCES elements(id) ON DELETE CASCADE,
    scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE NOT NULL,
    revision_type VARCHAR(20) NOT NULL CHECK (revision_type IN ('ADDED', 'MODIFIED', 'DELETED')),
    old_content JSONB,
    new_content JSONB,
    revision_number INTEGER NOT NULL,
    status revision_status DEFAULT 'PENDING',
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    accepted_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ
);

-- 4. Revision Sessions Table (Optional)
CREATE TABLE IF NOT EXISTS revision_sessions (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    session_name VARCHAR(255),
    description TEXT,
    revision_number INTEGER NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, revision_number)
);

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_element_revisions_project ON element_revisions(project_id);
CREATE INDEX IF NOT EXISTS idx_element_revisions_element ON element_revisions(element_id);
CREATE INDEX IF NOT EXISTS idx_element_revisions_scene ON element_revisions(scene_id);
CREATE INDEX IF NOT EXISTS idx_element_revisions_status ON element_revisions(status);
CREATE INDEX IF NOT EXISTS idx_element_revisions_revision_number ON element_revisions(project_id, revision_number);
CREATE INDEX IF NOT EXISTS idx_revision_sessions_project ON revision_sessions(project_id);

-- 6. Function: Get Next Revision Number
CREATE OR REPLACE FUNCTION get_next_revision_number(p_project_id BIGINT)
RETURNS INTEGER AS $$
DECLARE
    next_revision INTEGER;
BEGIN
    SELECT COALESCE(MAX(revision_number), 0) + 1
    INTO next_revision
    FROM element_revisions
    WHERE project_id = p_project_id;
    
    RETURN next_revision;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Function: Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. Trigger for updated_at
DROP TRIGGER IF EXISTS update_project_revision_settings_updated_at ON project_revision_settings;
CREATE TRIGGER update_project_revision_settings_updated_at
    BEFORE UPDATE ON project_revision_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 9. Row Level Security Policies

-- Enable RLS
ALTER TABLE project_revision_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE element_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE revision_sessions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own revision settings" ON project_revision_settings;
DROP POLICY IF EXISTS "Users can update their own revision settings" ON project_revision_settings;
DROP POLICY IF EXISTS "Users can insert their own revision settings" ON project_revision_settings;
DROP POLICY IF EXISTS "Users can view revisions for their projects" ON element_revisions;
DROP POLICY IF EXISTS "Users can create revisions for their projects" ON element_revisions;
DROP POLICY IF EXISTS "Users can update revisions for their projects" ON element_revisions;
DROP POLICY IF EXISTS "Users can view revision sessions for their projects" ON revision_sessions;
DROP POLICY IF EXISTS "Users can create revision sessions for their projects" ON revision_sessions;

-- Project Revision Settings Policies
CREATE POLICY "Users can view their own revision settings"
    ON project_revision_settings
    FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own revision settings"
    ON project_revision_settings
    FOR UPDATE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own revision settings"
    ON project_revision_settings
    FOR INSERT
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Element Revisions Policies
CREATE POLICY "Users can view revisions for their projects"
    ON element_revisions
    FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create revisions for their projects"
    ON element_revisions
    FOR INSERT
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update revisions for their projects"
    ON element_revisions
    FOR UPDATE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Revision Sessions Policies
CREATE POLICY "Users can view revision sessions for their projects"
    ON revision_sessions
    FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create revision sessions for their projects"
    ON revision_sessions
    FOR INSERT
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON project_revision_settings TO authenticated;
GRANT ALL ON element_revisions TO authenticated;
GRANT ALL ON revision_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION get_next_revision_number(BIGINT) TO authenticated;

