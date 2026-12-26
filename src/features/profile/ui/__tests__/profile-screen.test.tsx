import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/components/theme-provider';

import { ProfileScreen } from '../profile-screen';

const mockSignOut = jest.fn();

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/features/auth', () => ({
  useSession: () => ({
    session: { user: { email: 'ana@mail.com' } },
    isLoading: false,
    signOut: mockSignOut,
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn() },
}));

const renderProfile = () =>
  render(
    <ThemeProvider>
      <ProfileScreen />
    </ThemeProvider>,
  );

describe('ProfileScreen', () => {
  it('muestra el mail del usuario', async () => {
    await renderProfile();
    expect(screen.getByText('ana@mail.com')).toBeTruthy();
  });

  it('cambia de tema', async () => {
    await renderProfile();
    await fireEvent.press(screen.getByRole('button', { name: 'Pepe' }));
    expect(screen.getByRole('button', { name: 'Pepe' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it('abre Cuentas', async () => {
    await renderProfile();
    await fireEvent.press(screen.getByRole('button', { name: 'Cuentas' }));
    expect(mockPush).toHaveBeenCalledWith('/cuentas');
  });

  it('cierra sesión', async () => {
    await renderProfile();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(mockSignOut).toHaveBeenCalled();
  });
});
