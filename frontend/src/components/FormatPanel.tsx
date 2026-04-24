import React, { useState, useEffect, useCallback } from 'react';
import { 
  FaBold, 
  FaItalic, 
  FaUnderline, 
  FaStrikethrough,
  FaAlignLeft,
  FaAlignCenter,
  FaAlignRight,
  FaAlignJustify,
  FaChevronLeft,
  FaChevronRight,
  FaPlus
} from 'react-icons/fa';
import { ElementType } from '../services/elementService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';
import { Scene, createScene, SceneIntroType, SceneTimeType } from '../services/sceneService';
import {
  getCharacterBreakdown,
  getOtherBreakdown,
  createCharacter,
  CharacterBreakdown,
  OtherBreakdown
} from '../services/breakdownService';

interface FormatPanelProps {
  currentElementType?: ElementType;
  onElementTypeChange?: (type: ElementType) => void;
  applyFormat?: (type: ElementType) => void;
  userChoseFormatRef?: React.MutableRefObject<boolean>;
  theme?: 'light' | 'dark';
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  scenes?: Scene[];
  currentSceneId?: number;
  onSceneClick?: (sceneId: number) => void;
  onScenesChange?: () => void;
  projectId?: number;
  timerEnabled?: boolean;
  timerDuration?: number;
  timerRunning?: boolean;
  timeRemaining?: number;
  timerColor?: string;
  onTimerToggle?: () => void;
  onTimerStart?: () => void;
  onTimerPause?: () => void;
  onTimerReset?: () => void;
  onTimerDurationChange?: (duration: number) => void;
  onTimerColorChange?: (color: string) => void;
}

