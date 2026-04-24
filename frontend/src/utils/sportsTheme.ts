// Sports Theme Configuration
// Inspired by NHL.com and sports websites

export interface SportsTheme {
  colors: {
    primary: {
      black: string;
      white: string;
      red: string;
      blue: string;
      gold: string;
    };
    background: {
      light: string;
      dark: string;
      cardLight: string;
      cardDark: string;
    };
    status: {
      success: string;
      active: string;
      warning: string;
      info: string;
    };
  };
  typography: {
    header: {
      fontFamily: string;
      fontWeight: number;
      letterSpacing: string;
    };
    body: {
      fontFamily: string;
      fontWeight: number;
    };
    stats: {
      fontFamily: string;
    };
    screenplay: {
      fontFamily: string;
    };
  };
}

export const sportsTheme: SportsTheme = {
  colors: {
    primary: {
      black: '#000000',
      white: '#FFFFFF',
      red: '#C8102E',
      blue: '#003E7E',
      gold: '#FFB81C',
    },
    background: {
      light: '#F5F5F5',
      dark: '#1A1A1A',
      cardLight: '#FFFFFF',
      cardDark: '#2A2A2A',
    },
    status: {
      success: '#28A745',
      active: '#DC3545',
      warning: '#FFC107',
      info: '#17A2B8',
    },
  },
  typography: {
    header: {
      fontFamily: "'Oswald', 'Impact', 'Arial Black', sans-serif",
      fontWeight: 700,
      letterSpacing: '-0.5px',
    },
    body: {
      fontFamily: "'Inter', 'Roboto', -apple-system, sans-serif",
      fontWeight: 400,
    },
    stats: {
      fontFamily: "'Roboto Mono', 'Courier New', monospace",
    },
    screenplay: {
      fontFamily: "'Courier New', Courier, monospace",
    },
  },
};

export const getSportsThemeColors = (theme: 'light' | 'dark') => {
  const isDark = theme === 'dark';
  return {
    bg: isDark ? sportsTheme.colors.background.dark : sportsTheme.colors.background.light,
    cardBg: isDark ? sportsTheme.colors.background.cardDark : sportsTheme.colors.background.cardLight,
    text: isDark ? sportsTheme.colors.primary.white : sportsTheme.colors.primary.black,
    textMuted: isDark ? '#AAAAAA' : '#666666',
    border: isDark ? '#444444' : '#E0E0E0',
    hover: isDark ? '#333333' : '#F0F0F0',
    active: sportsTheme.colors.primary.red,
    success: sportsTheme.colors.status.success,
    warning: sportsTheme.colors.status.warning,
    info: sportsTheme.colors.status.info,
  };
};

