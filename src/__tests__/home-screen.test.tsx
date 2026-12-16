import { fireEvent, render } from '@testing-library/react-native';

import { ThemeProvider } from '@/components/theme-provider';

import HomeScreen from '../app/(app)/index';

const mockSignOut = jest.fn();

jest.mock('@/features/auth', () => ({
  useSession: () => ({
    session: { user: { email: 'ana@mail.com' } },
    isLoading: false,
    signOut: mockSignOut,
  }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn() },
}));

const renderHome = () =>
  render(
    <ThemeProvider>
      <HomeScreen />
    </ThemeProvider>,
  );

describe('HomeScreen', () => {
  it('muestra el saludo y el mail del usuario', async () => {
    const { getByText } = await renderHome();
    expect(getByText('Hola, Otto')).toBeTruthy();
    expect(getByText('ana@mail.com')).toBeTruthy();
  });

  it('cambia de tema', async () => {
    const { getByRole } = await renderHome();
    await fireEvent.press(getByRole('button', { name: 'Pepe' }));
    expect(getByRole('button', { name: 'Pepe' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it('cierra sesión', async () => {
    const { getByText } = await renderHome();
    fireEvent.press(getByText('Cerrar sesión'));
    expect(mockSignOut).toHaveBeenCalled();
  });
});
