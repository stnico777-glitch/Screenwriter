import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaFileAlt, FaFont, FaFilm, FaUsers, FaMapMarkerAlt, FaTrophy } from 'react-icons/fa';
import { getProject } from '../services/projectService';
import { getScenes } from '../services/sceneService';
import { getElements } from '../services/elementService';
import { getCharacterBreakdown, getLocationBreakdown } from '../services/breakdownService';
import { calculateTotalPages, calculateWordCount } from '../utils/documentStats';
import { getStreakStats } from '../utils/streakTracking';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';
import TopNavigationBar from '../components/TopNavigationBar';
import { isGuest } from '../services/authService';

interface SceneStats {
  sceneId: number;
  sceneNumber: number;
  title: string;
  pages: number;
  words: number;
}

const Stats: React.FC = () => {
  const { projectId } = useParams();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [project, setProject] = useState<any>(null);
  const [scenes, setScenes] = useState<any[]>([]);
  const [sceneStats, setSceneStats] = useState<SceneStats[]>([]);
  const [characters, setCharacters] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalWords, setTotalWords] = useState(0);
  const [loading, setLoading] = useState(true);
  const guestMode = isGuest();
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';

  const TARGET_PAGES = 120; // Standard screenplay target

  const loadStats = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [projectData, scenesData, charactersData, locationsData] = await Promise.all([
        getProject(parseInt(projectId)),
        getScenes(parseInt(projectId)),
        getCharacterBreakdown(parseInt(projectId)).catch(() => []),
        getLocationBreakdown(parseInt(projectId)).catch(() => [])
      ]);
      
      setProject(projectData);
      setScenes(scenesData);
      setCharacters(charactersData);
      setLocations(locationsData);

      const sceneMetrics = await Promise.all(
        scenesData.map(async (scene, index) => {
          try {
            const elements = await getElements(parseInt(projectId), scene.id);
            const scenePages = calculateTotalPages(elements);
            const sceneWords = elements.reduce((total, el) => total + calculateWordCount(el.content), 0);
            return {
              sceneId: scene.id,
              sceneNumber: index + 1,
              title: scene.heading_text || `Scene ${index + 1}`,
              pages: scenePages,
              words: sceneWords
            };
          } catch (error) {
            return {
              sceneId: scene.id,
              sceneNumber: index + 1,
              title: scene.heading_text || `Scene ${index + 1}`,
              pages: 0,
              words: 0
            };
          }
        })
      );

      const pages = sceneMetrics.reduce((total, scene) => total + scene.pages, 0);
      const words = sceneMetrics.reduce((total, scene) => total + scene.words, 0);

      setSceneStats(sceneMetrics);
      setTotalPages(pages);
      setTotalWords(words);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      void loadStats();
    }
  }, [loadStats, projectId]);

  const progressPercent = Math.min(100, Math.round((totalPages / TARGET_PAGES) * 100));
  const avgWordsPerScene = scenes.length > 0 ? Math.round(totalWords / scenes.length) : 0;
  const streakStats = projectId ? getStreakStats(parseInt(projectId)) : null;
  const maxSceneWords = sceneStats.length > 0 ? Math.max(...sceneStats.map(s => s.words)) : 0;
  const longestScene = sceneStats.find(s => s.words === maxSceneWords);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: colors.bg, paddingTop: '56px' }}>
        <TopNavigationBar
          theme={theme}
          onThemeToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          guestMode={guestMode}
          isEditor={false}
          projectId={projectId}
        />
        <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted }}>
          Loading stats...
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg, paddingTop: '56px' }}>
      <TopNavigationBar
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        guestMode={guestMode}
        isEditor={false}
        projectId={projectId}
      />

      <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
        {/* Page header */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h1 style={{
            margin: 0,
            fontFamily: sportsTheme.typography.header.fontFamily,
            fontSize: '36px',
            fontWeight: 700,
            letterSpacing: '-0.5px',
            color: colors.text,
            textTransform: 'uppercase',
            marginBottom: '0.5rem'
          }}>
            {project?.title || 'Project Stats'}
          </h1>
          {guestMode && (
            <div style={{
              marginTop: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#FFF3CD',
              border: '1px solid #FFC107',
              borderRadius: '4px',
              color: '#856404',
              fontSize: '0.875rem',
              display: 'inline-block',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              ⚠️ Guest Mode
            </div>
          )}
        </div>

        {/* Section: Overview */}
        <section style={{ marginBottom: '2.5rem' }}>
          <h2 style={{
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '1.5px',
            color: colors.textMuted,
            marginBottom: '1rem',
            fontFamily: sportsTheme.typography.header.fontFamily
          }}>
            Overview
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.25rem'
          }}>
            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                fontSize: '32px',
                opacity: 0.12,
                color: sportsTheme.colors.primary.red
              }}>
                <FaFileAlt />
              </div>
              <div style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: colors.textMuted,
                marginBottom: '0.75rem',
                fontFamily: sportsTheme.typography.header.fontFamily
              }}>
                Total Pages
              </div>
              <div style={{
                fontFamily: sportsTheme.typography.stats.fontFamily,
                fontSize: '44px',
                fontWeight: 700,
                color: colors.text,
                marginBottom: '0.25rem',
                lineHeight: '1',
                letterSpacing: '-0.5px'
              }}>
                {totalPages}
              </div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>
                {TARGET_PAGES} page target
              </div>
            </div>

            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                fontSize: '32px',
                opacity: 0.12,
                color: sportsTheme.colors.primary.red
              }}>
                <FaFont />
              </div>
              <div style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: colors.textMuted,
                marginBottom: '0.75rem',
                fontFamily: sportsTheme.typography.header.fontFamily
              }}>
                Total Words
              </div>
              <div style={{
                fontFamily: sportsTheme.typography.stats.fontFamily,
                fontSize: '44px',
                fontWeight: 700,
                color: colors.text,
                marginBottom: '0.25rem',
                lineHeight: '1',
                letterSpacing: '-0.5px'
              }}>
                {totalWords.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>
                {avgWordsPerScene.toLocaleString()} avg/scene
              </div>
            </div>

            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                fontSize: '32px',
                opacity: 0.12,
                color: sportsTheme.colors.primary.red
              }}>
                <FaFilm />
              </div>
              <div style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: colors.textMuted,
                marginBottom: '0.75rem',
                fontFamily: sportsTheme.typography.header.fontFamily
              }}>
                Total Scenes
              </div>
              <div style={{
                fontFamily: sportsTheme.typography.stats.fontFamily,
                fontSize: '44px',
                fontWeight: 700,
                color: colors.text,
                marginBottom: '0.25rem',
                lineHeight: '1',
                letterSpacing: '-0.5px'
              }}>
                {scenes.length}
              </div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>
                {longestScene ? `Longest: ${longestScene.title.substring(0, 20)}...` : 'No scenes yet'}
              </div>
            </div>

            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                fontSize: '32px',
                opacity: 0.12,
                color: sportsTheme.colors.primary.red
              }}>
                <FaUsers />
              </div>
              <div style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: colors.textMuted,
                marginBottom: '0.75rem',
                fontFamily: sportsTheme.typography.header.fontFamily
              }}>
                Characters
              </div>
              <div style={{
                fontFamily: sportsTheme.typography.stats.fontFamily,
                fontSize: '44px',
                fontWeight: 700,
                color: colors.text,
                marginBottom: '0.25rem',
                lineHeight: '1',
                letterSpacing: '-0.5px'
              }}>
                {characters.length}
              </div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>
                {characters.length > 0 ? `${characters.reduce((sum, c) => sum + (c.dialogue_count || c.line_count || 0), 0)} total lines` : 'No characters'}
              </div>
            </div>

            {streakStats && (
              <div style={{
                backgroundColor: colors.cardBg,
                border: `2px solid ${sportsTheme.colors.primary.red}`,
                borderRadius: '8px',
                padding: '1.5rem',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25), 0 0 0 1px rgba(200,16,46,0.15)' : '0 2px 8px rgba(0,0,0,0.06), 0 0 0 1px rgba(200,16,46,0.08)'
              }}>
                <div style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  fontSize: '32px',
                  opacity: 0.2,
                  color: sportsTheme.colors.primary.red
                }}>
                  <FaTrophy />
                </div>
                <div style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  color: sportsTheme.colors.primary.red,
                  marginBottom: '0.75rem',
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  Writing Streak
                </div>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{
                      fontFamily: sportsTheme.typography.stats.fontFamily,
                      fontSize: '32px',
                      fontWeight: 700,
                      color: colors.text,
                      lineHeight: '1',
                      letterSpacing: '-0.5px'
                    }}>
                      {streakStats.daysStreak}
                    </div>
                    <div style={{ fontSize: '11px', color: colors.textMuted }}>
                      {streakStats.daysStreak === 1 ? 'day' : 'days'} in a row
                    </div>
                  </div>
                  {streakStats.weeksStreak > 0 && (
                    <div>
                      <div style={{
                        fontFamily: sportsTheme.typography.stats.fontFamily,
                        fontSize: '32px',
                        fontWeight: 700,
                        color: colors.text,
                        lineHeight: '1',
                        letterSpacing: '-0.5px'
                      }}>
                        {streakStats.weeksStreak}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textMuted }}>
                        {streakStats.weeksStreak === 1 ? 'week' : 'weeks'} in a row
                      </div>
                    </div>
                  )}
                  {streakStats.monthsStreak > 0 && (
                    <div>
                      <div style={{
                        fontFamily: sportsTheme.typography.stats.fontFamily,
                        fontSize: '32px',
                        fontWeight: 700,
                        color: colors.text,
                        lineHeight: '1',
                        letterSpacing: '-0.5px'
                      }}>
                        {streakStats.monthsStreak}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textMuted }}>
                        {streakStats.monthsStreak === 1 ? 'month' : 'months'} in a row
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section: Progress to goal */}
        <section style={{ marginBottom: '2.5rem' }}>
          <h2 style={{
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '1.5px',
            color: colors.textMuted,
            marginBottom: '1rem',
            fontFamily: sportsTheme.typography.header.fontFamily
          }}>
            Progress to goal
          </h2>
          <div style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
          }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: colors.text,
              fontFamily: sportsTheme.typography.header.fontFamily
            }}>
              Progress to Target
            </div>
            <div style={{
              fontFamily: sportsTheme.typography.stats.fontFamily,
              fontSize: '18px',
              fontWeight: 700,
              color: colors.text
            }}>
              {progressPercent}%
            </div>
          </div>
          <div style={{
            height: '12px',
            backgroundColor: isDark ? '#333' : '#E0E0E0',
            borderRadius: '6px',
            overflow: 'hidden',
            position: 'relative'
          }}>
            <div style={{
              height: '100%',
              width: `${progressPercent}%`,
              backgroundColor: progressPercent >= 100 ? colors.success : sportsTheme.colors.primary.red,
              transition: 'width 0.5s ease',
              borderRadius: '6px'
            }} />
          </div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '0.5rem',
            fontSize: '11px',
            color: colors.textMuted
          }}>
            <span>{totalPages} pages</span>
            <span>{TARGET_PAGES} pages</span>
          </div>
          </div>
        </section>

        {/* Section: By scene */}
        {sceneStats.length > 0 && (
        <section style={{ marginBottom: '2.5rem' }}>
          <h2 style={{
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '1.5px',
            color: colors.textMuted,
            marginBottom: '1rem',
            fontFamily: sportsTheme.typography.header.fontFamily
          }}>
            By scene
          </h2>
          <div style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {sceneStats.slice(0, 10).map((scene) => {
                const widthPercent = maxSceneWords > 0 ? (scene.words / maxSceneWords) * 100 : 0;
                return (
                  <div key={scene.sceneId}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.25rem'
                    }}>
                      <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: colors.text,
                        flex: 1,
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        Scene {scene.sceneNumber}: {scene.title}
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: colors.textMuted,
                        marginLeft: '1rem',
                        fontFamily: sportsTheme.typography.stats.fontFamily
                      }}>
                        {scene.words.toLocaleString()} words
                      </div>
                    </div>
                    <div style={{
                      height: '8px',
                      backgroundColor: isDark ? '#333' : '#E0E0E0',
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${widthPercent}%`,
                        backgroundColor: sportsTheme.colors.primary.red,
                        transition: 'width 0.3s ease',
                        borderRadius: '4px'
                      }} />
                    </div>
                  </div>
                );
              })}
              {sceneStats.length > 10 && (
                <div style={{
                  fontSize: '11px',
                  color: colors.textMuted,
                  textAlign: 'center',
                  paddingTop: '0.5rem'
                }}>
                  + {sceneStats.length - 10} more scenes
                </div>
              )}
            </div>
          </div>
        </section>
        )}

        {/* Section: Characters & Locations */}
        <section style={{ marginBottom: '2.5rem' }}>
          <h2 style={{
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '1.5px',
            color: colors.textMuted,
            marginBottom: '1rem',
            fontFamily: sportsTheme.typography.header.fontFamily
          }}>
            Characters & locations
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem'
          }}>
          {characters.length > 0 && (
            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                marginBottom: '1rem'
              }}>
                <FaUsers style={{ color: sportsTheme.colors.primary.red, fontSize: '18px' }} />
                <div style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: colors.text,
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  Top Characters
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {characters.slice(0, 5).map((char, idx) => (
                  <div key={char.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem',
                    backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                    borderRadius: '4px'
                  }}>
                    <div>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: colors.text
                      }}>
                        {char.name}
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: colors.textMuted
                      }}>
                        {char.dialogue_count || char.line_count || 0} lines
                      </div>
                    </div>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 700,
                      color: sportsTheme.colors.primary.red,
                      fontFamily: sportsTheme.typography.stats.fontFamily
                    }}>
                      #{idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {locations.length > 0 && (
            <div style={{
              backgroundColor: colors.cardBg,
              border: `1px solid ${colors.border}`,
              borderRadius: '8px',
              padding: '1.5rem',
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                marginBottom: '1rem'
              }}>
                <FaMapMarkerAlt style={{ color: sportsTheme.colors.primary.red, fontSize: '18px' }} />
                <div style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: colors.text,
                  fontFamily: sportsTheme.typography.header.fontFamily
                }}>
                  Top Locations
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {locations.slice(0, 5).map((loc, idx) => (
                  <div key={loc.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem',
                    backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
                    borderRadius: '4px'
                  }}>
                    <div>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: colors.text
                      }}>
                        {loc.name}
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: colors.textMuted
                      }}>
                        {loc.scene_count || loc.actual_scene_count || 0} scenes
                      </div>
                    </div>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: 700,
                      color: sportsTheme.colors.primary.red,
                      fontFamily: sportsTheme.typography.stats.fontFamily
                    }}>
                      #{idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </section>

        {/* Project Description */}
        {project?.description && (
          <div style={{
            backgroundColor: colors.cardBg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)'
          }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              color: colors.textMuted,
              marginBottom: '0.75rem',
              fontFamily: sportsTheme.typography.header.fontFamily
            }}>
              Description
            </div>
            <p style={{
              margin: 0,
              color: colors.text,
              fontSize: '14px',
              lineHeight: '1.6'
            }}>
              {project.description}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Stats;
