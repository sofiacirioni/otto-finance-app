import { render } from '@testing-library/react-native';

import { useSignOutRedirect } from '../use-sign-out-redirect';

const mockRouter = { dismissTo: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

function Probe({ signedIn }: { signedIn: boolean }) {
  useSignOutRedirect(signedIn);
  return null;
}

beforeEach(() => jest.clearAllMocks());

describe('useSignOutRedirect', () => {
  it('al cerrar sesión deja el login, no la última pantalla de acceso', async () => {
    const { rerender } = await render(<Probe signedIn />);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();

    await rerender(<Probe signedIn={false} />);
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/sign-in');
  });

  it('no navega al abrir la app sin sesión ni al iniciar sesión', async () => {
    const { rerender } = await render(<Probe signedIn={false} />);
    await rerender(<Probe signedIn />);
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  });

  it('vuelve a actuar en cada cierre de sesión', async () => {
    const { rerender } = await render(<Probe signedIn />);
    await rerender(<Probe signedIn={false} />);
    await rerender(<Probe signedIn />);
    await rerender(<Probe signedIn={false} />);
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(2);
  });
});
