/**
 * Design Tokens - Precifica
 * Sistema de design distinto para o app de precificação
 * Baseado nas práticas de frontend-design e dataviz
 */

// ============================================
// CORES - Paleta distinta (não-Saas padrão)
// ============================================

// Base surfaces
export const surfaces = {
  light: {
    bg: '#FAFAF9',           // Stone 50 - warm neutral
    bgElevated: '#FFFFFF',   // White
    border: '#E7E5E4',       // Stone 200
    borderStrong: '#D6D3D1', // Stone 300
  },
  dark: {
    bg: '#1C1917',           // Stone 950
    bgElevated: '#292524',   // Stone 900
    border: '#44403C',       // Stone 700
    borderStrong: '#57534E', // Stone 600
  },
};

// Brand palette - Teal/Amber (distinct from SaaS blue/purple)
export const brand = {
  primary: {
    50: '#F0FDFA',
    100: '#CCFBF1',
    200: '#99F6E4',
    300: '#5EEAD4',
    400: '#2DD4BF',
    500: '#14B8A6',  // Teal 500 - MAIN BRAND
    600: '#0D9488',
    700: '#0F766E',
    800: '#115E59',
    900: '#134E4A',
  },
  accent: {
    50: '#FFFCED',
    100: '#FFF9C4',
    200: '#FFF08A',
    300: '#FDE047',
    400: '#FACC15',  // Amber 400 - ACCENT
    500: '#EAB308',
    600: '#CA8A04',
    700: '#A16207',
    800: '#854D0E',
    900: '#713F12',
  },
};

// Semantic colors (status) - never used for data series
export const status = {
  good: {
    light: '#059669',   // Emerald 600
    dark: '#34D399',    // Emerald 400
    bgLight: '#ECFDF5',
    bgDark: '#064E3B',
  },
  warning: {
    light: '#D97706',   // Amber 600
    dark: '#FBBF24',    // Amber 400
    bgLight: '#FFFCED',
    bgDark: '#78350F',
  },
  serious: {
    light: '#EA580C',   // Orange 600
    dark: '#FB923C',    // Orange 400
    bgLight: '#FFF7ED',
    bgDark: '#7C2D12',
  },
  critical: {
    light: '#DC2626',   // Red 600
    dark: '#F87171',    // Red 400
    bgLight: '#FEF2F2',
    bgDark: '#7F1D1D',
  },
};

// Neutral text
export const text = {
  light: {
    primary: '#1C1917',      // Stone 950
    secondary: '#57534E',    // Stone 600
    tertiary: '#A8A29E',     // Stone 400
    inverse: '#FAFAF9',      // Stone 50
  },
  dark: {
    primary: '#FAFAF9',      // Stone 50
    secondary: '#A8A29E',    // Stone 400
    tertiary: '#78716C',     // Stone 500
    inverse: '#1C1917',      // Stone 950
  },
};

// ============================================
// DATAVIZ - Color assignments by job
// ============================================

// Categorical palette - FIXED ORDER (never cycled)
// Used for: Custos por Categoria, Distribuição, Produtos
export const categoricalPalette = [
  '#14B8A6', // Teal 500 - Primary
  '#EAB308', // Amber 500 - Accent
  '#0D9488', // Teal 600
  '#CA8A04', // Amber 600
  '#0F766E', // Teal 700
  '#A16207', // Amber 700
  '#06B6D4', // Cyan 500
  '#F59E0B', // Amber 500 (alt)
];

// Sequential palette - Single hue, light to dark
// Used for: Magnitude (heatmaps, choropleth)
export const sequentialPalette = {
  teal: ['#F0FDFA', '#CCFBF1', '#99F6E4', '#5EEAD4', '#2DD4BF', '#14B8A6', '#0D9488', '#0F766E', '#115E59', '#134E4A'],
  amber: ['#FFFCED', '#FFF9C4', '#FFF08A', '#FDE047', '#FACC15', '#EAB308', '#CA8A04', '#A16207', '#854D0E', '#713F12'],
};

// Diverging palette - Two hues + neutral midpoint
// Used for: Polarity (variance, growth/decline)
export const divergingPalette = {
  negative: '#DC2626',  // Red 600
  neutral: '#78716C',   // Stone 500
  positive: '#059669',  // Emerald 600
};

// Status colors - reserved for status only
export const statusColors = {
  good: status.good,
  warning: status.warning,
  serious: status.serious,
  critical: status.critical,
};

// ============================================
// TYPOGRAPHY
// ============================================

