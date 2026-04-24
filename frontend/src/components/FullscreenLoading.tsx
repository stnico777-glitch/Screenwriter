import React from 'react';

interface FullscreenLoadingProps {
  theme?: 'light' | 'dark';
  text?: string;
}

const FullscreenLoading: React.FC<FullscreenLoadingProps> = ({
  theme = 'light',
  text = 'Loading...',
}) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      width: '100vw',
      height: '100vh',
      backgroundColor: theme === 'dark' ? '#1a1a1a' : '#f5f5f5',
      zIndex: 1200,
    }}
  >
    <div
      style={{
        fontSize: '14pt',
        color: theme === 'dark' ? '#e0e0e0' : '#666',
        fontFamily: 'Courier, monospace',
      }}
    >
      {text}
    </div>
  </div>
);

export default FullscreenLoading;
