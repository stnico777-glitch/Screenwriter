import React, { useState, useEffect, useCallback } from 'react';
import { getProductionTags, createProductionTag, updateProductionTag, deleteProductionTag, ProductionTag, ProductionTagType } from '../services/productionTagService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface ProductionTagsViewProps {
  projectId: number;
  onElementClick?: (elementId: number) => void;
  onSceneClick?: (sceneId: number) => void;
  theme?: 'light' | 'dark';
}

const ProductionTagsView: React.FC<ProductionTagsViewProps> = ({ projectId, onElementClick, onSceneClick, theme = 'light' }) => {
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const [tags, setTags] = useState<ProductionTag[]>([]);
  const [activeType, setActiveType] = useState<ProductionTagType | 'ALL'>('ALL');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTag, setEditingTag] = useState<ProductionTag | null>(null);
  const [tagType, setTagType] = useState<ProductionTagType>('PROP');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);

  const tagTypes: ProductionTagType[] = ['PROP', 'WARDROBE', 'VEHICLE', 'SET', 'SPECIAL_EFFECT', 'STUNT', 'ANIMAL', 'OTHER'];

  const loadTags = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProductionTags(projectId);
      setTags(data);
    } catch (error) {
      console.error('Failed to load production tags:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadTags();
  }, [loadTags]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    try {
      await createProductionTag(projectId, {
        tag_type: tagType,
        description: description.trim(),
        notes: notes.trim() || undefined
      });
      setDescription('');
      setNotes('');
      setShowCreateForm(false);
      loadTags();
    } catch (error) {
      console.error('Failed to create production tag:', error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTag || !description.trim()) return;

    try {
      await updateProductionTag(projectId, editingTag.id, {
        tag_type: tagType,
        description: description.trim(),
        notes: notes.trim() || undefined
      });
      setEditingTag(null);
      setDescription('');
      setNotes('');
      loadTags();
    } catch (error) {
      console.error('Failed to update production tag:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this production tag?')) return;

    try {
      await deleteProductionTag(projectId, id);
      loadTags();
    } catch (error) {
      console.error('Failed to delete production tag:', error);
    }
  };

  const startEdit = (tag: ProductionTag) => {
    setEditingTag(tag);
    setTagType(tag.tag_type);
    setDescription(tag.description);
    setNotes(tag.notes || '');
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingTag(null);
    setDescription('');
    setNotes('');
    setShowCreateForm(false);
  };

  const filteredTags = activeType === 'ALL' 
    ? tags 
    : tags.filter(t => t.tag_type === activeType);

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
        }}>Production Tags</h2>
        {!showCreateForm && !editingTag && (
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
            + New Tag
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        borderBottom: `1px solid ${colors.border}`,
        paddingBottom: '1rem'
      }}>
        <button
          onClick={() => setActiveType('ALL')}
          style={{
            padding: '0.625rem 1rem',
            backgroundColor: activeType === 'ALL' ? sportsTheme.colors.primary.red : 'transparent',
            color: activeType === 'ALL' ? '#FFFFFF' : colors.text,
            border: `1px solid ${activeType === 'ALL' ? sportsTheme.colors.primary.red : colors.border}`,
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: activeType === 'ALL' ? 700 : 600,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            fontFamily: sportsTheme.typography.header.fontFamily,
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            if (activeType !== 'ALL') {
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              e.currentTarget.style.color = sportsTheme.colors.primary.red;
            }
          }}
          onMouseLeave={(e) => {
            if (activeType !== 'ALL') {
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.color = colors.text;
            }
          }}
        >
          All ({tags.length})
        </button>
        {tagTypes.map(type => {
          const count = tags.filter(t => t.tag_type === type).length;
          const isActive = activeType === type;
          return (
            <button
              key={type}
              onClick={() => setActiveType(type)}
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: isActive ? sportsTheme.colors.primary.red : 'transparent',
                color: isActive ? '#FFFFFF' : colors.text,
                border: `1px solid ${isActive ? sportsTheme.colors.primary.red : colors.border}`,
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: isActive ? 700 : 600,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: sportsTheme.typography.header.fontFamily,
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                  e.currentTarget.style.color = sportsTheme.colors.primary.red;
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = colors.border;
                  e.currentTarget.style.color = colors.text;
                }
              }}
            >
              {type.replace('_', ' ')} ({count})
            </button>
          );
        })}
      </div>

      {(showCreateForm || editingTag) && (
        <form onSubmit={editingTag ? handleUpdate : handleCreate} style={{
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
          }}>{editingTag ? 'Edit Tag' : 'New Production Tag'}</h3>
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
              Tag Type *
            </label>
            <select
              value={tagType}
              onChange={(e) => setTagType(e.target.value as ProductionTagType)}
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
            >
              {tagTypes.map(type => (
                <option key={type} value={type}>{type.replace('_', ' ')}</option>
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
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem',
                border: `1px solid ${colors.border}`,
                borderRadius: '4px',
                minHeight: '80px',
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
              {editingTag ? 'Update' : 'Create'}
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
        {filteredTags.map((tag) => (
          <div
            key={tag.id}
            style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              padding: '1.25rem',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = colors.border;
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'inline-block',
                  padding: '0.375rem 0.625rem',
                  backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                  border: `1px solid ${colors.border}`,
                  color: sportsTheme.colors.primary.red,
                  borderRadius: '4px',
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  marginBottom: '0.5rem',
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  {tag.tag_type.replace('_', ' ')}
                </div>
                <h3 style={{ 
                  margin: '0.5rem 0', 
                  fontSize: '16px', 
                  fontWeight: 700,
                  color: colors.text,
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>{tag.description}</h3>
                {tag.notes && (
                  <p style={{ margin: '0.5rem 0', color: colors.textMuted, fontSize: '14px', lineHeight: '1.5' }}>{tag.notes}</p>
                )}
                {tag.scene_heading && (
                  <div style={{
                    marginTop: '0.5rem',
                    padding: '0.375rem 0.625rem',
                    backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                    border: `1px solid ${colors.border}`,
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: sportsTheme.colors.primary.red,
                    display: 'inline-block',
                    fontWeight: 600
                  }}>
                    Scene: {tag.scene_heading}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  onClick={() => startEdit(tag)}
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
                  onClick={() => handleDelete(tag.id)}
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

      {filteredTags.length === 0 && !showCreateForm && (
        <div style={{ textAlign: 'center', padding: '3rem', color: colors.textMuted, fontSize: '14px' }}>
          No production tags yet. Create tags to track props, wardrobe, and other production elements!
        </div>
      )}
    </div>
  );
};

export default ProductionTagsView;
