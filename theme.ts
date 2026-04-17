export const colors = {
  primary: '#2563EB',
  primarySoft: '#EFF6FF',
  primaryStrong: '#1D4ED8',
  background: '#E6F1FF',
  surface: '#FFFFFF',
  textMain: '#0F172A',
  textSubtle: '#6B7280',
  borderSoft: '#E5E7EB',
  danger: '#DC2626',
} as const;

// Night-sky inspired dark theme
export const colorsDark = {
  primary: '#38BDF8',          // bright sky-blue for buttons/icons
  primarySoft: '#0F172A',      // deep midnight-blue for cards / boxes
  primaryStrong: '#7DD3FC',    // lighter accent blue (hover/active)
  background: '#020617',       // very dark navy sky
  surface: '#020617',          // base surface; cards often use primarySoft
  textMain: '#E5E7EB',         // near-white text
  textSubtle: '#9CA3AF',       // soft grey-blue text
  borderSoft: '#1E293B',       // subtle blue-grey borders
  danger: '#F97373',
} as const;

export type ThemeMode = 'light' | 'dark';

export const getColorsForMode = (mode: ThemeMode) => (mode === 'dark' ? colorsDark : colors);

export const radius = {
  xl: 24,
  lg: 18,
  md: 12,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const text = {
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
  },
  headline: {
    fontSize: 20,
    fontWeight: '700' as const,
  },
  label: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
  },
};
