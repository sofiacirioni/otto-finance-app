import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, type ReactElement } from 'react';
import { Text } from 'react-native';

import { ThemeProvider } from '@/components/theme-provider';

import * as auth from '../../data/auth-repository';
import type { AuthResult } from '../../data/auth-repository';
import { AuthFlowProvider, useAuthFlow, type CodeFlow } from '../auth-flow-provider';
import { LegalScreen } from '../legal-screen';
import { NewPasswordScreen } from '../new-password-screen';
import { RecoverScreen } from '../recover-screen';
import { SessionProvider, useSession } from '../session-provider';
import { SignInScreen } from '../sign-in-screen';
import { SignUpScreen } from '../sign-up-screen';
import { VerifyCodeScreen } from '../verify-code-screen';

jest.mock('../../data/auth-repository', () => ({
  signIn: jest.fn(),
  signUp: jest.fn(),
  verifySignupCode: jest.fn(),
  resendSignupCode: jest.fn(),
  sendRecoveryCode: jest.fn(),
  verifyRecoveryCode: jest.fn(),
  updatePassword: jest.fn(),
  signOut: jest.fn(),
  getSession: jest.fn(() => Promise.resolve(null)),
  onSessionChange: jest.fn(() => () => {}),
}));

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  canGoBack: jest.fn(),
};

jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    useRouter: () => mockRouter,
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: () => {} },
}));

const repo = jest.mocked(auth);
const OK: AuthResult = { ok: true };
const fail = (failure: Extract<AuthResult, { ok: false }>['failure']): AuthResult => ({
  ok: false,
  failure,
});

type Setup = { email?: string; flow?: CodeFlow; recovering?: boolean };

/**
 * Prepara el estado que dejan las pantallas anteriores: el mail y el flujo del código y, con
 * `recovering`, un código de recuperación ya verificado.
 */
function Prepared({
  email,
  flow = 'signup',
  recovering,
  children,
}: Setup & { children: ReactElement }) {
  const auth = useAuthFlow();
  const session = useSession();
  const { startCodeFlow } = auth;
  const { verifyRecoveryCode } = session;
  useEffect(() => {
    if (email) startCodeFlow(flow, email);
    if (recovering) void verifyRecoveryCode(email ?? '', '123456');
  }, [email, flow, recovering, startCodeFlow, verifyRecoveryCode]);
  const ready = (!email || auth.email) && (!recovering || session.isRecoveringPassword);
  return ready ? children : null;
}

function ShowFlow() {
  const { flow, email } = useAuthFlow();
  return <Text>{`flujo:${flow}:${email}`}</Text>;
}

