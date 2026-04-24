import React from 'react';
import { FaFire } from 'react-icons/fa';
import { getSportsThemeColors } from '../utils/sportsTheme';
import { isStreakAtRisk } from '../utils/streakTracking';

interface StreakReminderBannerProps {
  projectId: number;
  theme?: 'light' | 'dark';
  onDismiss?: () => void;
}

/**
 * Shows when user's writing streak is at risk (wrote yesterday, not today).
 * Per client spec: "Maybe four hours before whatever time" - we show when streak would break.
 */
const StreakReminderBanner: React.FC<StreakReminderBannerProps> = ({
  projectId,
  theme = 'light',
  onDismiss
}) => {
  const [atRisk, setAtRisk] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const colors = getSportsThemeColors(theme);

  React.useEffect(() => {
    if (!projectId) return;
    setAtRisk(isStreakAtRisk(projectId));
  }, [projectId]);

  if (!atRisk || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        padding: '0.75rem 1rem',
        backgroundColor: theme === 'dark' ? '#3d2a1a' : '#fff8e6',
        borderBottom: `2px solid #f59e0b`,
        color: theme === 'dark' ? '#fcd34d' : '#92400e',
        fontFamily: "'Roboto', sans-serif",
        fontSize: '14px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
        <FaFire style={{ fontSize: '20px', flexShrink: 0 }} />
        <span>
          <strong>Don't break your streak!</strong> You wrote yesterday — write today to keep it going.
        </span>
      </div>
      {onDismiss && (
        <button
          onClick={handleDismiss}
          style={{
            padding: '0.25rem 0.75rem',
            backgroundColor: 'transparent',
            border: `1px solid ${colors.border}`,
            borderRadius: '4px',
            color: colors.text,
            cursor: 'pointer',
            fontSize: '12px'
          }}
        >
          Dismiss
        </button>
      )}
    </div>
  );
};

export default StreakReminderBanner;