export const typography = {
  fontFamily: {
    sans: 'var(--font-geist-sans), system-ui, -apple-system, sans-serif',
    mono: 'var(--font-geist-mono), ui-monospace, monospace',
  },
  scale: {
    // Based on modular scale 1.25 (Major Third)
    xs: '0.75rem',     // 12px
    sm: '0.875rem',    // 14px
    base: '1rem',      // 16px
    lg: '1.125rem',    // 18px
    xl: '1.25rem',     // 20px
    '2xl': '1.5rem',   // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem',  // 36px
    '5xl': '3rem',     // 48px
  },
  weight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.1',
    normal: '1.5',
    relaxed: '1.625',
  },
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.02em',
  },
};

// ============================================
// SPACING & LAYOUT
// ============================================

export const spacing = {
  base: '0.25rem', // 4px
  scale: {
    0: '0',
    1: '0.25rem',  // 4px
    2: '0.5rem',   // 8px
    3: '0.75rem',  // 12px
    4: '1rem',     // 16px
    5: '1.25rem',  // 20px
    6: '1.5rem',   // 24px
    8: '2rem',     // 32px
    10: '2.5rem',  // 40px
    12: '3rem',    // 48px
    16: '4rem',    // 64px
    20: '5rem',    // 80px
  },
};

export const layout = {
  container: {
    maxWidth: '80rem', // 1280px
    padding: '1.5rem', // 24px
  },
  grid: {
    gap: '1.5rem', // 24px
    cols: {
      mobile: 1,
      tablet: 2,
      desktop: 4,
    },
  },
  sidebar: {
    width: '16rem', // 256px
  },
};

// ============================================
// BORDER RADIUS
// ============================================

export const radius = {
  none: '0',
  sm: '0.25rem',  // 4px
  md: '0.375rem', // 6px
  lg: '0.5rem',   // 8px
  xl: '0.75rem',  // 12px
  '2xl': '1rem',  // 16px
  full: '9999px',
};

// ============================================
// SHADOWS
// ============================================

export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
};

// ============================================
// TRANSITIONS
// ============================================

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  normal: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
};

// ============================================
// Z-INDEX
// ============================================

export const zIndex = {
  hide: -1,
  base: 0,
  dropdown: 100,
  sticky: 200,
  modal: 300,
  popover: 400,
  tooltip: 500,
  toast: 600,
};

// ============================================
// BREAKPOINTS
// ============================================

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

// ============================================
// CHART SPECIFIC - Mark specs (dataviz skill)
// ============================================

export const chartMarks = {
  bar: {
    radius: [0, 4, 4, 0], // Thin marks, rounded data-end only
    maxBarSize: 40,
    gap: 2, // 2px surface gap between adjacent bars
  },
  line: {
    strokeWidth: 2,
    dot: { r: 4 },
    activeDot: { r: 6 },
    curve: 'monotone',
  },
  pie: {
    innerRadius: 60,
    outerRadius: 100,
    paddingAngle: 2,
    labelLine: false,
  },
  area: {
    opacity: 0.15,
  },
  grid: {
    stroke: '#E7E5E4',
    strokeDasharray: '3 3',
    vertical: false, // for horizontal bars
  },
  axis: {
    tickColor: '#78716C',
    tickFontSize: 12,
    fontSize: 12,
  },
  tooltip: {
    bg: '#FFFFFF',
    border: '#E7E5E4',
    borderRadius: 8,
    shadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
    dark: {
      bg: '#292524',
      border: '#44403C',
    },
  },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get color for categorical data by index (never cycles)
 * Returns "Other" color for index >= palette length
 */
export function getCategoricalColor(index: number): string {
  if (index < categoricalPalette.length) {
    return categoricalPalette[index];
  }
  return '#78716C'; // Stone 500 - "Other"
}

/**
 * Get sequential color by value (0-1 normalized)
 */
export function getSequentialColor(value: number, hue: 'teal' | 'amber' = 'teal'): string {
  const clamped = Math.max(0, Math.min(1, value));
  const palette = sequentialPalette[hue];
  const index = Math.floor(clamped * (palette.length - 1));
  return palette[index];
}

/**
 * Get diverging color by value (-1 to 1)
 */
export function getDivergingColor(value: number): string {
  if (value < -0.1) return divergingPalette.negative;
  if (value > 0.1) return divergingPalette.positive;
  return divergingPalette.neutral;
}

/**
 * Get status color (never use for data series)
 */
export function getStatusColor(status: 'good' | 'warning' | 'serious' | 'critical', mode: 'light' | 'dark' = 'light'): string {
  return mode === 'light' ? statusColors[status].light : statusColors[status].dark;
}