async function renderScreen(ui: ReactElement, setup: Setup = {}) {
  return render(
    <ThemeProvider>
      <SessionProvider>
        <AuthFlowProvider>
          <Prepared {...setup}>{ui}</Prepared>
          <ShowFlow />
        </AuthFlowProvider>
      </SessionProvider>
    </ThemeProvider>,
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const pressLink = (name: string) => fireEvent.press(screen.getByRole('link', { name }));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

beforeEach(() => {
  jest.clearAllMocks();
  repo.getSession.mockResolvedValue(null);
});

describe('SignInScreen', () => {
  it('valida con Zod antes de llamar a Supabase y borra el error al editar', async () => {
    await renderScreen(<SignInScreen />);
    await press('Ingresar');

    expect(screen.getByText('Ingresá un mail válido.')).toBeTruthy();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeTruthy();
    expect(repo.signIn).not.toHaveBeenCalled();

    await type('Email', 'ana@mail.com');
    expect(screen.queryByText('Ingresá un mail válido.')).toBeNull();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeTruthy();
  });

  it('manda los valores limpios y muestra el error de Supabase en el campo', async () => {
    repo.signIn.mockResolvedValue(
      fail({
        kind: 'field',
        field: 'password',
        message: 'El mail o la contraseña no son correctos.',
      }),
    );
    await renderScreen(<SignInScreen />);
    await type('Email', '  Ana@Mail.com ');
    await type('Contraseña', 'secreta');
    await press('Ingresar');

    expect(repo.signIn).toHaveBeenCalledWith({ email: 'ana@mail.com', password: 'secreta' });
    expect(screen.getByText('El mail o la contraseña no son correctos.')).toBeTruthy();
  });

  it('sin conexión muestra el StateView y Reintentar repite el pedido', async () => {
    repo.signIn.mockResolvedValueOnce(fail({ kind: 'network' })).mockResolvedValueOnce(OK);
    await renderScreen(<SignInScreen />);
    await type('Email', 'ana@mail.com');
    await type('Contraseña', 'secreta');
    await press('Ingresar');

    expect(screen.getByRole('header', { name: 'Sin conexión' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ingresar' })).toBeNull();

    await press('Reintentar');
    expect(repo.signIn).toHaveBeenCalledTimes(2);
    expect(repo.signIn).toHaveBeenLastCalledWith({ email: 'ana@mail.com', password: 'secreta' });
    expect(screen.queryByRole('header', { name: 'Sin conexión' })).toBeNull();
  });

  it('un error inesperado muestra el StateView de error y se puede volver', async () => {
    repo.signIn.mockResolvedValue(fail({ kind: 'unexpected' }));
    await renderScreen(<SignInScreen />);
    await type('Email', 'ana@mail.com');
    await type('Contraseña', 'secreta');
    await press('Ingresar');

    expect(screen.getByRole('header', { name: 'Algo salió mal' })).toBeTruthy();
    await pressLink('Volver');
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeTruthy();
  });

  it('con la cuenta sin confirmar reenvía el código y pasa a verificar', async () => {
    repo.signIn.mockResolvedValue(fail({ kind: 'unconfirmed' }));
    repo.resendSignupCode.mockResolvedValue(OK);
    await renderScreen(<SignInScreen />);
    await type('Email', 'ana@mail.com');
    await type('Contraseña', 'secreta');
    await press('Ingresar');

    expect(repo.resendSignupCode).toHaveBeenCalledWith('ana@mail.com');
    expect(mockRouter.push).toHaveBeenCalledWith('/verify');
    expect(screen.getByText('flujo:signup:ana@mail.com')).toBeTruthy();
  });

  it('los links llevan a recuperar y a registrarse', async () => {
    await renderScreen(<SignInScreen />);
    await pressLink('Recuperar');
    await pressLink('Registrate');
    expect(mockRouter.push).toHaveBeenNthCalledWith(1, '/recover');
    expect(mockRouter.push).toHaveBeenNthCalledWith(2, '/sign-up');
  });

  it('el ojo muestra y oculta la contraseña', async () => {
    await renderScreen(<SignInScreen />);
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true);
    await press('Mostrar contraseña');
    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(false);
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeTruthy();
  });
});

describe('SignUpScreen', () => {
  it('pide al menos 8 caracteres', async () => {
    await renderScreen(<SignUpScreen />);
    await type('Email', 'ana@mail.com');
    await type('Contraseña', 'corta');
    await press('Crear');

    expect(screen.getByText('La contraseña tiene que tener al menos 8 caracteres.')).toBeTruthy();
    expect(repo.signUp).not.toHaveBeenCalled();
  });

  it('crea la cuenta y pasa a verificar el código con el mail', async () => {
    repo.signUp.mockResolvedValue(OK);
    await renderScreen(<SignUpScreen />);
    await type('Email', 'Ana@mail.com');
    await type('Contraseña', 'contraseña-larga');
    await press('Crear');

    expect(repo.signUp).toHaveBeenCalledWith({
      email: 'ana@mail.com',
      password: 'contraseña-larga',
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/verify');
    expect(screen.getByText('flujo:signup:ana@mail.com')).toBeTruthy();
  });

  it('el aviso legal abre Términos y Privacidad', async () => {
    await renderScreen(<SignUpScreen />);
    await pressLink('Términos de uso');
    await pressLink('Política de privacidad');
    expect(mockRouter.push).toHaveBeenNthCalledWith(1, '/legal/terms');
    expect(mockRouter.push).toHaveBeenNthCalledWith(2, '/legal/privacy');
  });
});

describe('VerifyCodeScreen', () => {
  const signup: Setup = { email: 'ana@mail.com', flow: 'signup' };
  const recovery: Setup = { email: 'ana@mail.com', flow: 'recovery' };

  it('sin mail en el flujo vuelve al login', async () => {
    await renderScreen(<VerifyCodeScreen />);
    expect(screen.getByText('redirect:/sign-in')).toBeTruthy();
  });

  it('valida el código con Confirmar', async () => {
    await renderScreen(<VerifyCodeScreen />, signup);
    await type('Código', '123');
    await press('Confirmar');
    expect(screen.getByText('El código son 6 números.')).toBeTruthy();
    expect(repo.verifySignupCode).not.toHaveBeenCalled();
  });

  it('con los 6 dígitos verifica sola, sin tocar Confirmar', async () => {
    repo.verifySignupCode.mockResolvedValue(OK);
    await renderScreen(<VerifyCodeScreen />, signup);
    await type('Código', '12345');
    expect(repo.verifySignupCode).not.toHaveBeenCalled();

    await type('Código', '123456');
    expect(repo.verifySignupCode).toHaveBeenCalledTimes(1);
    expect(repo.verifySignupCode).toHaveBeenCalledWith('ana@mail.com', '123456');
  });

  it('un código incorrecto queda marcado en el campo', async () => {
    repo.verifySignupCode.mockResolvedValue(
      fail({ kind: 'field', field: 'code', message: 'El código venció o no es correcto.' }),
    );
    await renderScreen(<VerifyCodeScreen />, signup);
    await type('Código', '000000');
    expect(screen.getByText('El código venció o no es correcto.')).toBeTruthy();
  });

  it('muestra el mail y Volver regresa a la pantalla anterior para corregirlo', async () => {
    mockRouter.canGoBack.mockReturnValue(true);
    await renderScreen(<VerifyCodeScreen />, signup);
    expect(screen.getByText(/dígitos a ana@mail\.com\./)).toBeTruthy();

    await press('Volver');
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('Volver lleva al login si la pantalla se abrió directo', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await renderScreen(<VerifyCodeScreen />, signup);
    await press('Volver');
    expect(mockRouter.replace).toHaveBeenCalledWith('/sign-in');
  });

  it('en el registro habla de confirmar la cuenta y ofrece volver al login', async () => {
    await renderScreen(<VerifyCodeScreen />, signup);
    expect(screen.getByText(/para confirmar tu cuenta/)).toBeTruthy();
    await pressLink('Iniciá sesión');
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/sign-in');
  });

  it('en la recuperación habla de la contraseña y pasa a Nueva contraseña', async () => {
    repo.verifyRecoveryCode.mockResolvedValue(OK);
    await renderScreen(<VerifyCodeScreen />, recovery);
    expect(screen.getByText(/para restablecer tu contraseña/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Iniciá sesión' })).toBeNull();

    await type('Código', '123456');
    expect(repo.verifyRecoveryCode).toHaveBeenCalledWith('ana@mail.com', '123456');
    expect(repo.verifySignupCode).not.toHaveBeenCalled();
    expect(mockRouter.replace).toHaveBeenCalledWith('/new-password');
  });

  describe('Reenviar código', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const wait = (seconds: number) => act(async () => jest.advanceTimersByTime(seconds * 1000));

    it('espera 30 segundos antes de habilitarse', async () => {
      await renderScreen(<VerifyCodeScreen />, signup);
      expect(screen.getByText('Reenviar código en 30 s')).toBeTruthy();
      await fireEvent.press(screen.getByText('Reenviar código en 30 s'));
      expect(repo.resendSignupCode).not.toHaveBeenCalled();

      await wait(29);
      expect(screen.getByText('Reenviar código en 1 s')).toBeTruthy();
      await wait(1);
      expect(screen.getByRole('link', { name: 'Reenviar código' })).toBeTruthy();
    });

    it('en el registro reenvía el código de confirmación y vuelve a esperar', async () => {
      repo.resendSignupCode.mockResolvedValue(OK);
      await renderScreen(<VerifyCodeScreen />, signup);
      await wait(30);
      await pressLink('Reenviar código');

      expect(repo.resendSignupCode).toHaveBeenCalledWith('ana@mail.com');
      expect(screen.getByText('Te enviamos un código nuevo a ana@mail.com.')).toBeTruthy();
      expect(screen.getByText('Reenviar código en 30 s')).toBeTruthy();
    });

    it('en la recuperación vuelve a mandar el código de recuperación', async () => {
      repo.sendRecoveryCode.mockResolvedValue(OK);
      await renderScreen(<VerifyCodeScreen />, recovery);
      await wait(30);
      await pressLink('Reenviar código');

      expect(repo.sendRecoveryCode).toHaveBeenCalledWith('ana@mail.com');
      expect(repo.resendSignupCode).not.toHaveBeenCalled();
    });

    it('un límite de envíos se muestra en el formulario', async () => {
      repo.resendSignupCode.mockResolvedValue(
        fail({ kind: 'form', message: 'Pediste muchos códigos seguidos.' }),
      );
      await renderScreen(<VerifyCodeScreen />, signup);
      await wait(30);
      await pressLink('Reenviar código');
      expect(screen.getByText('Pediste muchos códigos seguidos.')).toBeTruthy();
    });
  });
});

describe('botón Volver', () => {
  it('está en Crear cuenta y Restablecer, y no en el login', async () => {
    mockRouter.canGoBack.mockReturnValue(true);
    await renderScreen(<SignUpScreen />);
    await press('Volver');
    await renderScreen(<RecoverScreen />);
    await press('Volver');
    expect(mockRouter.back).toHaveBeenCalledTimes(2);

    await renderScreen(<SignInScreen />);
    expect(screen.queryByRole('button', { name: 'Volver' })).toBeNull();
  });
});

describe('RecoverScreen', () => {
  it('manda el código y pasa a verificarlo en el flujo de recuperación', async () => {
    repo.sendRecoveryCode.mockResolvedValue(OK);
    await renderScreen(<RecoverScreen />);
    await type('Email', 'Ana@mail.com');
    await press('Enviar código');

    expect(repo.sendRecoveryCode).toHaveBeenCalledWith('ana@mail.com');
    expect(mockRouter.push).toHaveBeenCalledWith('/verify');
    expect(screen.getByText('flujo:recovery:ana@mail.com')).toBeTruthy();
  });
});

describe('NewPasswordScreen', () => {
  beforeEach(() => repo.verifyRecoveryCode.mockResolvedValue(OK));

  it('sin un código de recuperación verificado vuelve al login', async () => {
    await renderScreen(<NewPasswordScreen />);
    expect(screen.getByText('redirect:/sign-in')).toBeTruthy();
  });

  it('no tiene campo de código y pide que las contraseñas coincidan', async () => {
    await renderScreen(<NewPasswordScreen />, { email: 'ana@mail.com', recovering: true });
    expect(screen.queryByLabelText('Código')).toBeNull();

    await type('Contraseña', 'contraseña-nueva');
    await type('Confirmar contraseña', 'otra-contraseña');
    await press('Guardar');

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeTruthy();
    expect(repo.updatePassword).not.toHaveBeenCalled();
  });

  it('guarda la contraseña nueva', async () => {
    repo.updatePassword.mockResolvedValue(OK);
    await renderScreen(<NewPasswordScreen />, { email: 'ana@mail.com', recovering: true });
    await type('Contraseña', 'contraseña-nueva');
    await type('Confirmar contraseña', 'contraseña-nueva');
    await press('Guardar');

    expect(repo.updatePassword).toHaveBeenCalledWith({
      password: 'contraseña-nueva',
      confirmPassword: 'contraseña-nueva',
    });
  });

  it('si Supabase rechaza la contraseña, la muestra en el campo', async () => {
    repo.updatePassword.mockResolvedValue(
      fail({ kind: 'field', field: 'password', message: 'Tiene que ser distinta de la anterior.' }),
    );
    await renderScreen(<NewPasswordScreen />, { email: 'ana@mail.com', recovering: true });
    await type('Contraseña', 'contraseña-vieja');
    await type('Confirmar contraseña', 'contraseña-vieja');
    await press('Guardar');

    expect(screen.getByText('Tiene que ser distinta de la anterior.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy();
  });
});

describe('LegalScreen', () => {
  it('muestra título, texto, la marca de provisorio y Aceptar', async () => {
    const onAccept = jest.fn();
    await renderScreen(<LegalScreen title="Términos" body="Texto" pending onAccept={onAccept} />);

    expect(screen.getByRole('header', { name: 'Términos' })).toBeTruthy();
    expect(screen.getByText('Texto provisorio, pendiente de redacción final.')).toBeTruthy();
    await press('Aceptar');
    expect(onAccept).toHaveBeenCalled();
  });
});

// Evita el aviso de act() por las promesas de getSession al desmontar.
afterEach(async () => {
  await act(async () => {});
});
