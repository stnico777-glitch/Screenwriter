import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FaSearch, 
  FaBars, 
  FaTimes,
  FaEdit,
  FaChartBar,
  FaFolder,
  FaMoon,
  FaSun,
  FaDownload
} from 'react-icons/fa';
import { sportsTheme } from '../utils/sportsTheme';

interface TopNavigationBarProps {
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onExportPDF?: () => void;
  onExportFDX?: () => void;
  guestMode?: boolean;
  isEditor?: boolean;
  projectId?: string | number;
  timerEnabled?: boolean;
  timeRemaining?: number;
  timerRunning?: boolean;
  timerColor?: string;
}

const TopNavigationBar: React.FC<TopNavigationBarProps> = ({
  theme,
  onThemeToggle,
  activeTab,
  onTabChange,
  onExportPDF,
  onExportFDX,
  guestMode = false,
  isEditor = false,
  projectId,
  timerEnabled = false,
  timeRemaining = 0,
  timerRunning = false,
  timerColor = '#FF0000'
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navItems = [
    { id: 'editor', label: 'EDITOR', icon: FaEdit, path: null, requiresEditor: true },
    { id: 'stats', label: 'STATS', icon: FaChartBar, path: projectId ? `/stats/${projectId}` : '/stats', requiresEditor: false },
    { id: 'projects', label: 'PROJECTS', icon: FaFolder, path: '/projects', requiresEditor: false },
  ];

  const handleNavClick = (item: typeof navItems[0]) => {
    if (item.path) {
      navigate(item.path);
    } else if (item.id === 'editor' && onTabChange) {
      onTabChange('editor');
    }
    setMobileMenuOpen(false);
  };

  const isActive = (item: typeof navItems[0]): boolean => {
    if (item.path) {
      if (item.id === 'stats' && projectId) {
        return location.pathname === `/stats/${projectId}`;
      }
      return location.pathname === item.path || location.pathname.startsWith(item.path + '/');
    }
    if (item.id === 'editor') {
      return isEditor && activeTab === 'editor';
    }
    return false;
  };

  return (
    <>
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '56px',
        backgroundColor: '#000000',
        borderBottom: `2px solid ${sportsTheme.colors.primary.red}`,
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center',
        padding: '0 1.5rem',
        zIndex: 100,
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
      }}>
        {/* Left: Logo and Search */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '2rem'
        }}>
          {/* Logo */}
          <div
            onClick={() => navigate('/projects')}
            style={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              userSelect: 'none'
            }}
          >
            <span style={{
              fontFamily: sportsTheme.typography.header.fontFamily,
              fontSize: '20px',
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: '-0.5px',
              textTransform: 'uppercase'
            }}>
              Screenwriter
            </span>
          </div>

          {/* Search Icon (Desktop) */}
          {!searchOpen && (
            <button
              onClick={() => setSearchOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#FFFFFF',
                cursor: 'pointer',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                fontSize: '16px',
                opacity: 0.7,
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
            >
              <FaSearch />
            </button>
          )}

          {/* Search Input (Desktop) */}
          {searchOpen && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#1A1A1A',
              padding: '0.5rem 1rem',
              borderRadius: '4px',
              minWidth: '300px'
            }}>
              <FaSearch style={{ color: '#666', fontSize: '14px' }} />
              <input
                type="text"
                placeholder="Search..."
                autoFocus
                style={{
                  background: 'none',
                  border: 'none',
                  outline: 'none',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontFamily: sportsTheme.typography.body.fontFamily,
                  flex: 1
                }}
                onBlur={() => setSearchOpen(false)}
              />
              <button
                onClick={() => setSearchOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#666',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
              >
                <FaTimes style={{ fontSize: '12px' }} />
              </button>
            </div>
          )}
        </div>

        {/* Center: Navigation Links (Desktop) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0',
          justifyContent: 'center'
        }}>
          {navItems
            .filter(item => !item.requiresEditor || isEditor)
            .map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: active ? '#FFFFFF' : '#AAAAAA',
                    cursor: 'pointer',
                    padding: '0.75rem 1.5rem',
                    fontSize: '13px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    fontFamily: sportsTheme.typography.header.fontFamily,
                    borderBottom: active ? `3px solid ${sportsTheme.colors.primary.red}` : '3px solid transparent',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.color = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.color = '#AAAAAA';
                  }}
                >
                  <Icon style={{ fontSize: '14px' }} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </div>

        {/* Right: Actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          justifyContent: 'flex-end'
        }}>
          {/* Shot Clock Timer */}
          {timerEnabled && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              padding: '0.25rem 0.75rem',
              backgroundColor: '#000000',
              border: `2px solid ${timerRunning ? timerColor : '#333333'}`,
              borderRadius: '4px',
              fontFamily: "'Orbitron', 'Courier New', monospace",
              fontWeight: 700,
              fontSize: '18px',
              letterSpacing: '2px',
              color: timerRunning ? timerColor : '#FFFFFF',
              width: '110px',
              minWidth: '110px',
              maxWidth: '110px',
              justifyContent: 'center',
              transition: 'all 0.3s ease',
              boxShadow: timerRunning 
                ? `0 0 8px rgba(${timerRgbString}, 0.6), inset 0 0 10px rgba(${timerRgbString}, 0.08)` 
                : 'inset 0 0 6px rgba(255, 255, 255, 0.03)',
              textShadow: timerRunning 
                ? `0 0 4px rgba(${timerRgbString}, 0.8), 0 0 8px rgba(${timerRgbString}, 0.4)` 
                : '0 0 2px rgba(255, 255, 255, 0.3)',
              lineHeight: '1.2',
              boxSizing: 'border-box'
            }}>
              <span style={{ 
                display: 'inline-block',
                width: '95px',
                textAlign: 'center'
              }}>
                {Math.floor(timeRemaining / 60).toString().padStart(2, '0')}:
                {(timeRemaining % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}

          {/* Export buttons (Editor only) */}
          {isEditor && (
            <>
              {onExportPDF && (
                <button
                  onClick={onExportPDF}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    padding: '0.5rem',
                    fontSize: '16px',
                    opacity: 0.7,
                    transition: 'opacity 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
                  title="Export PDF"
                >
                  <FaDownload />
                </button>
              )}
            </>
          )}

          {/* Theme Toggle */}
          <button
            onClick={onThemeToggle}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '0.5rem',
              fontSize: '16px',
              opacity: 0.7,
              transition: 'opacity 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
            title="Toggle Theme"
          >
            {theme === 'dark' ? <FaSun /> : <FaMoon />}
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              padding: '0.5rem',
              fontSize: '18px',
              display: 'none' // Hidden on desktop, shown on mobile via media query
            }}
            className="mobile-menu-button"
          >
            {mobileMenuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            top: '56px',
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 999
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#1A1A1A',
              borderBottom: `2px solid ${sportsTheme.colors.primary.red}`,
              padding: '1rem'
            }}
          >
            {navItems
              .filter(item => !item.requiresEditor || isEditor)
              .map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item)}
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      color: active ? '#FFFFFF' : '#AAAAAA',
                      cursor: 'pointer',
                      padding: '1rem',
                      fontSize: '14px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      borderLeft: active ? `4px solid ${sportsTheme.colors.primary.red}` : '4px solid transparent'
                    }}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Spacer for fixed navbar - removed, using absolute positioning instead */}
    </>
  );
};

export default TopNavigationBar;

