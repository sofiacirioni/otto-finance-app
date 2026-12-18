import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Rect } from 'react-native-svg';

import { THEME_STORAGE_KEY, ThemeProvider } from '@/components/theme-provider';
import { themes } from '@/constants/tokens';

import { Deco } from '../deco';
import { EmptyIllustration } from '../empty-illustration';
import { accessoryIllustrations } from '../generated/accessory';
import { decoIllustrations } from '../generated/deco';
import { notFoundIllustrations } from '../generated/not-found';
import { PatternBackground } from '../pattern-background';
import { Pet, petIllustrations } from '../pet';
import { StateView } from '../state-view';

const mockStorage = new Map<string, string>();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockStorage.get(key) ?? null,
    setItemSync: (key: string, value: string) => mockStorage.set(key, value),
  },
}));

let container: Awaited<ReturnType<typeof render>>['container'];

/** Renderiza con el tema `saku` activo. */
async function renderWithSaku(ui: ReactElement) {
  mockStorage.set(THEME_STORAGE_KEY, 'saku');
  const result = await render(<ThemeProvider>{ui}</ThemeProvider>);
  container = result.container;
  return result;
}

/**
 * Props de cada elemento `Component` renderizado. Testing Library v14 solo expone los nodos
 * nativos: se sube por los fibers desde cada uno para encontrar los componentes.
 */
function propsOf(Component: unknown): Record<string, unknown>[] {
  const found = new Set<{
    type: unknown;
    memoizedProps: Record<string, unknown>;
    return: unknown;
  }>();
  for (const node of container.queryAll(() => true)) {
    let fiber = node.unstable_fiber as {
      type: unknown;
      memoizedProps: Record<string, unknown>;
      return: unknown;
    } | null;
    while (fiber) {
      if (fiber.type === Component) found.add(fiber);
      fiber = fiber.return as typeof fiber;
    }
  }
  return [...found].map((fiber) => fiber.memoizedProps);
}

const isRendered = (Component: unknown) => propsOf(Component).length > 0;

beforeEach(() => mockStorage.clear());

describe('Pet', () => {
  it('por defecto dibuja la mascota del tema activo, en Default', async () => {
    await renderWithSaku(<Pet />);
    expect(screen.getByRole('image', { name: 'Saku' })).toBeTruthy();
    expect(isRendered(petIllustrations.saku.default.Content)).toBe(true);
  });

  it('dibuja la mascota y la expresión pedidas', async () => {
    await renderWithSaku(<Pet name="pepe" expression="cheers" />);
    expect(screen.getByRole('image', { name: 'Pepe' })).toBeTruthy();
    expect(isRendered(petIllustrations.pepe.cheers.Content)).toBe(true);
  });

  it('agrega el gorro pedido', async () => {
    await renderWithSaku(<Pet accessory="birthday" />);
    expect(isRendered(accessoryIllustrations.birthday.Content)).toBe(true);
    expect(isRendered(accessoryIllustrations.christmas.Content)).toBe(false);
  });

  it('decorative la oculta a los lectores de pantalla', async () => {
    await renderWithSaku(<Pet decorative />);
    expect(screen.queryByRole('image')).toBeNull();
  });
});

describe('Deco', () => {
  it('por defecto dibuja la del tema activo', async () => {
    await renderWithSaku(<Deco />);
    expect(isRendered(decoIllustrations.saku.Content)).toBe(true);
  });

  it('dibuja la del tema pedido', async () => {
    await renderWithSaku(<Deco name="pepe" />);
    expect(isRendered(decoIllustrations.pepe.Content)).toBe(true);
  });
});

describe('EmptyIllustration', () => {
  it('por defecto usa la mascota del tema activo', async () => {
    await renderWithSaku(<EmptyIllustration type="not-found" />);
    expect(isRendered(notFoundIllustrations.saku.Content)).toBe(true);
  });
});

describe('PatternBackground', () => {
  const fills = () => propsOf(Rect).map((props) => props.fill);

  it('usa los colores del tema activo', async () => {
    await renderWithSaku(<PatternBackground />);
    expect(fills()).toEqual(
      expect.arrayContaining([
        themes.saku['background/primary'],
        themes.saku['background/primary-disabled'],
      ]),
    );
  });

  it('usa los colores del tema pedido', async () => {
    await renderWithSaku(<PatternBackground name="mike" />);
    expect(fills()).toContain(themes.mike['background/primary']);
    expect(fills()).not.toContain(themes.saku['background/primary']);
  });
});

describe('StateView', () => {
  it('muestra título, mensaje y la mascota en Error', async () => {
    await renderWithSaku(
      <StateView type="error" title="Algo salió mal" message="Probá de nuevo." />,
    );
    expect(screen.getByRole('header', { name: 'Algo salió mal' })).toBeTruthy();
    expect(screen.getByText('Probá de nuevo.')).toBeTruthy();
    expect(isRendered(petIllustrations.saku.error.Content)).toBe(true);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('en not-found usa EmptyIllustration', async () => {
    await renderWithSaku(<StateView type="not-found" title="No encontré nada" />);
    expect(isRendered(notFoundIllustrations.saku.Content)).toBe(true);
  });

  it('en empty y offline usa Greeting y Offline', async () => {
    await renderWithSaku(<StateView type="empty" title="Vacío" />);
    expect(isRendered(petIllustrations.saku.greeting.Content)).toBe(true);
    await renderWithSaku(<StateView type="offline" title="Sin conexión" />);
    expect(isRendered(petIllustrations.saku.offline.Content)).toBe(true);
  });

  it('dispara la acción', async () => {
    const onPress = jest.fn();
    await renderWithSaku(
      <StateView type="offline" title="Sin conexión" action={{ label: 'Reintentar', onPress }} />,
    );
    fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
