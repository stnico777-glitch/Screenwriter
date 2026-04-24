-- Core Tables (Users and Projects)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Screenplay Structure Tables (Scenes and Elements)
CREATE TYPE element_type AS ENUM ('SCENE_HEADING', 'ACTION', 'CHARACTER', 'PARENTHETICAL', 'DIALOGUE', 'TRANSITION', 'SHOT', 'NOTE');
CREATE TYPE transition_type AS ENUM ('CUT_TO', 'FADE_IN', 'FADE_OUT', 'FADE_TO', 'DISSOLVE_TO', 'BACK_TO', 'MATCH_CUT_TO', 'JUMP_CUT_TO', 'FADE_TO_BLACK');
CREATE TYPE character_extension AS ENUM ('VO', 'OS', 'OC', 'SUBTITLE');
CREATE TYPE scene_intro_type AS ENUM ('INT', 'EXT', 'INT_EXT');
CREATE TYPE scene_time_type AS ENUM ('DAY', 'NIGHT', 'DAWN', 'DUSK', 'CONTINUOUS', 'LATER');

CREATE TABLE scenes (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    intro_type scene_intro_type,
    location_id INTEGER,
    time_type scene_time_type,
    heading_text VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, order_index)
);

CREATE TABLE elements (
    id SERIAL PRIMARY KEY,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    type element_type NOT NULL,
    content TEXT NOT NULL,
    character_id INTEGER,
    parenthetical TEXT,
    extension character_extension,
    transition transition_type,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (scene_id, order_index)
);

-- Breakdown Tables
CREATE TABLE characters (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    first_appearance_scene_id INTEGER REFERENCES scenes(id),
    line_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, name)
);

CREATE TABLE locations (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scene_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, name)
);

ALTER TABLE elements ADD FOREIGN KEY (character_id) REFERENCES characters(id);
ALTER TABLE scenes ADD FOREIGN KEY (location_id) REFERENCES locations(id);

-- View for Character Breakdown
CREATE VIEW character_breakdown AS
SELECT c.project_id, c.name, c.description, c.first_appearance_scene_id, COUNT(e.id) AS dialogue_count
FROM characters c LEFT JOIN elements e ON e.character_id = c.id AND e.type = 'DIALOGUE' GROUP BY c.id;

-- Supporting Features Tables
CREATE TABLE notes (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    element_id INTEGER REFERENCES elements(id) ON DELETE CASCADE,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_highlight BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE index_cards (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    linked_scene_id INTEGER REFERENCES scenes(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, order_index)
);

CREATE TABLE synopses (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    logline VARCHAR(255),
    full_synopsis TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id)
);

-- Bonus and Export Tables
CREATE TABLE storyboards (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    image_url VARCHAR(512),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project_versions (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content JSONB NOT NULL,
    export_format VARCHAR(50),
    page_count INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, version_number)
);

-- Indexes for performance
CREATE INDEX idx_elements_scene ON elements(scene_id);
CREATE INDEX idx_scenes_project ON scenes(project_id);
CREATE INDEX idx_elements_character ON elements(character_id);
CREATE INDEX idx_characters_project ON characters(project_id);
CREATE INDEX idx_locations_project ON locations(project_id);

