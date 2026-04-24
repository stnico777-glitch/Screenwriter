-- Migration: Add Revision Tracking System
-- This migration adds tables and functionality for tracking revisions to screenplay elements

-- Revision tracking status type
CREATE TYPE revision_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- Table to track revision mode per project
CREATE TABLE project_revision_settings (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE UNIQUE NOT NULL,
    revision_mode_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table to track revisions (changes) to elements
CREATE TABLE element_revisions (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    element_id INTEGER REFERENCES elements(id) ON DELETE CASCADE,
    scene_id INTEGER REFERENCES scenes(id) ON DELETE CASCADE NOT NULL,
    revision_type VARCHAR(20) NOT NULL CHECK (revision_type IN ('ADDED', 'MODIFIED', 'DELETED')),
    old_content JSONB, -- Previous state (for modified/deleted)
    new_content JSONB, -- New state (for added/modified)
    revision_number INTEGER NOT NULL, -- Sequential revision number per project
    status revision_status DEFAULT 'PENDING',
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT, -- Optional notes explaining the revision
    accepted_at TIMESTAMP,
    rejected_at TIMESTAMP
);

-- Table to track revision sessions (snapshots for comparison)
CREATE TABLE revision_sessions (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    session_name VARCHAR(255),
    description TEXT,
    revision_number INTEGER NOT NULL, -- The revision number this session represents
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, revision_number)
);

-- Indexes for performance
CREATE INDEX idx_element_revisions_project ON element_revisions(project_id);
CREATE INDEX idx_element_revisions_element ON element_revisions(element_id);
CREATE INDEX idx_element_revisions_scene ON element_revisions(scene_id);
CREATE INDEX idx_element_revisions_status ON element_revisions(status);
CREATE INDEX idx_element_revisions_revision_number ON element_revisions(project_id, revision_number);
CREATE INDEX idx_revision_sessions_project ON revision_sessions(project_id);

-- Function to get next revision number for a project
CREATE OR REPLACE FUNCTION get_next_revision_number(p_project_id INTEGER)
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
$$ LANGUAGE plpgsql;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for project_revision_settings
CREATE TRIGGER update_project_revision_settings_updated_at
    BEFORE UPDATE ON project_revision_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

