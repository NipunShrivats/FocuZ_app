import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import {
  getThemeMode,
  setThemeMode,
  type StoredThemeMode,
} from '../storage/lockStore';

export type ThemeMode = StoredThemeMode;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  inputBorder: string;
  divider: string;
  text: string;
  textMuted: string;
  textSecondary: string;
  primaryBtn: string;
  primaryBtnText: string;
  logoVariant: 'dark' | 'light';
  navBarBg: string;
  navBarInactive: string;
  accent: string;
  lockedBg: string;
  lockedBgPressed: string;
  lockedBorder: string;
  lockedMeta: string;
  extendText: string;
  strictBg: string;
  strictBgActive: string;
  strictBorder: string;
  strictBorderActive: string;
  strictText: string;
  strictHint: string;
  strictBadgeBg: string;
  strictBadgeText: string;
  okBg: string;
  okText: string;
  pendingBg: string;
  pendingText: string;
  soonBg: string;
  soonBorder: string;
  soonText: string;
  backdrop: string;
  handle: string;
  statusBarStyle: 'light' | 'dark';
}

export const LIGHT_COLORS: ThemeColors = {
  bg: '#F9FAFB',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F4F6',
  border: '#E5E7EB',
  inputBorder: '#D1D5DB',
  divider: '#F3F4F6',
  text: '#111827',
  textMuted: '#6B7280',
  textSecondary: '#374151',
  primaryBtn: '#000000',
  primaryBtnText: '#FFFFFF',
  logoVariant: 'dark',
  navBarBg: '#000000',
  navBarInactive: '#FFFFFF',
  accent: '#FF8A00',
  lockedBg: '#FFF7ED',
  lockedBgPressed: '#FFEDD5',
  lockedBorder: '#FF8A00',
  lockedMeta: '#C2410C',
  extendText: '#EA580C',
  strictBg: '#FEF2F2',
  strictBgActive: '#FEE2E2',
  strictBorder: '#FCA5A5',
  strictBorderActive: '#DC2626',
  strictText: '#DC2626',
  strictHint: '#991B1B',
  strictBadgeBg: '#FEE2E2',
  strictBadgeText: '#B91C1C',
  okBg: '#DCFCE7',
  okText: '#166534',
  pendingBg: '#FEF3C7',
  pendingText: '#92400E',
  soonBg: '#FFF7ED',
  soonBorder: '#FED7AA',
  soonText: '#EA580C',
  backdrop: 'rgba(0, 0, 0, 0.5)',
  handle: '#D1D5DB',
  statusBarStyle: 'dark',
};

export const DARK_COLORS: ThemeColors = {
  bg: '#09090B',
  surface: '#141417',
  surfaceAlt: '#1F1F24',
  border: '#27272A',
  inputBorder: '#3F3F46',
  divider: '#222226',
  text: '#F9FAFB',
  textMuted: '#A1A1AA',
  textSecondary: '#D4D4D8',
  primaryBtn: '#FFFFFF',
  primaryBtnText: '#000000',
  logoVariant: 'light',
  navBarBg: '#2A2A32',
  navBarInactive: '#E4E4E7',
  accent: '#FF8A00',
  lockedBg: '#27170A',
  lockedBgPressed: '#35200E',
  lockedBorder: '#FF8A00',
  lockedMeta: '#FDBA74',
  extendText: '#FB923C',
  strictBg: '#261013',
  strictBgActive: '#3A1419',
  strictBorder: '#7F1D1D',
  strictBorderActive: '#EF4444',
  strictText: '#F87171',
  strictHint: '#FCA5A5',
  strictBadgeBg: '#3A1419',
  strictBadgeText: '#FCA5A5',
  okBg: '#0F2E1A',
  okText: '#86EFAC',
  pendingBg: '#2E220A',
  pendingText: '#FCD34D',
  soonBg: '#27170A',
  soonBorder: '#7C2D12',
  soonText: '#FB923C',
  backdrop: 'rgba(0, 0, 0, 0.72)',
  handle: '#3F3F46',
  statusBarStyle: 'light',
};

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (next: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  isDark: false,
  colors: LIGHT_COLORS,
  setMode: () => {},
  toggleMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => getThemeMode());

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    setThemeMode(next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      setThemeMode(next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
