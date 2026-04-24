-- Base Schema for Screenwriter App (Supabase-Compatible)
-- Run this FIRST in Supabase SQL Editor

-- ============================================
-- 1. ENUMS
-- ============================================

-- Element types
DO $$ BEGIN
    CREATE TYPE element_type AS ENUM (
        'SCENE_HEADING', 'ACTION', 'CHARACTER', 
        'PARENTHETICAL', 'DIALOGUE', 'TRANSITION', 
        'SHOT', 'NOTE'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Transition types
DO $$ BEGIN
    CREATE TYPE transition_type AS ENUM (
        'CUT_TO', 'FADE_IN', 'FADE_OUT', 'FADE_TO', 
        'DISSOLVE_TO', 'BACK_TO', 'MATCH_CUT_TO', 
        'JUMP_CUT_TO', 'FADE_TO_BLACK'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Character extensions
DO $$ BEGIN
    CREATE TYPE character_extension AS ENUM ('VO', 'OS', 'OC', 'SUBTITLE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Scene intro types
DO $$ BEGIN
    CREATE TYPE scene_intro_type AS ENUM ('INT', 'EXT', 'INT_EXT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Scene time types
DO $$ BEGIN
    CREATE TYPE scene_time_type AS ENUM ('DAY', 'NIGHT', 'DAWN', 'DUSK', 'CONTINUOUS', 'LATER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- 2. CORE TABLES
-- ============================================

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Characters table (needed before scenes/elements)
CREATE TABLE IF NOT EXISTS characters (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    first_appearance_scene_id BIGINT,
    line_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, name)
);

-- Locations table
CREATE TABLE IF NOT EXISTS locations (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scene_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, name)
);

-- Scenes table
CREATE TABLE IF NOT EXISTS scenes (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    order_index INTEGER NOT NULL,
    intro_type scene_intro_type,
    location_id BIGINT REFERENCES locations(id),
    time_type scene_time_type,
    heading_text VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, order_index)
);

-- Elements table
CREATE TABLE IF NOT EXISTS elements (
    id BIGSERIAL PRIMARY KEY,
    scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE NOT NULL,
    order_index INTEGER NOT NULL,
    type element_type NOT NULL,
    content TEXT NOT NULL,
    character_id BIGINT REFERENCES characters(id),
    parenthetical TEXT,
    extension character_extension,
    transition transition_type,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (scene_id, order_index)
);

-- Update characters table to reference scenes (circular dependency resolved)
ALTER TABLE characters 
    DROP CONSTRAINT IF EXISTS fk_characters_scene;
ALTER TABLE characters 
    ADD CONSTRAINT fk_characters_scene 
    FOREIGN KEY (first_appearance_scene_id) REFERENCES scenes(id);

-- ============================================
-- 3. SUPPORTING TABLES
-- ============================================

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    element_id BIGINT REFERENCES elements(id) ON DELETE CASCADE,
    scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_highlight BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index cards table
CREATE TABLE IF NOT EXISTS index_cards (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    order_index INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    linked_scene_id BIGINT REFERENCES scenes(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, order_index)
);

-- Synopses table
CREATE TABLE IF NOT EXISTS synopses (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE UNIQUE NOT NULL,
    logline VARCHAR(255),
    full_synopsis TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Storyboards table
CREATE TABLE IF NOT EXISTS storyboards (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    scene_id BIGINT REFERENCES scenes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    image_url VARCHAR(512),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project versions table
CREATE TABLE IF NOT EXISTS project_versions (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    version_number INTEGER NOT NULL,
    content JSONB NOT NULL,
    export_format VARCHAR(50),
    page_count INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, version_number)
);

-- Production tags table
CREATE TABLE IF NOT EXISTS production_tags (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    element_id BIGINT REFERENCES elements(id) ON DELETE CASCADE,
    tag_type VARCHAR(50) NOT NULL,
    tag_value VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Beat board table
CREATE TABLE IF NOT EXISTS beat_board (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    order_index INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    linked_scene_id BIGINT REFERENCES scenes(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, order_index)
);

-- ============================================
-- 4. INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_scenes_project ON scenes(project_id);
CREATE INDEX IF NOT EXISTS idx_elements_scene ON elements(scene_id);
CREATE INDEX IF NOT EXISTS idx_elements_character ON elements(character_id);
CREATE INDEX IF NOT EXISTS idx_characters_project ON characters(project_id);
CREATE INDEX IF NOT EXISTS idx_locations_project ON locations(project_id);
CREATE INDEX IF NOT EXISTS idx_notes_project ON notes(project_id);
CREATE INDEX IF NOT EXISTS idx_index_cards_project ON index_cards(project_id);
CREATE INDEX IF NOT EXISTS idx_storyboards_project ON storyboards(project_id);
CREATE INDEX IF NOT EXISTS idx_production_tags_project ON production_tags(project_id);
CREATE INDEX IF NOT EXISTS idx_beat_board_project ON beat_board(project_id);

-- ============================================
-- 5. VIEWS
-- ============================================

-- Character breakdown view
CREATE OR REPLACE VIEW character_breakdown AS
SELECT 
    c.project_id, 
    c.name, 
    c.description, 
    c.first_appearance_scene_id, 
    COUNT(e.id) AS dialogue_count
FROM characters c 
LEFT JOIN elements e ON e.character_id = c.id AND e.type = 'DIALOGUE' 
GROUP BY c.id;

-- ============================================
-- 6. FUNCTIONS
-- ============================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 7. TRIGGERS
-- ============================================

-- Auto-update updated_at for all tables
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_scenes_updated_at ON scenes;
CREATE TRIGGER update_scenes_updated_at
    BEFORE UPDATE ON scenes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_elements_updated_at ON elements;
CREATE TRIGGER update_elements_updated_at
    BEFORE UPDATE ON elements
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_characters_updated_at ON characters;
CREATE TRIGGER update_characters_updated_at
    BEFORE UPDATE ON characters
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_locations_updated_at ON locations;
CREATE TRIGGER update_locations_updated_at
    BEFORE UPDATE ON locations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE index_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE synopses ENABLE ROW LEVEL SECURITY;
ALTER TABLE storyboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE beat_board ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 9. RLS POLICIES
-- ============================================

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
    ON profiles FOR UPDATE
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
    ON profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

-- Projects policies
DROP POLICY IF EXISTS "Users can view own projects" ON projects;
CREATE POLICY "Users can view own projects"
    ON projects FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own projects" ON projects;
CREATE POLICY "Users can create own projects"
    ON projects FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own projects" ON projects;
CREATE POLICY "Users can update own projects"
    ON projects FOR UPDATE
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own projects" ON projects;
CREATE POLICY "Users can delete own projects"
    ON projects FOR DELETE
    USING (auth.uid() = user_id);

-- Scenes policies
DROP POLICY IF EXISTS "Users can view scenes in own projects" ON scenes;
CREATE POLICY "Users can view scenes in own projects"
    ON scenes FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can create scenes in own projects" ON scenes;
CREATE POLICY "Users can create scenes in own projects"
    ON scenes FOR INSERT
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update scenes in own projects" ON scenes;
CREATE POLICY "Users can update scenes in own projects"
    ON scenes FOR UPDATE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete scenes in own projects" ON scenes;
CREATE POLICY "Users can delete scenes in own projects"
    ON scenes FOR DELETE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Elements policies
DROP POLICY IF EXISTS "Users can view elements in own projects" ON elements;
CREATE POLICY "Users can view elements in own projects"
    ON elements FOR SELECT
    USING (
        scene_id IN (
            SELECT s.id FROM scenes s
            JOIN projects p ON s.project_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can create elements in own projects" ON elements;
CREATE POLICY "Users can create elements in own projects"
    ON elements FOR INSERT
    WITH CHECK (
        scene_id IN (
            SELECT s.id FROM scenes s
            JOIN projects p ON s.project_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update elements in own projects" ON elements;
CREATE POLICY "Users can update elements in own projects"
    ON elements FOR UPDATE
    USING (
        scene_id IN (
            SELECT s.id FROM scenes s
            JOIN projects p ON s.project_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete elements in own projects" ON elements;
CREATE POLICY "Users can delete elements in own projects"
    ON elements FOR DELETE
    USING (
        scene_id IN (
            SELECT s.id FROM scenes s
            JOIN projects p ON s.project_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );

-- Characters policies
DROP POLICY IF EXISTS "Users can view characters in own projects" ON characters;
CREATE POLICY "Users can view characters in own projects"
    ON characters FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can manage characters in own projects" ON characters;
CREATE POLICY "Users can manage characters in own projects"
    ON characters FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Locations policies
DROP POLICY IF EXISTS "Users can view locations in own projects" ON locations;
CREATE POLICY "Users can view locations in own projects"
    ON locations FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can manage locations in own projects" ON locations;
CREATE POLICY "Users can manage locations in own projects"
    ON locations FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Notes policies
DROP POLICY IF EXISTS "Users can manage notes in own projects" ON notes;
CREATE POLICY "Users can manage notes in own projects"
    ON notes FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Index cards policies
DROP POLICY IF EXISTS "Users can manage index cards in own projects" ON index_cards;
CREATE POLICY "Users can manage index cards in own projects"
    ON index_cards FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Synopses policies
DROP POLICY IF EXISTS "Users can manage synopses in own projects" ON synopses;
CREATE POLICY "Users can manage synopses in own projects"
    ON synopses FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Storyboards policies
DROP POLICY IF EXISTS "Users can manage storyboards in own projects" ON storyboards;
CREATE POLICY "Users can manage storyboards in own projects"
    ON storyboards FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Project versions policies
DROP POLICY IF EXISTS "Users can manage project versions in own projects" ON project_versions;
CREATE POLICY "Users can manage project versions in own projects"
    ON project_versions FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Production tags policies
DROP POLICY IF EXISTS "Users can manage production tags in own projects" ON production_tags;
CREATE POLICY "Users can manage production tags in own projects"
    ON production_tags FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- Beat board policies
DROP POLICY IF EXISTS "Users can manage beat board in own projects" ON beat_board;
CREATE POLICY "Users can manage beat board in own projects"
    ON beat_board FOR ALL
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.uid()
        )
    );

-- ============================================
-- 10. GRANT PERMISSIONS
-- ============================================

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON projects TO authenticated;
GRANT ALL ON scenes TO authenticated;
GRANT ALL ON elements TO authenticated;
GRANT ALL ON characters TO authenticated;
GRANT ALL ON locations TO authenticated;
GRANT ALL ON notes TO authenticated;
GRANT ALL ON index_cards TO authenticated;
GRANT ALL ON synopses TO authenticated;
GRANT ALL ON storyboards TO authenticated;
GRANT ALL ON project_versions TO authenticated;
GRANT ALL ON production_tags TO authenticated;
GRANT ALL ON beat_board TO authenticated;

-- ============================================
-- 11. PROFILE CREATION TRIGGER
-- ============================================

-- Function to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username, email)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
        NEW.email
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call function on new user
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

