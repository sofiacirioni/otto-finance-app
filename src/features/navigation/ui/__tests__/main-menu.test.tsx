import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { ThemeProvider } from '@/components/theme-provider';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { themes } from '@/constants/tokens';

import TabsLayout from '../../../../app/(app)/(tabs)/_layout';
import { menuIcons } from '../generated/menu-icons';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

// El SVG real no llega al árbol de prueba (está oculto para accesibilidad y react-native-svg
// transforma los colores): se reemplaza por una vista que expone los colores que recibe.
jest.mock('../icon', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    IconView: ({ colors }: { colors: Record<string, string> }) => (
      <View testID="icon" accessibilityHint={Object.values(colors).join(' ')} />
    ),
  };
});

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: () => {} },
}));

/** Las rutas reales de `(tabs)` con pantallas de prueba, dentro de un Stack como en la app. */
const renderApp = () =>
  renderRouter(
    {
      _layout: () => (
        <ThemeProvider>
          <ThemeSwitcher />
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      ),
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': () => <Text>Pantalla Inicio</Text>,
      '(tabs)/perfil': () => <Text>Pantalla Perfil</Text>,
      '(tabs)/resumen': () => <Text>Pantalla Resumen</Text>,
      '(tabs)/mascota': () => <Text>Pantalla Mascota</Text>,
      '(tabs)/registrar': () => <Text>Pantalla Registrar</Text>,
    },
    { initialUrl: '/' },
  );

const tab = (name: string) => screen.getByRole('tab', { name });

describe('MainMenu', () => {
  it('muestra las pestañas en el orden de Figma, con Inicio activa', async () => {
    await renderApp();
    const labels = screen.getAllByRole('tab').map((t) => t.props.accessibilityLabel);
    expect(labels).toEqual(['Inicio', 'Perfil', 'Resumen', 'Otto']);
    expect(tab('Inicio').props.accessibilityState).toMatchObject({ selected: true });
    expect(tab('Perfil').props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByText('Pantalla Inicio')).toBeTruthy();
  });

  it.each([
    ['Perfil', '/perfil', 'Pantalla Perfil'],
    ['Resumen', '/resumen', 'Pantalla Resumen'],
    ['Otto', '/mascota', 'Pantalla Mascota'],
  ])('al tocar %s navega a %s y la marca activa', async (label, path, text) => {
    const router = await renderApp();
    await act(async () => fireEvent.press(tab(label)));
    expect(router.getPathname()).toBe(path);
    expect(screen.getByText(text)).toBeTruthy();
    expect(tab(label).props.accessibilityState).toMatchObject({ selected: true });
    expect(tab('Inicio').props.accessibilityState).toMatchObject({ selected: false });
  });

  it('el + abre Registrar con la barra visible y ninguna pestaña activa', async () => {
    const router = await renderApp();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Registrar movimiento' })),
    );
    expect(router.getPathname()).toBe('/registrar');
    expect(screen.getByText('Pantalla Registrar')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    for (const t of screen.getAllByRole('tab')) {
      expect(t.props.accessibilityState).toMatchObject({ selected: false });
    }
  });

  it('desde Registrar se vuelve a una pestaña con la barra', async () => {
    const router = await renderApp();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Registrar movimiento' })),
    );
    await act(async () => fireEvent.press(tab('Resumen')));
    expect(router.getPathname()).toBe('/resumen');
  });

  it('la pestaña de la mascota lleva el nombre del tema', async () => {
    await renderApp();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Saku' })));
    expect(tab('Saku')).toBeTruthy();
  });

  it('pinta el ícono activo con background/accent del tema y el resto con icon/primary', async () => {
    await renderApp();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Mike' })));
    const iconColor = (name: string) =>
      within(tab(name)).getByTestId('icon').props.accessibilityHint as string;
    expect(iconColor('Inicio')).toBe(themes.mike['background/accent']);
    expect(iconColor('Perfil')).toBe(themes.mike['icon/primary']);
  });
});

describe('íconos del menú generados', () => {
  it('tienen variante inactiva y activa, y el +', () => {
    expect(Object.keys(menuIcons).sort()).toEqual(
      [
        'add',
        'home/active',
        'home/inactive',
        'pet-otto/active',
        'pet-otto/inactive',
        'profile/active',
        'profile/inactive',
        'summary/active',
        'summary/inactive',
      ].sort(),
    );
  });

  it('no traen colores fijos: cada color sale de un token del tema', () => {
    const source = readFileSync(join(__dirname, '../generated/menu-icons.tsx'), 'utf8');
    expect(source.match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
  });
});
