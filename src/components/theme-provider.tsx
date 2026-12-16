import Storage from 'expo-sqlite/kv-store';
import { VariableContextProvider } from 'nativewind';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { z } from 'zod';

import {
  defaultThemeName,
  mascotNames,
  themeCssVariables,
  themeNames,
  themes,
  type ThemeColors,
  type ThemeName,
} from '@/constants/tokens';

export const THEME_STORAGE_KEY = 'otto.theme';

const storedThemeSchema = z.enum(themeNames);

/** Lee el tema guardado en el dispositivo. Si falta o no es válido, usa el default. */
function readStoredTheme(): ThemeName {
  const parsed = storedThemeSchema.safeParse(Storage.getItemSync(THEME_STORAGE_KEY));
  return parsed.success ? parsed.data : defaultThemeName;
}

type ThemeContextValue = {
  themeName: ThemeName;
  setThemeName: (name: ThemeName) => void;
  /** Colores resueltos del tema activo, para lo que no se estiliza con clases (SVG, gráficos). */
  colors: ThemeColors;
  mascotName: string;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Lectura sincrónica: el primer render ya usa el tema guardado, sin parpadeo.
  const [themeName, setThemeNameState] = useState<ThemeName>(readStoredTheme);

  const setThemeName = (name: ThemeName) => {
    setThemeNameState(name);
    Storage.setItemSync(THEME_STORAGE_KEY, name);
  };

  const value: ThemeContextValue = {
    themeName,
    setThemeName,
    colors: themes[themeName],
    mascotName: mascotNames[themeName],
  };

  return (
    <ThemeContext value={value}>
      <VariableContextProvider value={themeCssVariables(themeName)}>
        {children}
      </VariableContextProvider>
    </ThemeContext>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme se usa dentro de <ThemeProvider>');
  return value;
}
