import React from 'react';
import { 
  FaEdit, 
  FaStickyNote, 
  FaProjectDiagram, 
  FaFileAlt, 
  FaChartBar, 
  FaTags, 
  FaStickyNote as FaNote,
  FaImages,
  FaDownload,
  FaMoon,
  FaSun,
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';
import { getSportsThemeColors, sportsTheme } from '../utils/sportsTheme';

interface SidebarNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onExportPDF?: () => void;
  onExportFDX: () => void;
  guestMode: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const SidebarNavigation: React.FC<SidebarNavigationProps> = ({
  activeTab,
  onTabChange,
  theme,
  onThemeToggle,
  onExportPDF,
  onExportFDX,
  guestMode,
  collapsed = false,
  onToggleCollapse
}) => {
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';
  const bgColor = isDark ? '#1A1A1A' : '#FFFFFF';
  const borderColor = isDark ? sportsTheme.colors.primary.red : '#E0E0E0';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const textMuted = isDark ? colors.textMuted : '#666666';
  const hoverBg = isDark ? '#2A2A2A' : '#F5F5F5';

  const menuGroups = [
    {
      title: 'Writing',
      items: [
        { id: 'editor', label: 'Editor', icon: FaEdit, color: '#007bff' }
      ]
    },
    {
      title: 'Planning',
      items: [
        { id: 'index-cards', label: 'Index Cards', icon: FaStickyNote, color: '#28a745' },
        { id: 'beat-board', label: 'Beat Board', icon: FaProjectDiagram, color: '#17a2b8' },
        { id: 'synopsis', label: 'Synopsis', icon: FaFileAlt, color: '#6f42c1' }
      ]
    },
    {
      title: 'Analysis',
      items: [
        { id: 'breakdown', label: 'Breakdown', icon: FaChartBar, color: '#fd7e14' },
        { id: 'production', label: 'Production Tags', icon: FaTags, color: '#dc3545' }
      ]
    },
    {
      title: 'Collaboration',
      items: [
        { id: 'notes', label: 'Notes', icon: FaNote, color: '#ffc107' },
        { id: 'storyboard', label: 'Storyboard', icon: FaImages, color: '#20c997' }
      ]
    }
  ];

  return (
    <div style={{ position: 'relative', height: '100vh' }}>
      <div style={{
        width: collapsed ? '0' : '220px',
        height: 'calc(100vh - 56px)',
        backgroundColor: bgColor,
        borderRight: collapsed ? 'none' : `1px solid ${borderColor}`,
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        left: 0,
        top: '56px',
        zIndex: 999,
        boxShadow: collapsed ? 'none' : (isDark ? '2px 0 8px rgba(0,0,0,0.3)' : '1px 0 4px rgba(0,0,0,0.05)'),
        transition: 'width 0.3s ease, border 0.3s ease, box-shadow 0.3s ease',
        overflow: 'hidden'
      }}>
        {!collapsed && (
          <>
            {/* Header */}
            <div style={{
              padding: '1.25rem 1rem',
              borderBottom: `1px solid ${borderColor}`,
              display: 'flex',
              alignItems: 'center',
              backgroundColor: bgColor
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ 
                  fontSize: '14px', 
                  fontWeight: 700, 
                  color: textColor,
                  lineHeight: '1.2',
                  fontFamily: sportsTheme.typography.header.fontFamily,
                  textTransform: 'uppercase',
                  letterSpacing: '-0.5px'
                }}>
                  Screenwriter
                </div>
                {guestMode && (
                  <div style={{ 
                    fontSize: '9px', 
                    color: isDark ? sportsTheme.colors.primary.gold : '#856404',
                    marginTop: '4px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    GUEST
                  </div>
                )}
              </div>
            </div>

            {/* Navigation Groups */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 0' }}>
        {menuGroups.map((group, groupIndex) => (
          <div key={groupIndex} style={{ marginBottom: '1.5rem' }}>
            <div style={{
              padding: '0.5rem 1rem',
              fontSize: '9px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: textMuted,
              marginBottom: '0.5rem',
              fontFamily: sportsTheme.typography.header.fontFamily
            }}>
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.875rem',
                    backgroundColor: 'transparent',
                    color: isActive ? textColor : textMuted,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: isActive ? 700 : 500,
                    textAlign: 'left',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                    fontFamily: sportsTheme.typography.header.fontFamily
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = hoverBg;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  {isActive && (
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: '4px',
                      backgroundColor: sportsTheme.colors.primary.red
                    }} />
                  )}
                  {<Icon style={{ 
                    fontSize: '14px',
                    color: isActive ? sportsTheme.colors.primary.red : textMuted,
                    flexShrink: 0
                  }} /> as any}
                  <span style={{ flex: 1 }}>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

            {/* Footer Actions */}
            <div style={{
              borderTop: `1px solid ${borderColor}`,
              padding: '1rem',
              backgroundColor: bgColor,
              flexShrink: 0
            }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.5rem',
          marginBottom: '0.75rem'
        }}>
          <button
            onClick={onExportPDF || (() => {})}
            style={{
              padding: '0.625rem',
              backgroundColor: 'transparent',
              border: `1px solid ${textMuted}`,
              borderRadius: '4px',
              color: textColor,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              transition: 'all 0.2s ease',
              opacity: 0.7
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '1';
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              e.currentTarget.style.color = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '0.7';
              e.currentTarget.style.borderColor = textMuted;
              e.currentTarget.style.color = textColor;
            }}
            title="Export PDF"
          >
            {<FaDownload /> as any}
          </button>
          <button
            onClick={onThemeToggle}
            style={{
              padding: '0.625rem',
              backgroundColor: 'transparent',
              border: `1px solid ${textMuted}`,
              borderRadius: '4px',
              color: textColor,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '14px',
              transition: 'all 0.2s ease',
              opacity: 0.7
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '1';
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              e.currentTarget.style.color = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '0.7';
              e.currentTarget.style.borderColor = textMuted;
              e.currentTarget.style.color = textColor;
            }}
            title="Toggle Theme"
          >
            {(isDark ? <FaSun /> : <FaMoon />) as any}
          </button>
        </div>
        {onExportFDX && (
          <button
            onClick={onExportFDX}
            style={{
              width: '100%',
              padding: '0.625rem',
              backgroundColor: 'transparent',
              border: `1px solid ${textMuted}`,
              borderRadius: '4px',
              color: textColor,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontSize: '11px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '0.75rem',
              transition: 'all 0.2s ease',
              opacity: 0.7,
              fontFamily: sportsTheme.typography.header.fontFamily
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '1';
              e.currentTarget.style.borderColor = sportsTheme.colors.primary.red;
              e.currentTarget.style.color = sportsTheme.colors.primary.red;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '0.7';
              e.currentTarget.style.borderColor = textMuted;
              e.currentTarget.style.color = textColor;
            }}
            title="Export FDX"
          >
            {<FaDownload /> as any}
            <span>FDX</span>
          </button>
        )}
        {/* Empty space where focus mode button was */}
        <div style={{
          width: '100%',
          height: '3rem',
          marginBottom: '0.75rem'
        }} />
            </div>
          </>
        )}
      </div>
      
      {/* Collapse/Expand Button */}
      {onToggleCollapse && (
        <button
          onClick={onToggleCollapse}
          style={{
            position: 'fixed',
            top: '80px',
            left: collapsed ? '0' : '220px',
            zIndex: 1001,
            width: '24px',
            height: '40px',
            borderRadius: collapsed ? '0 6px 6px 0' : '0 6px 6px 0',
            border: 'none',
            borderLeft: collapsed ? `2px solid ${sportsTheme.colors.primary.red}` : 'none',
            backgroundColor: sportsTheme.colors.primary.red,
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s ease',
            boxShadow: '0 2px 8px rgba(200, 16, 46, 0.3)',
            transform: collapsed ? 'translateX(0)' : 'translateX(-12px)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.width = '28px';
            e.currentTarget.style.height = '44px';
            e.currentTarget.style.backgroundColor = '#B00E23';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(200, 16, 46, 0.4)';
            if (!collapsed) {
              e.currentTarget.style.transform = 'translateX(-14px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.width = '24px';
            e.currentTarget.style.height = '40px';
            e.currentTarget.style.backgroundColor = sportsTheme.colors.primary.red;
            e.currentTarget.style.boxShadow = '0 2px 8px rgba(200, 16, 46, 0.3)';
            if (!collapsed) {
              e.currentTarget.style.transform = 'translateX(-12px)';
            }
          }}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <FaChevronRight style={{ fontSize: '12px' }} /> : <FaChevronLeft style={{ fontSize: '12px' }} />}
        </button>
      )}
    </div>
  );
};

export default SidebarNavigation;