const FormatPanel: React.FC<FormatPanelProps> = ({
  currentElementType,
  onElementTypeChange,
  applyFormat,
  userChoseFormatRef,
  theme = 'light',
  collapsed = false,
  onToggleCollapse,
  scenes = [],
  currentSceneId,
  onSceneClick,
  onScenesChange,
  projectId,
  timerEnabled = false,
  timerDuration = 60,
  timerRunning = false,
  timeRemaining = 0,
  timerColor = '#FF0000',
  onTimerToggle,
  onTimerStart,
  onTimerPause,
  onTimerReset,
  onTimerDurationChange,
  onTimerColorChange
}) => {
  const [activeTab, setActiveTab] = useState<'format' | 'characters' | 'scenes' | 'other'>('format');
  const [fontSize, setFontSize] = useState(12);
  const [fontFamily, setFontFamily] = useState('Courier New');
  const [characters, setCharacters] = useState<CharacterBreakdown[]>([]);
  const [other, setOther] = useState<OtherBreakdown | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [showSceneForm, setShowSceneForm] = useState(false);
  const [newSceneHeading, setNewSceneHeading] = useState('');
  const [newSceneIntroType, setNewSceneIntroType] = useState<SceneIntroType>('INT');
  const [newSceneTimeType, setNewSceneTimeType] = useState<SceneTimeType>('DAY');
  const [creatingScene, setCreatingScene] = useState(false);
  const [showCharacterForm, setShowCharacterForm] = useState(false);
  const [newCharacterName, setNewCharacterName] = useState('');
  const [newCharacterDescription, setNewCharacterDescription] = useState('');
  const [creatingCharacter, setCreatingCharacter] = useState(false);

  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const bgColor = colors.bg;
  const borderColor = colors.border;
  const textColor = colors.text;
  const cardBg = colors.cardBg;
  const hoverBg = colors.hover;
  const mutedColor = colors.textMuted;
  const activeBg = isDark ? '#2A2A2A' : '#E8E8E8';

  // Helper function to convert hex to RGB
  const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  };

  const timerRgb = hexToRgb(timerColor);
  const timerRgbString = timerRgb ? `${timerRgb.r}, ${timerRgb.g}, ${timerRgb.b}` : '255, 0, 0';

  const elementTypes: Array<{ number: number | string; type: ElementType; label: string; disabled?: boolean }> = [
    { number: 1, type: 'SCENE_HEADING', label: 'Scene Heading' },
    { number: 2, type: 'ACTION', label: 'Action' },
    { number: 3, type: 'CHARACTER', label: 'Character' },
    { number: 4, type: 'PARENTHETICAL', label: 'Parenthetical' },
    { number: 5, type: 'DIALOGUE', label: 'Dialogue' },
    { number: 6, type: 'TRANSITION', label: 'Transition', disabled: false },
    { number: 7, type: 'SHOT', label: 'Shot', disabled: false },
    { number: 0, type: 'NOTE', label: 'Unformatted Text' }
  ];

  const handleElementTypeClick = (type: ElementType) => {
    if (userChoseFormatRef) userChoseFormatRef.current = true;
    // Focus the editor if it exists
    const editor = document.querySelector('[contenteditable="true"]') as HTMLElement;
    if (editor) {
      editor.focus();
    }
    applyFormat?.(type);
    if (onElementTypeChange) {
      onElementTypeChange(type);
    }
    // Reset so only the immediate selectionchange (from focus) is skipped
    setTimeout(() => {
      if (userChoseFormatRef) userChoseFormatRef.current = false;
    }, 100);
  };

  const handleFormatCommand = (command: string, value?: string) => {
    // Focus the editor if it exists
    const editor = document.querySelector('[contenteditable="true"]') as HTMLElement;
    if (editor) {
      editor.focus();
      document.execCommand(command, false, value);
    }
  };

  const loadBreakdownData = useCallback(async () => {
    if (!projectId) return;
    
    setLoadingBreakdown(true);
    try {
      if (activeTab === 'characters') {
        const data = await getCharacterBreakdown(projectId);
        setCharacters(data);
      } else if (activeTab === 'other') {
        const data = await getOtherBreakdown(projectId);
        setOther(data);
      }
    } catch (error) {
      // Silently handle errors - breakdown data is optional
    } finally {
      setLoadingBreakdown(false);
    }
  }, [activeTab, projectId]);

  useEffect(() => {
    if (projectId && activeTab !== 'format') {
      void loadBreakdownData();
    }
  }, [activeTab, loadBreakdownData, projectId]);

  const handleCreateScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || creatingScene) return;

    setCreatingScene(true);
    try {
      const headingText = newSceneHeading.trim() || `${newSceneIntroType}. LOCATION - ${newSceneTimeType}`;
      const newScene = await createScene(projectId, {
        heading_text: headingText,
        intro_type: newSceneIntroType,
        time_type: newSceneTimeType
      });

      // Refresh scenes list
      if (onScenesChange) {
        onScenesChange();
      }

      // Switch to new scene and reset form
      if (onSceneClick) {
        onSceneClick(newScene.id);
      }

      setNewSceneHeading('');
      setNewSceneIntroType('INT');
      setNewSceneTimeType('DAY');
      setShowSceneForm(false);
    } catch (error) {
      console.error('Failed to create scene:', error);
    } finally {
      setCreatingScene(false);
    }
  };

  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || creatingCharacter || !newCharacterName.trim()) return;

    setCreatingCharacter(true);
    try {
      await createCharacter(projectId, {
        name: newCharacterName.trim(),
        description: newCharacterDescription.trim() || undefined
      });

      // Refresh characters list
      if (activeTab === 'characters') {
        const data = await getCharacterBreakdown(projectId);
        setCharacters(data);
      }

      // Reset form
      setNewCharacterName('');
      setNewCharacterDescription('');
      setShowCharacterForm(false);
    } catch (error) {
      console.error('Failed to create character:', error);
    } finally {
      setCreatingCharacter(false);
    }
  };

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <div style={{
        width: collapsed ? '0' : '280px',
        backgroundColor: bgColor,
        borderLeft: collapsed ? 'none' : `1px solid ${borderColor}`,
        height: 'calc(100vh - 56px)',
        overflow: 'hidden',
        padding: collapsed ? '0' : '1rem',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        right: 0,
        top: '56px',
        zIndex: 998,
        transition: 'width 0.3s ease, padding 0.3s ease, border 0.3s ease',
        boxShadow: collapsed ? 'none' : (isDark ? '-2px 0 8px rgba(0,0,0,0.3)' : '-1px 0 4px rgba(0,0,0,0.05)')
      }}>
        {!collapsed && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
            minHeight: 0
          }}>
            {/* Tabs */}
            <div style={{
              display: 'flex',
              borderBottom: `1px solid ${borderColor}`,
              marginBottom: '1rem',
              gap: '0.5rem'
            }}>
              {(['format', 'characters', 'scenes', 'other'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    flex: 1,
                    padding: '0.5rem 0.75rem',
                    backgroundColor: activeTab === tab ? activeBg : 'transparent',
                    border: 'none',
                    borderBottom: activeTab === tab ? `2px solid ${sportsTheme.colors.primary.red}` : '2px solid transparent',
                    color: activeTab === tab ? textColor : mutedColor,
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: activeTab === tab ? 700 : 500,
                    textTransform: 'capitalize',
                    transition: 'all 0.2s ease',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Content Area - Scrollable */}
            <div style={{ 
              flex: 1, 
              overflowY: 'auto', 
              overflowX: 'hidden',
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column'
            }}>
              {/* Format Tab Content */}
              {activeTab === 'format' && (
                <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, padding: '0 0.5rem' }}>
                {/* Element Types */}
                <div style={{ marginBottom: '1.5rem' }}>
                  {elementTypes.map((item) => {
                    const isActive = currentElementType === item.type;
                    const isDisabled = item.disabled === true;
                    
                    return (
                      <div
                        key={item.type}
                        data-format={item.type}
                        onClick={() => !isDisabled && handleElementTypeClick(item.type)}
                        style={{
                          padding: '0.5rem 0.75rem',
                          marginBottom: '0.375rem',
                          backgroundColor: isActive ? activeBg : cardBg,
                          border: `1px solid ${isActive ? sportsTheme.colors.primary.red : borderColor}`,
                          borderRadius: '4px',
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          opacity: isDisabled ? 0.5 : 1,
                          transition: 'all 0.2s ease',
                          fontFamily: 'Courier, monospace',
                          fontSize: '12px'
                        }}
                        onMouseEnter={(e) => {
                          if (!isDisabled && !isActive) {
                            e.currentTarget.style.backgroundColor = hoverBg;
                            e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isDisabled && !isActive) {
                            e.currentTarget.style.backgroundColor = cardBg;
                            e.currentTarget.style.borderColor = borderColor;
                          }
                        }}
                      >
                        <span style={{
                          fontWeight: 700,
                          color: isActive ? sportsTheme.colors.primary.red : mutedColor,
                          minWidth: '20px',
                          fontSize: '13px',
                          fontFamily: sportsTheme.typography.header.fontFamily
                        }}>
                          {item.number}
                        </span>
                        <span style={{
                          color: isActive ? textColor : mutedColor,
                          flex: 1,
                          fontWeight: isActive ? 600 : 400
                        }}>
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Text Formatting */}
                <div style={{
                  paddingTop: '1.5rem',
                  borderTop: `1px solid ${borderColor}`,
                  marginBottom: '1rem'
                }}>
                  <div style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: mutedColor,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: '1rem',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}>
                    Text Formatting
                  </div>
                  
                  {/* Format Buttons Row 1 */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '0.5rem',
                    marginBottom: '0.5rem'
                  }}>
                    <button
                      onClick={() => handleFormatCommand('bold')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Bold (Cmd/Ctrl+B)"
                    >
                      <FaBold />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('italic')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Italic (Cmd/Ctrl+I)"
                    >
                      <FaItalic />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('underline')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Underline (Cmd/Ctrl+U)"
                    >
                      <FaUnderline />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('strikeThrough')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '14px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Strikethrough"
                    >
                      <FaStrikethrough />
                    </button>
                  </div>

                  {/* Alignment Buttons */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '0.5rem',
                    marginBottom: '1rem'
                  }}>
                    <button
                      onClick={() => handleFormatCommand('justifyLeft')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Align Left"
                    >
                      <FaAlignLeft />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('justifyCenter')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Align Center"
                    >
                      <FaAlignCenter />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('justifyRight')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Align Right"
                    >
                      <FaAlignRight />
                    </button>
                    <button
                      onClick={() => handleFormatCommand('justifyFull')}
                      onMouseDown={(e) => e.preventDefault()}
                      style={{
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                        e.currentTarget.style.color = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                        e.currentTarget.style.color = textColor;
                      }}
                      title="Justify"
                    >
                      <FaAlignJustify />
                    </button>
                  </div>

                  {/* Font Selection */}
                  <div style={{ marginBottom: '0.75rem' }}>
                    <button
                      onClick={() => {
                        // In a real implementation, this would open a font picker
                        const fonts = ['Courier New', 'Courier', 'Times New Roman', 'Arial'];
                        const currentIndex = fonts.indexOf(fontFamily);
                        const nextIndex = (currentIndex + 1) % fonts.length;
                        setFontFamily(fonts[nextIndex]);
                      }}
                      style={{
                        width: '100%',
                        padding: '0.625rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        fontSize: '11px',
                        textAlign: 'left',
                        transition: 'all 0.2s ease',
                        fontFamily: 'Courier, monospace'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    >
                      Font...<br />
                      <span style={{ color: mutedColor, fontSize: '10px' }}>
                        {fontFamily} {fontSize} pt
                      </span>
                    </button>
                  </div>

                  {/* Font Size Controls */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.75rem'
                  }}>
                    <span style={{
                      fontSize: '10px',
                      color: mutedColor,
                      minWidth: '30px'
                    }}>
                      Aa
                    </span>
                    <button
                      onClick={() => setFontSize(Math.max(8, fontSize - 1))}
                      style={{
                        padding: '0.25rem 0.5rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        fontSize: '10px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    >
                      −
                    </button>
                    <span style={{
                      fontSize: '11px',
                      color: textColor,
                      minWidth: '30px',
                      textAlign: 'center',
                      fontFamily: 'Courier, monospace'
                    }}>
                      {fontSize}
                    </span>
                    <button
                      onClick={() => setFontSize(Math.min(24, fontSize + 1))}
                      style={{
                        padding: '0.25rem 0.5rem',
                        backgroundColor: cardBg,
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        color: textColor,
                        cursor: 'pointer',
                        fontSize: '10px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = hoverBg;
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = cardBg;
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
              )}

              {/* Characters Tab */}
            {activeTab === 'characters' && (
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 0', minHeight: 0 }}>
                <div style={{
                  marginBottom: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '12px',
                    fontWeight: 700,
                    color: textColor,
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}>
                    Characters ({characters.length})
                  </h3>
                  <button
                    onClick={() => setShowCharacterForm(!showCharacterForm)}
                    style={{
                      padding: '0.5rem 0.75rem',
                      backgroundColor: 'transparent',
                      border: `1px solid ${borderColor}`,
                      borderRadius: '4px',
                      color: textColor,
                      cursor: 'pointer',
                      fontSize: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease',
                      fontFamily: sportsTheme.typography.header.fontFamily,
                      textTransform: 'uppercase',
                      fontWeight: 600
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      e.currentTarget.style.color = sportsTheme.colors.primary.red;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = borderColor;
                      e.currentTarget.style.color = textColor;
                    }}
                    title="Add New Character"
                  >
                    <FaPlus style={{ fontSize: '10px' }} />
                    Add
                  </button>
                </div>

                {/* Add Character Form */}
                {showCharacterForm && (
                  <form onSubmit={handleCreateCharacter} style={{
                    marginBottom: '1rem',
                    padding: '0.75rem',
                    backgroundColor: cardBg,
                    border: `1px solid ${borderColor}`,
                    borderRadius: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <input
                      type="text"
                      value={newCharacterName}
                      onChange={(e) => setNewCharacterName(e.target.value)}
                      placeholder="Character name"
                      required
                      style={{
                        padding: '0.5rem',
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontFamily: 'Courier, monospace',
                        backgroundColor: bgColor,
                        color: textColor,
                        outline: 'none'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    />
                    <input
                      type="text"
                      value={newCharacterDescription}
                      onChange={(e) => setNewCharacterDescription(e.target.value)}
                      placeholder="Description (optional)"
                      style={{
                        padding: '0.5rem',
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontFamily: 'Courier, monospace',
                        backgroundColor: bgColor,
                        color: textColor,
                        outline: 'none'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="submit"
                        disabled={creatingCharacter}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          backgroundColor: creatingCharacter ? borderColor : sportsTheme.colors.primary.red,
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: creatingCharacter ? 'not-allowed' : 'pointer',
                          opacity: creatingCharacter ? 0.6 : 1,
                          transition: 'all 0.2s ease',
                          fontFamily: sportsTheme.typography.header.fontFamily,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}
                      >
                        {creatingCharacter ? 'Creating...' : 'Create'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCharacterForm(false);
                          setNewCharacterName('');
                          setNewCharacterDescription('');
                        }}
                        style={{
                          padding: '0.5rem',
                          backgroundColor: 'transparent',
                          color: textColor,
                          border: `1px solid ${borderColor}`,
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          fontFamily: sportsTheme.typography.header.fontFamily,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = mutedColor;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = borderColor;
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {loadingBreakdown ? (
                  <div style={{ textAlign: 'center', color: mutedColor, fontSize: '12px', padding: '1rem' }}>
                    Loading...
                  </div>
                ) : characters.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {characters.map((character) => (
                      <div
                        key={character.id}
                        style={{
                          padding: '0.75rem',
                          backgroundColor: cardBg,
                          border: `1px solid ${borderColor}`,
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontFamily: 'Courier, monospace'
                        }}
                      >
                        <div style={{ 
                          fontWeight: 700, 
                          color: textColor,
                          marginBottom: '0.25rem'
                        }}>
                          {character.name}
                        </div>
                        {character.description && (
                          <div style={{ 
                            color: mutedColor, 
                            fontSize: '10px',
                            marginBottom: '0.25rem'
                          }}>
                            {character.description}
                          </div>
                        )}
                        <div style={{ 
                          color: sportsTheme.colors.primary.red,
                          fontSize: '10px',
                          fontWeight: 600
                        }}>
                          {(character.dialogue_count || character.line_count)} lines
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{
                    color: mutedColor,
                    fontSize: '12px',
                    textAlign: 'center',
                    fontStyle: 'italic',
                    padding: '1rem'
                  }}>
                    No characters found. Click "Add" to create one.
                  </div>
                )}
              </div>
              )}

            {/* Scenes Tab */}
            {activeTab === 'scenes' && (
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 0', minHeight: 0 }}>
                <div style={{
                  marginBottom: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <h3 style={{ 
                    margin: 0, 
                    fontSize: '12px',
                    fontWeight: 700,
                    color: textColor,
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}>
                    Scenes ({scenes.length})
                  </h3>
                  <button
                    onClick={() => setShowSceneForm(!showSceneForm)}
                    style={{
                      padding: '0.5rem 0.75rem',
                      backgroundColor: 'transparent',
                      border: `1px solid ${borderColor}`,
                      borderRadius: '4px',
                      color: textColor,
                      cursor: 'pointer',
                      fontSize: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      e.currentTarget.style.color = sportsTheme.colors.primary.red;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = borderColor;
                      e.currentTarget.style.color = textColor;
                    }}
                    title="Add New Scene"
                  >
                    <FaPlus style={{ fontSize: '10px' }} />
                    Add Scene
                  </button>
                </div>

                {/* Add Scene Form */}
                {showSceneForm && (
                  <form onSubmit={handleCreateScene} style={{
                    marginBottom: '1rem',
                    padding: '0.75rem',
                    backgroundColor: cardBg,
                    border: `1px solid ${borderColor}`,
                    borderRadius: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <input
                      type="text"
                      value={newSceneHeading}
                      onChange={(e) => setNewSceneHeading(e.target.value)}
                      placeholder="Scene heading (e.g., INT. KITCHEN - DAY)"
                      style={{
                        padding: '0.5rem',
                        border: `1px solid ${borderColor}`,
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontFamily: 'Courier, monospace',
                        backgroundColor: bgColor,
                        color: textColor,
                        outline: 'none'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = borderColor;
                      }}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <select
                        value={newSceneIntroType}
                        onChange={(e) => setNewSceneIntroType(e.target.value as SceneIntroType)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          border: `1px solid ${borderColor}`,
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontFamily: 'Courier, monospace',
                          backgroundColor: bgColor,
                          color: textColor,
                          outline: 'none'
                        }}
                      >
                        <option value="INT">INT</option>
                        <option value="EXT">EXT</option>
                        <option value="INT_EXT">INT/EXT</option>
                      </select>
                      <select
                        value={newSceneTimeType}
                        onChange={(e) => setNewSceneTimeType(e.target.value as SceneTimeType)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          border: `1px solid ${borderColor}`,
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontFamily: 'Courier, monospace',
                          backgroundColor: bgColor,
                          color: textColor,
                          outline: 'none'
                        }}
                      >
                        <option value="DAY">DAY</option>
                        <option value="NIGHT">NIGHT</option>
                        <option value="DAWN">DAWN</option>
                        <option value="DUSK">DUSK</option>
                        <option value="CONTINUOUS">CONTINUOUS</option>
                        <option value="LATER">LATER</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="submit"
                        disabled={creatingScene}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          backgroundColor: creatingScene ? borderColor : sportsTheme.colors.primary.red,
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: creatingScene ? 'not-allowed' : 'pointer',
                          opacity: creatingScene ? 0.6 : 1,
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {creatingScene ? 'Creating...' : 'Create'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSceneForm(false);
                          setNewSceneHeading('');
                          setNewSceneIntroType('INT');
                          setNewSceneTimeType('DAY');
                        }}
                        style={{
                          padding: '0.5rem',
                          backgroundColor: 'transparent',
                          color: textColor,
                          border: `1px solid ${borderColor}`,
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = mutedColor;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = borderColor;
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {scenes && scenes.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {scenes.map((scene) => {
                      const isActive = currentSceneId === scene.id;
                      return (
                        <div
                          key={scene.id}
                          onClick={() => onSceneClick && onSceneClick(scene.id)}
                          style={{
                            padding: '0.75rem',
                            backgroundColor: isActive ? (isDark ? '#2A2A2A' : '#E8F4F8') : cardBg,
                            border: `1px solid ${isActive ? sportsTheme.colors.primary.red : borderColor}`,
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontFamily: 'Courier, monospace',
                            fontSize: '11px',
                            transition: 'all 0.2s ease',
                            position: 'relative'
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = hoverBg;
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = cardBg;
                            }
                          }}
                        >
                          {isActive && (
                            <div style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: '3px',
                              backgroundColor: sportsTheme.colors.primary.red,
                              borderRadius: '4px 0 0 4px'
                            }} />
                          )}
                          {scene.heading_text ? (
                            <div style={{ 
                              color: isActive ? textColor : mutedColor, 
                              fontSize: '11px',
                              lineHeight: '1.4',
                              fontWeight: 500
                            }}>
                              {scene.heading_text}
                            </div>
                          ) : (
                            <div style={{ 
                              color: mutedColor, 
                              fontSize: '11px', 
                              fontStyle: 'italic'
                            }}>
                              Untitled Scene
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{
                    textAlign: 'center',
                    color: mutedColor,
                    fontSize: '12px',
                    padding: '2rem 1rem',
                    fontStyle: 'italic'
                  }}>
                    No scenes yet. Click "Add Scene" to create one.
                  </div>
                )}
              </div>
            )}

              {/* Other Tab */}
            {activeTab === 'other' && (
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 0', minHeight: 0 }}>
                {/* Timer Controls */}
                <div style={{
                  marginBottom: '1.5rem',
                  backgroundColor: 'transparent'
                }}>
                  <div style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: mutedColor,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: '1rem',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}>
                    Countdown Timer
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Enable/Disable Toggle */}
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      backgroundColor: cardBg,
                      border: `1px solid ${borderColor}`,
                      borderRadius: '4px'
                    }}>
                      <span style={{ 
                        fontSize: '11px', 
                        color: textColor, 
                        fontFamily: 'Courier, monospace',
                        fontWeight: 500
                      }}>
                        Enable Timer
                      </span>
                      <button
                        onClick={onTimerToggle}
                        style={{
                          width: '44px',
                          height: '24px',
                          borderRadius: '12px',
                          border: 'none',
                          backgroundColor: timerEnabled ? timerColor : (isDark ? '#444' : '#ccc'),
                          cursor: 'pointer',
                          position: 'relative',
                          transition: 'all 0.2s ease',
                          padding: '2px',
                          boxShadow: timerEnabled ? `0 0 0 2px ${borderColor}` : 'none'
                        }}
                      >
                        <div style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: '#FFFFFF',
                          transform: timerEnabled ? 'translateX(20px)' : 'translateX(0)',
                          transition: 'transform 0.2s ease',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                        }} />
                      </button>
                    </div>

                    {timerEnabled && (
                      <>
                        {/* Settings Row */}
                        <div style={{ 
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '0.75rem'
                        }}>
                          {/* Duration Input */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                            <label style={{ 
                              fontSize: '10px',
                              fontWeight: 600,
                              color: mutedColor,
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              fontFamily: sportsTheme.typography.header.fontFamily
                            }}>
                              Duration
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="999"
                              value={timerDuration}
                              onChange={(e) => {
                                const value = Math.max(1, Math.min(999, parseInt(e.target.value) || 1));
                                onTimerDurationChange && onTimerDurationChange(value);
                              }}
                              disabled={timerRunning}
                              style={{
                                padding: '0.625rem 0.5rem',
                                border: `1px solid ${borderColor}`,
                                borderRadius: '4px',
                                fontSize: '11px',
                                fontFamily: 'Courier, monospace',
                                backgroundColor: bgColor,
                                color: textColor,
                                outline: 'none',
                                cursor: timerRunning ? 'not-allowed' : 'text',
                                opacity: timerRunning ? 0.6 : 1,
                                width: '100%',
                                boxSizing: 'border-box',
                                transition: 'border-color 0.2s ease'
                              }}
                              onFocus={(e) => {
                                if (!timerRunning) {
                                  e.currentTarget.style.borderColor = timerColor;
                                }
                              }}
                              onBlur={(e) => {
                                e.currentTarget.style.borderColor = borderColor;
                              }}
                            />
                          </div>

                          {/* Color Selection */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                            <label style={{ 
                              fontSize: '10px',
                              fontWeight: 600,
                              color: mutedColor,
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px',
                              fontFamily: sportsTheme.typography.header.fontFamily
                            }}>
                              Color
                            </label>
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center',
                              gap: '0.5rem',
                              padding: '0.125rem',
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              backgroundColor: bgColor
                            }}>
                              <input
                                type="color"
                                value={timerColor}
                                onChange={(e) => onTimerColorChange && onTimerColorChange(e.target.value)}
                                disabled={timerRunning}
                                style={{
                                  width: '40px',
                                  height: '32px',
                                  padding: '0',
                                  border: 'none',
                                  borderRadius: '3px',
                                  backgroundColor: 'transparent',
                                  cursor: timerRunning ? 'not-allowed' : 'pointer',
                                  opacity: timerRunning ? 0.6 : 1,
                                  outline: 'none'
                                }}
                              />
                              <input
                                type="text"
                                value={timerColor.toUpperCase()}
                                onChange={(e) => onTimerColorChange && onTimerColorChange(e.target.value)}
                                disabled={timerRunning}
                                style={{
                                  flex: 1,
                                  padding: '0.5rem',
                                  border: 'none',
                                  borderRadius: '3px',
                                  fontSize: '11px',
                                  fontFamily: 'Courier, monospace',
                                  backgroundColor: 'transparent',
                                  color: textColor,
                                  outline: 'none',
                                  cursor: timerRunning ? 'not-allowed' : 'text',
                                  opacity: timerRunning ? 0.6 : 1
                                }}
                                placeholder="#FF0000"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Shot Clock Display */}
                        <div style={{
                          padding: '0.5rem 0.75rem',
                          backgroundColor: '#000000',
                          border: `2px solid ${timerRunning ? timerColor : '#333333'}`,
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontFamily: "'Orbitron', 'Courier New', monospace",
                          fontSize: '32px',
                          fontWeight: 700,
                          color: timerRunning ? timerColor : '#FFFFFF',
                          letterSpacing: '3px',
                          lineHeight: '1.2',
                          width: '100%',
                          minWidth: '180px',
                          boxSizing: 'border-box',
                          boxShadow: timerRunning 
                            ? `0 0 12px rgba(${timerRgbString}, 0.5), inset 0 0 15px rgba(${timerRgbString}, 0.08)` 
                            : 'inset 0 0 10px rgba(255, 255, 255, 0.03)',
                          textShadow: timerRunning 
                            ? `0 0 6px rgba(${timerRgbString}, 0.7), 0 0 12px rgba(${timerRgbString}, 0.4)` 
                            : '0 0 2px rgba(255, 255, 255, 0.3)',
                          transition: 'all 0.3s ease',
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center'
                        }}>
                          <span style={{ 
                            display: 'inline-block',
                            width: '160px',
                            textAlign: 'center'
                          }}>
                            {Math.floor(timeRemaining / 60).toString().padStart(2, '0')}:
                            {(timeRemaining % 60).toString().padStart(2, '0')}
                          </span>
                        </div>

                        {/* Control Buttons */}
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {!timerRunning ? (
                            <button
                              onClick={onTimerStart}
                              disabled={timeRemaining === 0}
                              style={{
                                flex: 1,
                                padding: '0.625rem',
                                backgroundColor: timerColor,
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '4px',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: timeRemaining === 0 ? 'not-allowed' : 'pointer',
                                opacity: timeRemaining === 0 ? 0.6 : 1,
                                transition: 'all 0.2s ease',
                                fontFamily: sportsTheme.typography.header.fontFamily,
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                                boxShadow: timeRemaining > 0 ? `0 2px 4px rgba(${timerRgbString}, 0.3)` : 'none'
                              }}
                              onMouseEnter={(e) => {
                                if (timeRemaining > 0) {
                                  e.currentTarget.style.opacity = '0.9';
                                  e.currentTarget.style.transform = 'translateY(-1px)';
                                  e.currentTarget.style.boxShadow = `0 4px 8px rgba(${timerRgbString}, 0.4)`;
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (timeRemaining > 0) {
                                  e.currentTarget.style.opacity = '1';
                                  e.currentTarget.style.transform = 'translateY(0)';
                                  e.currentTarget.style.boxShadow = `0 2px 4px rgba(${timerRgbString}, 0.3)`;
                                }
                              }}
                            >
                              Start
                            </button>
                          ) : (
                            <button
                              onClick={onTimerPause}
                              style={{
                                flex: 1,
                                padding: '0.625rem',
                                backgroundColor: timerColor,
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '4px',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                fontFamily: sportsTheme.typography.header.fontFamily,
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                                boxShadow: `0 2px 4px rgba(${timerRgbString}, 0.3)`
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.opacity = '0.9';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = `0 4px 8px rgba(${timerRgbString}, 0.4)`;
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.opacity = '1';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = `0 2px 4px rgba(${timerRgbString}, 0.3)`;
                              }}
                            >
                              Pause
                            </button>
                          )}
                          <button
                            onClick={onTimerReset}
                            style={{
                              flex: 1,
                              padding: '0.625rem',
                              backgroundColor: 'transparent',
                              color: mutedColor,
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              fontFamily: sportsTheme.typography.header.fontFamily,
                              textTransform: 'uppercase',
                              letterSpacing: '0.5px'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = timerColor;
                              e.currentTarget.style.color = timerColor;
                              e.currentTarget.style.backgroundColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = borderColor;
                              e.currentTarget.style.color = mutedColor;
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            Reset
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {loadingBreakdown ? (
                  <div style={{ textAlign: 'center', color: mutedColor, fontSize: '12px', padding: '1rem' }}>
                    Loading...
                  </div>
                ) : other ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {other.intro_types.length > 0 && (
                      <div>
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: mutedColor,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '0.5rem',
                          fontFamily: sportsTheme.typography.header.fontFamily
                        }}>
                          Scene Types
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                          {other.intro_types.map((item, idx) => (
                            <div key={idx} style={{
                              padding: '0.5rem',
                              backgroundColor: cardBg,
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontFamily: 'Courier, monospace'
                            }}>
                              <span style={{ color: sportsTheme.colors.primary.red, fontWeight: 600 }}>{item.intro_type}:</span> {item.count}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {other.time_types.length > 0 && (
                      <div>
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: mutedColor,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '0.5rem',
                          fontFamily: sportsTheme.typography.header.fontFamily
                        }}>
                          Time of Day
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                          {other.time_types.map((item, idx) => (
                            <div key={idx} style={{
                              padding: '0.5rem',
                              backgroundColor: cardBg,
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontFamily: 'Courier, monospace'
                            }}>
                              <span style={{ color: sportsTheme.colors.primary.red, fontWeight: 600 }}>{item.time_type}:</span> {item.count}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {other.transitions.length > 0 && (
                      <div>
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: mutedColor,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '0.5rem',
                          fontFamily: sportsTheme.typography.header.fontFamily
                        }}>
                          Transitions
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                          {other.transitions.map((item, idx) => (
                            <div key={idx} style={{
                              padding: '0.5rem',
                              backgroundColor: cardBg,
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontFamily: 'Courier, monospace'
                            }}>
                              <span style={{ color: sportsTheme.colors.primary.red, fontWeight: 600 }}>{item.transition}:</span> {item.count}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {other.extensions.length > 0 && (
                      <div>
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: mutedColor,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          marginBottom: '0.5rem',
                          fontFamily: sportsTheme.typography.header.fontFamily
                        }}>
                          Character Extensions
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                          {other.extensions.map((item, idx) => (
                            <div key={idx} style={{
                              padding: '0.5rem',
                              backgroundColor: cardBg,
                              border: `1px solid ${borderColor}`,
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontFamily: 'Courier, monospace'
                            }}>
                              <span style={{ color: sportsTheme.colors.primary.red, fontWeight: 600 }}>{item.extension}:</span> {item.count}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {other.intro_types.length === 0 && other.time_types.length === 0 && 
                     other.transitions.length === 0 && other.extensions.length === 0 && (
                      <div style={{
                        color: mutedColor,
                        fontSize: '12px',
                        textAlign: 'center',
                        fontStyle: 'italic',
                        padding: '1rem'
                      }}>
                        No breakdown data available yet.
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{
                    color: mutedColor,
                    fontSize: '12px',
                    textAlign: 'center',
                    fontStyle: 'italic',
                    padding: '1rem'
                  }}>
                    Loading breakdown data...
                  </div>
                )}
              </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Collapse/Expand Button */}
      {onToggleCollapse && (
        <button
          onClick={onToggleCollapse}
          style={{
            position: 'fixed',
            top: '80px',
            right: collapsed ? '0' : '280px',
            zIndex: 1001,
            width: '24px',
            height: '40px',
            borderRadius: collapsed ? '6px 0 0 6px' : '6px 0 0 6px',
            border: 'none',
            borderRight: collapsed ? `2px solid ${sportsTheme.colors.primary.red}` : 'none',
            backgroundColor: sportsTheme.colors.primary.red,
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease',
            boxShadow: '0 2px 8px rgba(200, 16, 46, 0.3)',
            transform: collapsed ? 'translateX(0)' : 'translateX(12px)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.width = '28px';
            e.currentTarget.style.height = '44px';
            e.currentTarget.style.backgroundColor = '#B00E23';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(200, 16, 46, 0.4)';
            if (!collapsed) {
              e.currentTarget.style.transform = 'translateX(14px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.width = '24px';
            e.currentTarget.style.height = '40px';
            e.currentTarget.style.backgroundColor = sportsTheme.colors.primary.red;
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(200, 16, 46, 0.3)';
            if (!collapsed) {
              e.currentTarget.style.transform = 'translateX(12px)';
            }
          }}
          title={collapsed ? 'Expand Format Panel' : 'Collapse Format Panel'}
        >
          {collapsed ? <FaChevronLeft style={{ fontSize: '12px' }} /> : <FaChevronRight style={{ fontSize: '12px' }} />}
        </button>
      )}
    </div>
  );
};

export default FormatPanel;

