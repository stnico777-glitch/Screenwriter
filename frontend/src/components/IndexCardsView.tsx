import React, { useState, useEffect, useCallback } from 'react';
import { getIndexCards, createIndexCard, updateIndexCard, deleteIndexCard, IndexCard } from '../services/indexCardService';
import { getScenes, Scene } from '../services/sceneService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface IndexCardsViewProps {
  projectId: number;
  onSceneClick?: (sceneId: number) => void;
  theme?: 'light' | 'dark';
}

const IndexCardsView: React.FC<IndexCardsViewProps> = ({ projectId, onSceneClick, theme = 'light' }) => {
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const [cards, setCards] = useState<IndexCard[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCard, setEditingCard] = useState<IndexCard | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [linkedSceneId, setLinkedSceneId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cardsData, scenesData] = await Promise.all([
        getIndexCards(projectId),
        getScenes(projectId)
      ]);
      setCards(cardsData);
      setScenes(scenesData);
    } catch (error) {
      console.error('Failed to load index cards:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await createIndexCard(projectId, {
        title: title.trim(),
        content: content.trim() || undefined,
        linked_scene_id: linkedSceneId
      });
      setTitle('');
      setContent('');
      setLinkedSceneId(undefined);
      setShowCreateForm(false);
      loadData();
    } catch (error) {
      console.error('Failed to create index card:', error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard || !title.trim()) return;

    try {
      await updateIndexCard(projectId, editingCard.id, {
        title: title.trim(),
        content: content.trim() || undefined,
        linked_scene_id: linkedSceneId
      });
      setEditingCard(null);
      setTitle('');
      setContent('');
      setLinkedSceneId(undefined);
      loadData();
    } catch (error) {
      console.error('Failed to update index card:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this index card?')) return;

    try {
      await deleteIndexCard(projectId, id);
      loadData();
    } catch (error) {
      console.error('Failed to delete index card:', error);
    }
  };

  const startEdit = (card: IndexCard) => {
    setEditingCard(card);
    setTitle(card.title);
    setContent(card.content || '');
    setLinkedSceneId(card.linked_scene_id);
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingCard(null);
    setTitle('');
    setContent('');
    setLinkedSceneId(undefined);
    setShowCreateForm(false);
  };

  const getSceneTitle = (sceneId?: number) => {
    if (!sceneId) return null;
    const scene = scenes.find(s => s.id === sceneId);
    return scene?.heading_text || `Scene ${scenes.findIndex(s => s.id === sceneId) + 1}`;
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted }}>Loading...</div>;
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
        }}>Index Cards</h2>
        {!showCreateForm && !editingCard && (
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
            + New Card
          </button>
        )}
      </div>

      {(showCreateForm || editingCard) && (
        <form onSubmit={editingCard ? handleUpdate : handleCreate} style={{
          backgroundColor: colors.cardBg,
          padding: '1.5rem',
          borderRadius: '4px',
          marginBottom: '1.5rem',
          border: `1px solid ${colors.border}`
        }}>
          <h3 style={{ 
            marginTop: 0,
            fontFamily: sportsTheme.typography.header.fontFamily,
            fontSize: '18px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '-0.5px',
            color: colors.text
          }}>{editingCard ? 'Edit Card' : 'New Index Card'}</h3>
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
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.625rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                backgroundColor: colors.bg,
                color: colors.text,
                fontSize: '14px'
              }}
            />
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
              Content
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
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
              display: 'block', 
              marginBottom: '0.5rem', 
              fontWeight: 600,
              color: colors.text,
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Link to Scene
            </label>
            <select
              value={linkedSceneId || ''}
              onChange={(e) => setLinkedSceneId(e.target.value ? parseInt(e.target.value) : undefined)}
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
              <option value="">None</option>
              {scenes.map((scene, idx) => (
                <option key={scene.id} value={scene.id}>
                  Scene {idx + 1}: {scene.heading_text || 'Untitled'}
                </option>
              ))}
            </select>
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
              {editingCard ? 'Update' : 'Create'}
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
        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
        gap: '1rem'
      }}>
        {cards.map((card) => (
          <div
            key={card.id}
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              padding: '1rem',
              cursor: card.linked_scene_id && onSceneClick ? 'pointer' : 'default',
              transition: 'all 0.2s ease'
            }}
            onClick={() => {
              if (card.linked_scene_id && onSceneClick) {
                onSceneClick(card.linked_scene_id);
              }
            }}
            onMouseEnter={(e) => {
              if (card.linked_scene_id && onSceneClick) {
                e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = colors.border;
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <h3 style={{ 
                margin: 0, 
                fontSize: '16px', 
                fontWeight: 700,
                color: colors.text,
                fontFamily: sportsTheme.typography.header.fontFamily
              }}>{card.title}</h3>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    startEdit(card);
                  }}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(card.id);
                  }}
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
            {card.content && (
              <p style={{ margin: '0.5rem 0', color: colors.textMuted, fontSize: '14px' }}>{card.content}</p>
            )}
            {card.linked_scene_id && (
              <div style={{
                marginTop: '0.5rem',
                padding: '0.375rem 0.625rem',
                backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                fontSize: '12px',
                color: sportsTheme.colors.primary.red,
                fontWeight: 600
              }}>
                🔗 {getSceneTitle(card.linked_scene_id)}
              </div>
            )}
          </div>
        ))}
      </div>

      {cards.length === 0 && !showCreateForm && (
        <div style={{ textAlign: 'center', padding: '3rem', color: colors.textMuted, fontSize: '14px' }}>
          No index cards yet. Create your first card to organize your story!
        </div>
      )}
    </div>
  );
};

export default IndexCardsView;
