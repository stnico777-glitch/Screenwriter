import React, { useState, useEffect, useCallback } from 'react';
import { getSynopsis, createOrUpdateSynopsis, Synopsis } from '../services/synopsisService';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';
import { useToast } from '../utils/toast';

interface SynopsisViewProps {
  projectId: number;
  theme?: 'light' | 'dark';
}

const SynopsisView: React.FC<SynopsisViewProps> = ({ projectId, theme = 'light' }) => {
  const { toast } = useToast();
  const colors = getSportsThemeColors(theme);
  const [synopsis, setSynopsis] = useState<Synopsis | null>(null);
  const [logline, setLogline] = useState('');
  const [fullSynopsis, setFullSynopsis] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSynopsis = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSynopsis(projectId);
      if (data) {
        setSynopsis(data);
        setLogline(data.logline || '');
        setFullSynopsis(data.full_synopsis || '');
      }
    } catch (error) {
      console.error('Failed to load synopsis:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadSynopsis();
  }, [loadSynopsis]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await createOrUpdateSynopsis(projectId, {
        logline: logline.trim() || undefined,
        full_synopsis: fullSynopsis.trim() || undefined
      });
      setSynopsis(saved);
      toast('Synopsis saved successfully!', 'success');
    } catch (error) {
      console.error('Failed to save synopsis:', error);
      toast('Failed to save synopsis', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted }}>Loading...</div>;
  }

  return (
    <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', backgroundColor: colors.bg }}>
      <h2 style={{ 
        marginTop: 0, 
        marginBottom: '1.5rem',
        fontFamily: sportsTheme.typography.header.fontFamily,
        fontSize: '24px',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '-0.5px',
        color: colors.text
      }}>Synopsis</h2>

      <div style={{ marginBottom: '2rem' }}>
        <label style={{ 
          display: 'block', 
          marginBottom: '0.5rem', 
          fontWeight: 700, 
          fontSize: '14px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: colors.text,
          fontFamily: sportsTheme.typography.header.fontFamily
        }}>
          Logline
        </label>
        <p style={{ margin: '0 0 0.5rem 0', color: colors.textMuted, fontSize: '13px' }}>
          A one-sentence summary of your screenplay (25-50 words)
        </p>
        <textarea
          value={logline}
          onChange={(e) => setLogline(e.target.value)}
          placeholder="A [protagonist] must [goal] or [stakes]..."
          style={{
            width: '100%',
            padding: '1rem',
            border: `1px solid ${colors.border}`,
            borderRadius: '4px',
            fontSize: '14px',
            minHeight: '80px',
            fontFamily: sportsTheme.typography.body.fontFamily,
            backgroundColor: colors.cardBg,
            color: colors.text
          }}
        />
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label style={{ 
          display: 'block', 
          marginBottom: '0.5rem', 
          fontWeight: 700, 
          fontSize: '14px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          color: colors.text,
          fontFamily: sportsTheme.typography.header.fontFamily
        }}>
          Full Synopsis
        </label>
        <p style={{ margin: '0 0 0.5rem 0', color: colors.textMuted, fontSize: '13px' }}>
          A detailed summary of your screenplay (1-3 pages)
        </p>
        <textarea
          value={fullSynopsis}
          onChange={(e) => setFullSynopsis(e.target.value)}
          placeholder="Write a detailed synopsis of your screenplay here..."
          style={{
            width: '100%',
            padding: '1rem',
            border: `1px solid ${colors.border}`,
            borderRadius: '4px',
            fontSize: '14px',
            minHeight: '400px',
            fontFamily: sportsTheme.typography.body.fontFamily,
            lineHeight: '1.6',
            backgroundColor: colors.cardBg,
            color: colors.text
          }}
        />
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: '0.75rem 2rem',
          backgroundColor: saving ? 'transparent' : 'transparent',
          color: saving ? colors.textMuted : colors.text,
          border: `1px solid ${saving ? colors.textMuted : colors.border}`,
          borderRadius: '4px',
          cursor: saving ? 'not-allowed' : 'pointer',
          fontSize: '12px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          fontFamily: sportsTheme.typography.header.fontFamily,
          transition: 'all 0.2s ease'
        }}
        onMouseEnter={(e) => {
          if (!saving) {
            e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
            e.currentTarget.style.color = sportsTheme.colors.primary.red;
          }
        }}
        onMouseLeave={(e) => {
          if (!saving) {
            e.currentTarget.style.borderColor = colors.border;
            e.currentTarget.style.color = colors.text;
          }
        }}
      >
        {saving ? 'Saving...' : 'Save Synopsis'}
      </button>

      {synopsis && (synopsis.logline || synopsis.full_synopsis) && (
        <div style={{
          marginTop: '2rem',
          padding: '1.5rem',
          backgroundColor: colors.cardBg,
          borderRadius: '4px',
          border: `1px solid ${colors.border}`
        }}>
          <h3 style={{ 
            marginTop: 0,
            fontFamily: sportsTheme.typography.header.fontFamily,
            fontSize: '16px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '-0.5px',
            color: colors.text
          }}>Last Saved</h3>
          {synopsis.updated_at && (
            <p style={{ color: colors.textMuted, fontSize: '13px', marginBottom: '1rem' }}>
              Updated: {new Date(synopsis.updated_at).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default SynopsisView;
