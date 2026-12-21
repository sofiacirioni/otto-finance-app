import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { ThemeProvider } from '@/components/theme-provider';
import { listAccounts } from '@/features/accounts';

import { HomeScreen } from '../home-screen';

// El cliente real valida las variables de entorno, que en los tests no están.
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

jest.mock('@/features/accounts', () => ({
  ...jest.requireActual('@/features/accounts'),
  listAccounts: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: () => {} },
}));

const mockedList = jest.mocked(listAccounts);

const renderHome = () =>
  renderRouter(
    {
      _layout: () => (
        <ThemeProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      ),
      index: HomeScreen,
      'cuentas/index': () => <Text>Listado</Text>,
      'cuentas/nueva': () => <Text>Alta</Text>,
    },
    { initialUrl: '/' },
  );

describe('HomeScreen', () => {
  it('sin cuentas activas invita a crear la primera', async () => {
    mockedList.mockResolvedValue({ ok: true, value: [] });
    const router = await renderHome();
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: 'Agregar cuenta' })),
    );
    expect(router.getPathname()).toBe('/cuentas/nueva');
  });

  it('con cuentas lleva al listado', async () => {
    mockedList.mockResolvedValue({
      ok: true,
      value: [
        {
          id: 'aaaaaaaa-0000-4000-8000-000000000001',
          name: 'Banco',
          type: 'bank',
          currency: 'ARS',
          archivedAt: null,
          balance: 0,
        },
      ],
    });
    const router = await renderHome();
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: 'Ver mis cuentas' })),
    );
    expect(router.getPathname()).toBe('/cuentas');
  });
});
