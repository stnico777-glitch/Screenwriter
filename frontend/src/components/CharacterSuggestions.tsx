import React, { useEffect, useRef } from 'react';
import { getSportsThemeColors } from '../utils/sportsTheme';

interface CharacterSuggestionsProps {
  characters: string[];
  filter: string;
  position: { top: number; left: number } | null;
  selectedIndex: number;
  onSelect: (name: string) => void;
  onDismiss: () => void;
  theme?: 'light' | 'dark';
}

/**
 * Dropdown for character name suggestions (CHARACTER elements and ACTION lines).
 * Per client spec: suggest introduced characters, support shortened names.
 */
const CharacterSuggestions: React.FC<CharacterSuggestionsProps> = ({
  characters,
  filter,
  position,
  selectedIndex,
  onSelect,
  onDismiss,
  theme = 'light'
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const colors = getSportsThemeColors(theme);
  const isDark = theme === 'dark';

  const filtered = characters.filter(c =>
    c.toLowerCase().startsWith(filter.toLowerCase())
  ).slice(0, 8);

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      const item = listRef.current.children[selectedIndex] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (!position || filtered.length === 0) return null;

  return (
    <div
      ref={listRef}
      data-character-suggestions
      style={{
        position: 'fixed',
        top: position.top + 20,
        left: position.left,
        minWidth: '140px',
        maxHeight: '200px',
        overflowY: 'auto',
        backgroundColor: isDark ? '#2a2a2a' : '#ffffff',
        border: `1px solid ${colors.border}`,
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: 10000,
        fontFamily: 'Courier, "Courier New", monospace',
        fontSize: '12px',
        padding: '4px 0'
      }}
    >
      {filtered.map((name, idx) => (
        <div
          key={name}
          role="option"
          aria-selected={idx === selectedIndex}
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(name);
          }}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            backgroundColor: idx === selectedIndex ? (isDark ? '#444' : '#e8e8e8') : 'transparent',
            color: colors.text,
            fontWeight: idx === selectedIndex ? 600 : 400
          }}
          onMouseEnter={() => {}}
        >
          {name}
        </div>
      ))}
    </div>
  );
};

export default CharacterSuggestions;
