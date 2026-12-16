import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from '../theme-provider';

const mockStorage = new Map<string, string>();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockStorage.get(key) ?? null,
    setItemSync: (key: string, value: string) => mockStorage.set(key, value),
  },
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

describe('ThemeProvider', () => {
  beforeEach(() => mockStorage.clear());

  it('arranca con Otto si no hay tema guardado', async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper });
    expect(result.current.themeName).toBe('otto');
    expect(result.current.mascotName).toBe('Otto');
  });

  it('arranca con el tema guardado', async () => {
    mockStorage.set(THEME_STORAGE_KEY, 'saku');
    const { result } = await renderHook(() => useTheme(), { wrapper });
    expect(result.current.themeName).toBe('saku');
    expect(result.current.colors['background/primary']).toBe('#ffccc9');
  });

  it('ignora un valor guardado inválido', async () => {
    mockStorage.set(THEME_STORAGE_KEY, 'dragon');
    const { result } = await renderHook(() => useTheme(), { wrapper });
    expect(result.current.themeName).toBe('otto');
  });

  it('cambia de tema y lo guarda', async () => {
    const { result } = await renderHook(() => useTheme(), { wrapper });
    await act(() => result.current.setThemeName('pepe'));
    expect(result.current.themeName).toBe('pepe');
    expect(result.current.colors['background/accent']).toBe('#339da7');
    expect(mockStorage.get(THEME_STORAGE_KEY)).toBe('pepe');
  });

  it('falla fuera del provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(renderHook(() => useTheme())).rejects.toThrow('dentro de <ThemeProvider>');
  });
});
