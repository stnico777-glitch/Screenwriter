import React, { useState, useEffect, useCallback } from 'react';
import {
  getCharacterBreakdown,
  getLocationBreakdown,
  getOtherBreakdown,
  CharacterBreakdown,
  LocationBreakdown,
  OtherBreakdown
} from '../services/breakdownService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface BreakdownViewProps {
  projectId: number;
  theme?: 'light' | 'dark';
}

const BreakdownView: React.FC<BreakdownViewProps> = ({ projectId, theme = 'light' }) => {
  const colors = getSportsThemeColors(theme);
  const [activeTab, setActiveTab] = useState<'characters' | 'locations' | 'other'>('characters');
  const [characters, setCharacters] = useState<CharacterBreakdown[]>([]);
  const [locations, setLocations] = useState<LocationBreakdown[]>([]);
  const [other, setOther] = useState<OtherBreakdown | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'characters') {
        const data = await getCharacterBreakdown(projectId);
        setCharacters(data);
      } else if (activeTab === 'locations') {
        const data = await getLocationBreakdown(projectId);
        setLocations(data);
      } else {
        const data = await getOtherBreakdown(projectId);
        setOther(data);
      }
    } catch (error) {
      console.error('Failed to load breakdown:', error);
    } finally {
      setLoading(false);
    }
  }, [activeTab, projectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: colors.bg }}>
      <div style={{
        display: 'flex',
        borderBottom: `1px solid ${colors.border}`,
        backgroundColor: colors.cardBg
      }}>
        <button
          onClick={() => setActiveTab('characters')}
          style={{
            padding: '1rem 2rem',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'characters' ? `2px solid ${sportsTheme.colors.primary.red}` : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: activeTab === 'characters' ? 700 : 500,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            color: activeTab === 'characters' ? sportsTheme.colors.primary.red : colors.textMuted,
            fontFamily: sportsTheme.typography.header.fontFamily,
            transition: 'all 0.2s ease'
          }}
        >
          Characters
        </button>
        <button
          onClick={() => setActiveTab('locations')}
          style={{
            padding: '1rem 2rem',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'locations' ? `2px solid ${sportsTheme.colors.primary.red}` : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: activeTab === 'locations' ? 700 : 500,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            color: activeTab === 'locations' ? sportsTheme.colors.primary.red : colors.textMuted,
            fontFamily: sportsTheme.typography.header.fontFamily,
            transition: 'all 0.2s ease'
          }}
        >
          Locations
        </button>
        <button
          onClick={() => setActiveTab('other')}
          style={{
            padding: '1rem 2rem',
            backgroundColor: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'other' ? `2px solid ${sportsTheme.colors.primary.red}` : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: activeTab === 'other' ? 700 : 500,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            color: activeTab === 'other' ? sportsTheme.colors.primary.red : colors.textMuted,
            fontFamily: sportsTheme.typography.header.fontFamily,
            transition: 'all 0.2s ease'
          }}
        >
          Other
        </button>
      </div>

      <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', backgroundColor: colors.bg }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: colors.textMuted }}>Loading...</div>
        ) : (
          <>
            {activeTab === 'characters' && (
              <div>
                <h2 style={{ 
                  marginTop: 0, 
                  marginBottom: '1.5rem',
                  fontFamily: sportsTheme.typography.header.fontFamily,
                  fontSize: '20px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.5px',
                  color: colors.text
                }}>Character Breakdown</h2>
                {characters.length > 0 ? (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {characters.map((character) => (
                      <div
                        key={character.id}
                        style={{
                          padding: '1.25rem',
                          border: `1px solid ${colors.border}`,
                          borderRadius: '4px',
                          backgroundColor: colors.cardBg
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ 
                              margin: 0, 
                              fontSize: '16px', 
                              fontWeight: 700,
                              color: colors.text,
                              fontFamily: sportsTheme.typography.header.fontFamily
                            }}>{character.name}</h3>
                            {character.description && (
                              <p style={{ margin: '0.5rem 0', color: colors.textMuted, fontSize: '14px' }}>{character.description}</p>
                            )}
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ 
                              fontSize: '14px', 
                              fontWeight: 700, 
                              color: sportsTheme.colors.primary.red,
                              fontFamily: sportsTheme.typography.stats.fontFamily
                            }}>
                              {character.dialogue_count || character.line_count} lines
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: colors.textMuted, padding: '2rem', fontSize: '14px' }}>
                    No characters found. Add character elements in your screenplay.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'locations' && (
              <div>
                <h2 style={{ 
                  marginTop: 0, 
                  marginBottom: '1.5rem',
                  fontFamily: sportsTheme.typography.header.fontFamily,
                  fontSize: '20px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.5px',
                  color: colors.text
                }}>Location Breakdown</h2>
                {locations.length > 0 ? (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {locations.map((location) => (
                      <div
                        key={location.id}
                        style={{
                          padding: '1.25rem',
                          border: `1px solid ${colors.border}`,
                          borderRadius: '4px',
                          backgroundColor: colors.cardBg
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <h3 style={{ 
                              margin: 0, 
                              fontSize: '16px', 
                              fontWeight: 700,
                              color: colors.text,
                              fontFamily: sportsTheme.typography.header.fontFamily
                            }}>{location.name}</h3>
                            {location.description && (
                              <p style={{ margin: '0.5rem 0', color: colors.textMuted, fontSize: '14px' }}>{location.description}</p>
                            )}
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ 
                              fontSize: '14px', 
                              fontWeight: 700, 
                              color: sportsTheme.colors.primary.red,
                              fontFamily: sportsTheme.typography.stats.fontFamily
                            }}>
                              {location.scene_count || location.actual_scene_count} scenes
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: colors.textMuted, padding: '2rem', fontSize: '14px' }}>
                    No locations found. Add scene headings with locations in your screenplay.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'other' && other && (
              <div>
                <h2 style={{ 
                  marginTop: 0, 
                  marginBottom: '1.5rem',
                  fontFamily: sportsTheme.typography.header.fontFamily,
                  fontSize: '20px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.5px',
                  color: colors.text
                }}>Other Breakdown</h2>
                <div style={{ display: 'grid', gap: '2rem' }}>
                  {other.intro_types.length > 0 && (
                    <div>
                      <h3 style={{ 
                        marginBottom: '1rem',
                        fontFamily: sportsTheme.typography.header.fontFamily,
                        fontSize: '16px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: colors.text
                      }}>Scene Types</h3>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {other.intro_types.map((item, idx) => (
                          <div key={idx} style={{ 
                            padding: '0.75rem', 
                            backgroundColor: colors.cardBg, 
                            border: `1px solid ${colors.border}`,
                            borderRadius: '4px',
                            color: colors.text,
                            fontSize: '14px'
                          }}>
                            <strong style={{ color: sportsTheme.colors.primary.red }}>{item.intro_type}:</strong> {item.count}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {other.time_types.length > 0 && (
                    <div>
                      <h3 style={{ 
                        marginBottom: '1rem',
                        fontFamily: sportsTheme.typography.header.fontFamily,
                        fontSize: '16px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: colors.text
                      }}>Time of Day</h3>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {other.time_types.map((item, idx) => (
                          <div key={idx} style={{ 
                            padding: '0.75rem', 
                            backgroundColor: colors.cardBg, 
                            border: `1px solid ${colors.border}`,
                            borderRadius: '4px',
                            color: colors.text,
                            fontSize: '14px'
                          }}>
                            <strong style={{ color: sportsTheme.colors.primary.red }}>{item.time_type}:</strong> {item.count}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {other.transitions.length > 0 && (
                    <div>
                      <h3 style={{ 
                        marginBottom: '1rem',
                        fontFamily: sportsTheme.typography.header.fontFamily,
                        fontSize: '16px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: colors.text
                      }}>Transitions</h3>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {other.transitions.map((item, idx) => (
                          <div key={idx} style={{ 
                            padding: '0.75rem', 
                            backgroundColor: colors.cardBg, 
                            border: `1px solid ${colors.border}`,
                            borderRadius: '4px',
                            color: colors.text,
                            fontSize: '14px'
                          }}>
                            <strong style={{ color: sportsTheme.colors.primary.red }}>{item.transition}:</strong> {item.count}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {other.extensions.length > 0 && (
                    <div>
                      <h3 style={{ 
                        marginBottom: '1rem',
                        fontFamily: sportsTheme.typography.header.fontFamily,
                        fontSize: '16px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: colors.text
                      }}>Character Extensions</h3>
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {other.extensions.map((item, idx) => (
                          <div key={idx} style={{ 
                            padding: '0.75rem', 
                            backgroundColor: colors.cardBg, 
                            border: `1px solid ${colors.border}`,
                            borderRadius: '4px',
                            color: colors.text,
                            fontSize: '14px'
                          }}>
                            <strong style={{ color: sportsTheme.colors.primary.red }}>{item.extension}:</strong> {item.count}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {other.intro_types.length === 0 && other.time_types.length === 0 && 
                   other.transitions.length === 0 && other.extensions.length === 0 && (
                    <div style={{ textAlign: 'center', color: colors.textMuted, padding: '2rem', fontSize: '14px' }}>
                      No breakdown data available yet.
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BreakdownView;
