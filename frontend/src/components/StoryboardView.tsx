import React, { useState, useEffect, useCallback } from 'react';
import { getStoryboards, createStoryboard, updateStoryboard, deleteStoryboard, generateImage, Storyboard } from '../services/storyboardService';
import { getScenes, Scene } from '../services/sceneService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';
import { useToast } from '../utils/toast';

interface StoryboardViewProps {
  projectId: number;
  onSceneClick?: (sceneId: number) => void;
  theme?: 'light' | 'dark';
}

const StoryboardView: React.FC<StoryboardViewProps> = ({ projectId, onSceneClick, theme = 'light' }) => {
  const { toast } = useToast();
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const [storyboards, setStoryboards] = useState<Storyboard[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingStoryboard, setEditingStoryboard] = useState<Storyboard | null>(null);
  const [description, setDescription] = useState('');
  const [selectedSceneId, setSelectedSceneId] = useState<number | null>(null);
  const [generating, setGenerating] = useState<number | null>(null);
  const [filterScene, setFilterScene] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [storyboardsData, scenesData] = await Promise.all([
        getStoryboards(projectId),
        getScenes(projectId)
      ]);
      setStoryboards(storyboardsData);
      setScenes(scenesData);
    } catch (error) {
      console.error('Failed to load storyboards:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    try {
      await createStoryboard(projectId, {
        scene_id: selectedSceneId || undefined,
        description: description.trim()
      });
      setDescription('');
      setSelectedSceneId(null);
      setShowCreateForm(false);
      loadData();
    } catch (error) {
      console.error('Failed to create storyboard:', error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStoryboard || !description.trim()) return;

    try {
      await updateStoryboard(projectId, editingStoryboard.id, {
        description: description.trim()
      });
      setEditingStoryboard(null);
      setDescription('');
      loadData();
    } catch (error) {
      console.error('Failed to update storyboard:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this storyboard?')) return;

    try {
      await deleteStoryboard(projectId, id);
      loadData();
    } catch (error) {
      console.error('Failed to delete storyboard:', error);
    }
  };

  const handleGenerateImage = async (storyboard: Storyboard) => {
    setGenerating(storyboard.id);
    try {
      const result = await generateImage(projectId, storyboard.description);
      await updateStoryboard(projectId, storyboard.id, {
        image_url: result.image_url
      });
      loadData();
    } catch (error) {
      console.error('Failed to generate image:', error);
      toast('Failed to generate image. Make sure OpenAI API key is configured.', 'error');
    } finally {
      setGenerating(null);
    }
  };

  const startEdit = (storyboard: Storyboard) => {
    setEditingStoryboard(storyboard);
    setDescription(storyboard.description);
    setSelectedSceneId(storyboard.scene_id || null);
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingStoryboard(null);
    setDescription('');
    setSelectedSceneId(null);
    setShowCreateForm(false);
  };

  const getSceneName = (sceneId?: number): string => {
    if (!sceneId) return 'General';
    const scene = scenes.find(s => s.id === sceneId);
    return scene?.heading_text || `Scene ${sceneId}`;
  };

  const filteredStoryboards = filterScene === 'all'
    ? storyboards
    : storyboards.filter(s => s.scene_id === filterScene);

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
        }}>Storyboard</h2>
        {!showCreateForm && !editingStoryboard && (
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
            + New Storyboard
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

      {(showCreateForm || editingStoryboard) && (
        <form onSubmit={editingStoryboard ? handleUpdate : handleCreate} style={{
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
          }}>{editingStoryboard ? 'Edit Storyboard' : 'New Storyboard'}</h3>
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
              <option value="">General</option>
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
              Description *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              placeholder="Describe the visual scene (e.g., 'A dark alley at night with rain')"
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
              {editingStoryboard ? 'Update' : 'Create'}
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

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
        gap: '1.5rem' 
      }}>
        {filteredStoryboards.map((storyboard) => (
          <div
            key={storyboard.id}
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = colors.border;
            }}
          >
            {storyboard.image_url ? (
              <img
                src={storyboard.image_url}
                alt={storyboard.description}
                style={{
                  width: '100%',
                  height: '200px',
                  objectFit: 'cover',
                  borderRadius: '4px',
                  marginBottom: '1rem',
                  border: `1px solid ${colors.border}`
                }}
              />
            ) : (
              <div style={{
                width: '100%',
                height: '200px',
                backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: colors.textMuted,
                fontSize: '14px'
              }}>
                No Image
              </div>
            )}
            
            <div style={{ flex: 1 }}>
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
                {getSceneName(storyboard.scene_id)}
              </div>
              <p style={{ 
                margin: '0.5rem 0', 
                fontSize: '14px',
                color: colors.text,
                lineHeight: '1.5'
              }}>{storyboard.description}</p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              {!storyboard.image_url && (
                <button
                  onClick={() => handleGenerateImage(storyboard)}
                  disabled={generating === storyboard.id}
                  style={{
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'transparent',
                    color: generating === storyboard.id ? colors.textMuted : colors.text,
                    border: `1px solid ${generating === storyboard.id ? colors.textMuted : colors.border}`,
                    borderRadius: '4px',
                    cursor: generating === storyboard.id ? 'not-allowed' : 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    fontFamily: sportsTheme.typography.header.fontFamily,
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (generating !== storyboard.id) {
                      e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      e.currentTarget.style.color = sportsTheme.colors.primary.red;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (generating !== storyboard.id) {
                      e.currentTarget.style.borderColor = colors.border;
                      e.currentTarget.style.color = colors.text;
                    }
                  }}
                >
                  {generating === storyboard.id ? 'Generating...' : 'Generate Image'}
                </button>
              )}
              {storyboard.scene_id && onSceneClick && (
                <button
                  onClick={() => onSceneClick(storyboard.scene_id!)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'transparent',
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '11px',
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
                  Go to Scene
                </button>
              )}
              <button
                onClick={() => startEdit(storyboard)}
                style={{
                  padding: '0.5rem 0.75rem',
                  backgroundColor: 'transparent',
                  color: colors.text,
                  border: `1px solid ${colors.border}`,
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '11px',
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
                Edit
              </button>
              <button
                onClick={() => handleDelete(storyboard.id)}
                style={{
                  padding: '0.5rem 0.75rem',
                  backgroundColor: 'transparent',
                  color: colors.textMuted,
                  border: `1px solid ${colors.border}`,
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '11px',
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
                  e.currentTarget.style.color = colors.textMuted;
                }}
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredStoryboards.length === 0 && !showCreateForm && (
        <div style={{ textAlign: 'center', padding: '3rem', color: colors.textMuted, fontSize: '14px' }}>
          No storyboards yet. Create storyboards to visualize your scenes!
        </div>
      )}
    </div>
  );
};

export default StoryboardView;
