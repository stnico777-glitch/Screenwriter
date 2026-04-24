import React, { useState, useEffect, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import {
  getBeatBoard,
  createBeatColumn,
  deleteBeatColumn,
  createBeat,
  updateBeat,
  deleteBeat,
  BeatBoardData,
  Beat,
} from '../services/beatBoardService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface BeatBoardViewProps {
  projectId: number;
  onSceneClick?: (sceneId: number) => void;
  theme?: 'light' | 'dark';
}

const BeatBoardView: React.FC<BeatBoardViewProps> = ({ projectId, onSceneClick, theme = 'light' }) => {
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const [boardData, setBoardData] = useState<BeatBoardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddColumn, setShowAddColumn] = useState(false);
  const [showAddBeat, setShowAddBeat] = useState<number | null>(null);
  const [editingBeat, setEditingBeat] = useState<Beat | null>(null);
  const [newColumnName, setNewColumnName] = useState('');
  const [newBeatTitle, setNewBeatTitle] = useState('');
  const [newBeatDescription, setNewBeatDescription] = useState('');

  const loadBeatBoard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getBeatBoard(projectId);
      setBoardData(data);
    } catch (error) {
      console.error('Failed to load beat board:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadBeatBoard();
  }, [loadBeatBoard]);

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination || !boardData) return;

    const { draggableId, destination, source } = result;

    // Handle beat movement
    if (draggableId.startsWith('beat-')) {
      const beatId = parseInt(draggableId.replace('beat-', ''));
      const newColumnId = parseInt(destination.droppableId.replace('column-', ''));
      const oldColumnId = parseInt(source.droppableId.replace('column-', ''));

      const beat = boardData.beats.find(b => b.id === beatId);
      if (!beat) return;

      // Update order indices
      const beatsInNewColumn = boardData.beats
        .filter(b => b.column_id === newColumnId && b.id !== beatId)
        .sort((a, b) => a.order_index - b.order_index);
      
      const beatsInOldColumn = boardData.beats
        .filter(b => b.column_id === oldColumnId && b.id !== beatId)
        .sort((a, b) => a.order_index - b.order_index);

      // Calculate new order index
      let newOrderIndex = destination.index;
      if (newColumnId === oldColumnId) {
        // Same column, just reordering
        if (destination.index > source.index) {
          beatsInOldColumn.forEach((b, idx) => {
            if (idx >= source.index && idx < destination.index) {
              updateBeat(projectId, b.id, { order_index: idx });
            }
          });
          newOrderIndex = destination.index;
        } else {
          beatsInOldColumn.forEach((b, idx) => {
            if (idx >= destination.index && idx < source.index) {
              updateBeat(projectId, b.id, { order_index: idx + 1 });
            }
          });
          newOrderIndex = destination.index;
        }
      } else {
        // Different column
        beatsInNewColumn.forEach((b, idx) => {
          if (idx >= destination.index) {
            updateBeat(projectId, b.id, { order_index: idx + 1 });
          }
        });
        beatsInOldColumn.forEach((b, idx) => {
          if (idx > source.index) {
            updateBeat(projectId, b.id, { order_index: idx - 1 });
          }
        });
        newOrderIndex = destination.index;
      }

      try {
        await updateBeat(projectId, beatId, {
          column_id: newColumnId,
          order_index: newOrderIndex,
        });
        loadBeatBoard();
      } catch (error) {
        console.error('Failed to update beat:', error);
      }
    }
  };

  const handleCreateColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColumnName.trim()) return;

    try {
      await createBeatColumn(projectId, { name: newColumnName.trim() });
      setNewColumnName('');
      setShowAddColumn(false);
      loadBeatBoard();
    } catch (error) {
      console.error('Failed to create column:', error);
    }
  };

  const handleCreateBeat = async (e: React.FormEvent, columnId: number) => {
    e.preventDefault();
    if (!newBeatTitle.trim()) return;

    try {
      await createBeat(projectId, {
        column_id: columnId,
        title: newBeatTitle.trim(),
        description: newBeatDescription.trim() || undefined,
      });
      setNewBeatTitle('');
      setNewBeatDescription('');
      setShowAddBeat(null);
      loadBeatBoard();
    } catch (error) {
      console.error('Failed to create beat:', error);
    }
  };

  const handleUpdateBeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBeat || !newBeatTitle.trim()) return;

    try {
      await updateBeat(projectId, editingBeat.id, {
        title: newBeatTitle.trim(),
        description: newBeatDescription.trim() || undefined,
      });
      setEditingBeat(null);
      setNewBeatTitle('');
      setNewBeatDescription('');
      loadBeatBoard();
    } catch (error) {
      console.error('Failed to update beat:', error);
    }
  };

  const handleDeleteBeat = async (id: number) => {
    if (!window.confirm('Delete this beat?')) return;

    try {
      await deleteBeat(projectId, id);
      loadBeatBoard();
    } catch (error) {
      console.error('Failed to delete beat:', error);
    }
  };

  const handleDeleteColumn = async (id: number) => {
    if (!window.confirm('Delete this column and all its beats?')) return;

    try {
      await deleteBeatColumn(projectId, id);
      loadBeatBoard();
    } catch (error) {
      console.error('Failed to delete column:', error);
    }
  };

  const startEditBeat = (beat: Beat) => {
    setEditingBeat(beat);
    setNewBeatTitle(beat.title);
    setNewBeatDescription(beat.description || '');
    setShowAddBeat(null);
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted, backgroundColor: colors.bg }}>Loading...</div>;
  }

  if (!boardData) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted, backgroundColor: colors.bg }}>No beat board found</div>;
  }

  const getBeatsForColumn = (columnId: number): Beat[] => {
    return boardData.beats
      .filter(b => b.column_id === columnId)
      .sort((a, b) => a.order_index - b.order_index);
  };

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
        }}>Beat Board</h2>
        <button
          onClick={() => setShowAddColumn(true)}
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
          + Add Column
        </button>
      </div>

      {showAddColumn && (
        <form onSubmit={handleCreateColumn} style={{
          backgroundColor: colors.cardBg,
          border: `1px solid ${colors.border}`,
          padding: '1rem',
          borderRadius: '4px',
          marginBottom: '1rem',
          display: 'flex',
          gap: '0.5rem'
        }}>
          <input
            type="text"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
            placeholder="Column name"
            autoFocus
            style={{
              flex: 1,
              padding: '0.625rem',
              border: `1px solid ${colors.border}`,
              borderRadius: '4px',
              backgroundColor: colors.bg,
              color: colors.text,
              fontSize: '14px'
            }}
          />
          <button type="submit" style={{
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
          }}>
            Add
          </button>
          <button type="button" onClick={() => {
            setShowAddColumn(false);
            setNewColumnName('');
          }} style={{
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
          }}>
            Cancel
          </button>
        </form>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
          {boardData.columns.map((column) => {
            const columnBeats = getBeatsForColumn(column.id);
            
            return (
              <div
                key={column.id}
                style={{
                  minWidth: '320px',
                  backgroundColor: colors.cardBg,
                  border: `1px solid ${colors.border}`,
                  borderRadius: '4px',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  height: 'fit-content'
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  paddingBottom: '0.75rem',
                  borderBottom: `2px solid ${sportsTheme.colors.primary.red}`
                }}>
                  <h3 style={{ 
                    margin: 0,
                    fontFamily: sportsTheme.typography.header.fontFamily,
                    fontSize: '16px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '-0.5px',
                    color: colors.text
                  }}>{column.name}</h3>
                  <button
                    onClick={() => handleDeleteColumn(column.id)}
                    style={{
                      padding: '0.25rem 0.5rem',
                      backgroundColor: 'transparent',
                      color: colors.textMuted,
                      border: `1px solid ${colors.border}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '12px',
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

                <Droppable droppableId={`column-${column.id}`}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{
                        minHeight: '200px',
                        backgroundColor: snapshot.isDraggingOver ? (isDark ? '#2A2A2A' : '#F5F5F5') : 'transparent',
                        borderRadius: '4px',
                        padding: '0.5rem',
                        transition: 'background-color 0.2s'
                      }}
                    >
                      {columnBeats.map((beat, index) => (
                        <Draggable key={beat.id} draggableId={`beat-${beat.id}`} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              style={{
                                ...provided.draggableProps.style,
                                backgroundColor: snapshot.isDragging ? colors.hover : colors.cardBg,
                                border: `1px solid ${snapshot.isDragging ? sportsTheme.colors.primary.red : colors.border}`,
                                borderRadius: '4px',
                                padding: '1rem',
                                marginBottom: '0.75rem',
                                cursor: 'grab',
                                boxShadow: snapshot.isDragging ? '0 4px 12px rgba(200, 16, 46, 0.3)' : 'none',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                  <h4 style={{ 
                                    margin: '0 0 0.5rem 0', 
                                    fontSize: '14px', 
                                    fontWeight: 700,
                                    color: colors.text,
                                    fontFamily: sportsTheme.typography.header.fontFamily
                                  }}>
                                    {beat.title}
                                  </h4>
                                  {beat.description && (
                                    <p style={{ 
                                      margin: 0, 
                                      fontSize: '13px', 
                                      color: colors.textMuted,
                                      lineHeight: '1.5'
                                    }}>
                                      {beat.description}
                                    </p>
                                  )}
                                  {beat.scene_heading && (
                                    <div style={{
                                      marginTop: '0.5rem',
                                      padding: '0.375rem 0.625rem',
                                      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                                      border: `1px solid ${colors.border}`,
                                      borderRadius: '4px',
                                      fontSize: '11px',
                                      color: sportsTheme.colors.primary.red,
                                      display: 'inline-block',
                                      fontWeight: 600
                                    }}>
                                      {beat.scene_heading}
                                    </div>
                                  )}
                                </div>
                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                  <button
                                    onClick={() => startEditBeat(beat)}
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
                                    onClick={() => handleDeleteBeat(beat.id)}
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
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      
                      {showAddBeat === column.id && (
                        <form onSubmit={(e) => handleCreateBeat(e, column.id)} style={{
                          marginTop: '0.5rem',
                          padding: '1rem',
                          backgroundColor: colors.cardBg,
                          borderRadius: '4px',
                          border: `1px dashed ${colors.border}`
                        }}>
                          <input
                            type="text"
                            value={newBeatTitle}
                            onChange={(e) => setNewBeatTitle(e.target.value)}
                            placeholder="Beat title"
                            autoFocus
                            required
                            style={{
                              width: '100%',
                              padding: '0.625rem',
                              border: `1px solid ${colors.border}`,
                              borderRadius: '4px',
                              marginBottom: '0.5rem',
                              backgroundColor: colors.bg,
                              color: colors.text,
                              fontSize: '14px'
                            }}
                          />
                          <textarea
                            value={newBeatDescription}
                            onChange={(e) => setNewBeatDescription(e.target.value)}
                            placeholder="Description (optional)"
                            style={{
                              width: '100%',
                              padding: '0.625rem',
                              border: `1px solid ${colors.border}`,
                              borderRadius: '4px',
                              marginBottom: '0.5rem',
                              minHeight: '60px',
                              resize: 'vertical',
                              backgroundColor: colors.bg,
                              color: colors.text,
                              fontSize: '14px'
                            }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" style={{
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
                            }}>
                              Add
                            </button>
                            <button type="button" onClick={() => {
                              setShowAddBeat(null);
                              setNewBeatTitle('');
                              setNewBeatDescription('');
                            }} style={{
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
                              e.currentTarget.style.borderColor = colors.textMuted;
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = colors.border;
                            }}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                      
                      {editingBeat && editingBeat.column_id === column.id && (
                        <form onSubmit={handleUpdateBeat} style={{
                          marginTop: '0.5rem',
                          padding: '1rem',
                          backgroundColor: colors.cardBg,
                          borderRadius: '4px',
                          border: `1px solid ${sportsTheme.colors.primary.red}`
                        }}>
                          <input
                            type="text"
                            value={newBeatTitle}
                            onChange={(e) => setNewBeatTitle(e.target.value)}
                            placeholder="Beat title"
                            autoFocus
                            required
                            style={{
                              width: '100%',
                              padding: '0.625rem',
                              border: `1px solid ${colors.border}`,
                              borderRadius: '4px',
                              marginBottom: '0.5rem',
                              backgroundColor: colors.bg,
                              color: colors.text,
                              fontSize: '14px'
                            }}
                          />
                          <textarea
                            value={newBeatDescription}
                            onChange={(e) => setNewBeatDescription(e.target.value)}
                            placeholder="Description (optional)"
                            style={{
                              width: '100%',
                              padding: '0.625rem',
                              border: `1px solid ${colors.border}`,
                              borderRadius: '4px',
                              marginBottom: '0.5rem',
                              minHeight: '60px',
                              resize: 'vertical',
                              backgroundColor: colors.bg,
                              color: colors.text,
                              fontSize: '14px'
                            }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="submit" style={{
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
                            }}>
                              Update
                            </button>
                            <button type="button" onClick={() => {
                              setEditingBeat(null);
                              setNewBeatTitle('');
                              setNewBeatDescription('');
                            }} style={{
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
                              e.currentTarget.style.borderColor = colors.textMuted;
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = colors.border;
                            }}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                      
                      {!showAddBeat && !editingBeat && (
                        <button
                          onClick={() => setShowAddBeat(column.id)}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            backgroundColor: 'transparent',
                            border: `1px dashed ${colors.border}`,
                            borderRadius: '4px',
                            color: colors.textMuted,
                            cursor: 'pointer',
                            marginTop: '0.5rem',
                            fontSize: '12px',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            fontFamily: sportsTheme.typography.header.fontFamily,
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                            e.currentTarget.style.borderStyle = 'solid';
                            e.currentTarget.style.color = sportsTheme.colors.primary.red;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = colors.border;
                            e.currentTarget.style.borderStyle = 'dashed';
                            e.currentTarget.style.color = colors.textMuted;
                          }}
                        >
                          + Add Beat
                        </button>
                      )}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
};

export default BeatBoardView;

