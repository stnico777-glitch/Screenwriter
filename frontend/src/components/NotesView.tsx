import React, { useState, useEffect, useCallback } from 'react';
import { getNotes, createNote, updateNote, deleteNote, Note } from '../services/noteService';
import { getScenes, Scene } from '../services/sceneService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface NotesViewProps {
  projectId: number;
  onElementClick?: (elementId: number) => void;
  onSceneClick?: (sceneId: number) => void;
  theme?: 'light' | 'dark';
}

const NotesView: React.FC<NotesViewProps> = ({ projectId, onElementClick, onSceneClick, theme = 'light' }) => {
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const [notes, setNotes] = useState<Note[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [selectedSceneId, setSelectedSceneId] = useState<number | null>(null);
  const [isHighlight, setIsHighlight] = useState(false);
  const [filterScene, setFilterScene] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [notesData, scenesData] = await Promise.all([
        getNotes(projectId),
        getScenes(projectId)
      ]);
      setNotes(notesData);
      setScenes(scenesData);
    } catch (error) {
      console.error('Failed to load notes:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;

    try {
      await createNote(projectId, {
        scene_id: selectedSceneId || undefined,
        content: noteContent.trim(),
        is_highlight: isHighlight
      });
      setNoteContent('');
      setSelectedSceneId(null);
      setIsHighlight(false);
      setShowCreateForm(false);
      loadData();
    } catch (error) {
      console.error('Failed to create note:', error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote || !noteContent.trim()) return;

    try {
      await updateNote(projectId, editingNote.id, {
        content: noteContent.trim(),
        is_highlight: isHighlight
      });
      setEditingNote(null);
      setNoteContent('');
      setIsHighlight(false);
      loadData();
    } catch (error) {
      console.error('Failed to update note:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this note?')) return;

    try {
      await deleteNote(projectId, id);
      loadData();
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  };

  const startEdit = (note: Note) => {
    setEditingNote(note);
    setNoteContent(note.content);
    setSelectedSceneId(note.scene_id || null);
    setIsHighlight(note.is_highlight);
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingNote(null);
    setNoteContent('');
    setSelectedSceneId(null);
    setIsHighlight(false);
    setShowCreateForm(false);
  };

  const getSceneName = (sceneId?: number): string => {
    if (!sceneId) return 'General';
    const scene = scenes.find(s => s.id === sceneId);
    return scene?.heading_text || `Scene ${sceneId}`;
  };

  const filteredNotes = filterScene === 'all'
    ? notes
    : notes.filter(n => n.scene_id === filterScene);

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted, backgroundColor: colors.bg }}>Loading...</div>;
  }

  return (
    <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', backgroundColor: colors.bg }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ 
          margin: 0,
          fontFamily: sportsTheme.typography.header.fontFamily,
          fontSize: '24px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '-0.5px',
          color: colors.text
        }}>Notes</h2>
        {!showCreateForm && !editingNote && (
          <button
            onClick={() => setShowCreateForm(true)}
            style={{
              padding: '0.625rem 1rem',
              backgroundColor: 'transparent',
              color: colors.text,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontFamily: sportsTheme.typography.header.fontFamily,
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              e.currentTarget.style.color = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.color = colors.text;
            }}
          >
            + New Note
          </button>
        )}
      </div>

      {/* Filter */}
      <div style={{ marginBottom: '1rem' }}>
        <label style={{ 
          marginRight: '0.5rem', 
          fontWeight: 600,
          color: colors.text,
          fontSize: '12px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>Filter by Scene:</label>
        <select
          value={filterScene}
          onChange={(e) => setFilterScene(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          style={{
            padding: '0.625rem',
            border: `1px solid ${colors.border}`,
            borderRadius: '4px',
            backgroundColor: colors.bg,
            color: colors.text,
            fontSize: '14px'
          }}
        >
          <option value="all">All Scenes</option>
          {scenes.map(scene => (
            <option key={scene.id} value={scene.id}>
              {scene.heading_text || `Scene ${scene.order_index + 1}`}
            </option>
          ))}
        </select>
      </div>

      {(showCreateForm || editingNote) && (
        <form onSubmit={editingNote ? handleUpdate : handleCreate} style={{
          backgroundColor: colors.cardBg,
          border: `1px solid ${colors.border}`,
          padding: '1.5rem',
          borderRadius: '4px',
          marginBottom: '1.5rem'
        }}>
          <h3 style={{ 
            marginTop: 0,
            fontFamily: sportsTheme.typography.header.fontFamily,
            fontSize: '18px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '-0.5px',
            color: colors.text
          }}>{editingNote ? 'Edit Note' : 'New Note'}</h3>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '0.5rem', 
              fontWeight: 600,
              color: colors.text,
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Scene (Optional)
            </label>
            <select
              value={selectedSceneId || ''}
              onChange={(e) => setSelectedSceneId(e.target.value ? parseInt(e.target.value) : null)}
              style={{
                width: '100%',
                padding: '0.625rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                backgroundColor: colors.bg,
                color: colors.text,
                fontSize: '14px'
              }}
            >
              <option value="">General Note</option>
              {scenes.map(scene => (
                <option key={scene.id} value={scene.id}>
                  {scene.heading_text || `Scene ${scene.order_index + 1}`}
                </option>
              ))}
            </select>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '0.5rem', 
              fontWeight: 600,
              color: colors.text,
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Content *
            </label>
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.625rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                minHeight: '100px',
                backgroundColor: colors.bg,
                color: colors.text,
                fontSize: '14px'
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              color: colors.text,
              cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={isHighlight}
                onChange={(e) => setIsHighlight(e.target.checked)}
                style={{
                  cursor: 'pointer',
                  accentColor: isHighlight ? sportsTheme.colors.primary.gold : undefined
                }}
              />
              <span style={{ fontSize: '13px' }}>Mark as Highlight</span>
            </label>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="submit"
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: 'transparent',
                color: colors.text,
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: sportsTheme.typography.header.fontFamily,
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                e.currentTarget.style.color = sportsTheme.colors.primary.red;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = colors.border;
                e.currentTarget.style.color = colors.text;
              }}
            >
              {editingNote ? 'Update' : 'Create'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: 'transparent',
                color: colors.textMuted,
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: sportsTheme.typography.header.fontFamily,
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = colors.textMuted;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = colors.border;
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gap: '1rem' }}>
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            style={{
              backgroundColor: note.is_highlight ? (isDark ? '#2A2A2A' : '#FFF9E6') : colors.cardBg,
              border: `1px solid ${note.is_highlight ? sportsTheme.colors.primary.gold : colors.border}`,
              borderRadius: '4px',
              padding: '1.25rem',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = note.is_highlight ? sportsTheme.colors.primary.gold : colors.border;
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <div style={{ flex: 1 }}>
                {note.is_highlight && (
                  <span style={{
                    display: 'inline-block',
                    padding: '0.375rem 0.625rem',
                    backgroundColor: sportsTheme.colors.primary.gold,
                    color: '#000',
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: '0.5rem',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}>
                    HIGHLIGHT
                  </span>
                )}
                <div style={{
                  marginBottom: '0.5rem',
                  padding: '0.375rem 0.625rem',
                  backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                  border: `1px solid ${colors.border}`,
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: sportsTheme.colors.primary.red,
                  display: 'inline-block',
                  fontWeight: 600
                }}>
                  {getSceneName(note.scene_id)}
                </div>
                <p style={{ 
                  margin: '0.5rem 0', 
                  whiteSpace: 'pre-wrap',
                  color: colors.text,
                  fontSize: '14px',
                  lineHeight: '1.6'
                }}>{note.content}</p>
                <div style={{ fontSize: '12px', color: colors.textMuted, marginTop: '0.5rem' }}>
                  {new Date(note.created_at).toLocaleString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                {note.scene_id && onSceneClick && (
                  <button
                    onClick={() => onSceneClick(note.scene_id!)}
                    style={{
                      padding: '0.25rem 0.5rem',
                      backgroundColor: 'transparent',
                      color: colors.text,
                      border: `1px solid ${colors.border}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 600,
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      e.currentTarget.style.color = sportsTheme.colors.primary.red;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = colors.border;
                      e.currentTarget.style.color = colors.text;
                    }}
                  >
                    Go to Scene
                  </button>
                )}
                <button
                  onClick={() => startEdit(note)}
                  style={{
                    padding: '0.25rem 0.5rem',
                    backgroundColor: 'transparent',
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                    e.currentTarget.style.color = sportsTheme.colors.primary.red;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = colors.border;
                    e.currentTarget.style.color = colors.text;
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(note.id)}
                  style={{
                    padding: '0.25rem 0.5rem',
                    backgroundColor: 'transparent',
                    color: colors.textMuted,
                    border: `1px solid ${colors.border}`,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                    e.currentTarget.style.color = sportsTheme.colors.primary.red;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = colors.border;
                    e.currentTarget.style.color = colors.textMuted;
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredNotes.length === 0 && !showCreateForm && (
        <div style={{ textAlign: 'center', padding: '3rem', color: colors.textMuted, fontSize: '14px' }}>
          No notes yet. Create notes to track ideas, highlights, and reminders!
        </div>
      )}
    </div>
  );
};

export default NotesView;
