export type ThemePreference = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'tambeos_theme';

export const LIQUID_GLASS_TOKENS = {
  light: {
    canvasBg: '#EDF4FF',
    glassBg: 'rgba(255, 255, 255, 0.68)',
    glassElevatedBg: 'rgba(255, 255, 255, 0.84)',
    glassSubtleBg: 'rgba(248, 250, 252, 0.66)',
    borderColor: 'rgba(148, 163, 184, 0.28)',
    highlightColor: 'rgba(255, 255, 255, 0.99)',
    blurPx: 20,
    elevatedBlurPx: 26,
  },
  dark: {
    canvasBg: '#020612',
    glassBg: 'rgba(10, 18, 36, 0.66)',
    glassElevatedBg: 'rgba(12, 22, 44, 0.80)',
    glassSubtleBg: 'rgba(14, 24, 46, 0.56)',
    borderColor: 'rgba(148, 163, 184, 0.22)',
    highlightColor: 'rgba(255, 255, 255, 0.38)',
    blurPx: 20,
    elevatedBlurPx: 26,
  },
} as const;

export const RADIUS_SCALE_TOKENS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 9999,
} as const;

export const MOTION_TOKENS = {
  fastMs: 160,
  baseMs: 200,
  panelMs: 240,
  settleCurve: 'cubic-bezier(0.22, 1, 0.36, 1)',
  springCurve: 'cubic-bezier(0.32, 1.24, 0.56, 1)',
} as const;

export function resolveInitialTheme(
  storedValue: string | null | undefined,
  systemPrefersDark: boolean,
): ThemePreference {
  if (storedValue === 'dark' || storedValue === 'light') {
    return storedValue;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

export function readStoredTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return resolveInitialTheme(saved, prefersDark);
  } catch {
    return 'light';
  }
}

export function persistThemePreference(theme: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage restriction errors in sandboxed/private browsers
  }
}

export function computeInnerRadius(outerPx: number, paddingPx: number): number {
  return Math.max(4, outerPx - paddingPx);
}
