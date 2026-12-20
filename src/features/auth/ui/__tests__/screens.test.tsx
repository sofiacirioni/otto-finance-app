import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, type ReactElement } from 'react';
import { Text } from 'react-native';

import { ThemeProvider } from '@/components/theme-provider';

import * as auth from '../../data/auth-repository';
import type { AuthResult } from '../../data/auth-repository';
import { AuthFlowProvider, useAuthFlow } from '../auth-flow-provider';
import { LegalScreen } from '../legal-screen';
import { RecoverScreen } from '../recover-screen';
import { ResetPasswordScreen } from '../reset-password-screen';
import { SessionProvider } from '../session-provider';
import { SignInScreen } from '../sign-in-screen';
import { SignUpScreen } from '../sign-up-screen';
import { VerifyCodeScreen } from '../verify-code-screen';

jest.mock('../../data/auth-repository', () => ({
  signIn: jest.fn(),
  signUp: jest.fn(),
  verifySignupCode: jest.fn(),
  resendSignupCode: jest.fn(),
  sendRecoveryCode: jest.fn(),
  resetPassword: jest.fn(),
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

/** Deja un mail en el flujo, como lo haría la pantalla anterior. */
function WithEmail({ email, children }: { email: string; children: ReactElement }) {
  const flow = useAuthFlow();
  useEffect(() => flow.setEmail(email), [email, flow]);
  return flow.email ? children : null;
}

function ShowFlowEmail() {
  return <Text>{`flujo:${useAuthFlow().email}`}</Text>;
}

async function renderScreen(ui: ReactElement, email?: string) {
  return render(
    <ThemeProvider>
      <SessionProvider>
        <AuthFlowProvider>
          {email ? <WithEmail email={email}>{ui}</WithEmail> : ui}
          <ShowFlowEmail />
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
    expect(screen.getByText('flujo:ana@mail.com')).toBeTruthy();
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
    expect(screen.getByText('flujo:ana@mail.com')).toBeTruthy();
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
  it('sin mail en el flujo vuelve al login', async () => {
    await renderScreen(<VerifyCodeScreen />);
    expect(screen.getByText('redirect:/sign-in')).toBeTruthy();
  });

  it('valida el código de 6 dígitos y lo verifica', async () => {
    repo.verifySignupCode.mockResolvedValue(OK);
    await renderScreen(<VerifyCodeScreen />, 'ana@mail.com');
    await type('Código', '123');
    await press('Confirmar');
    expect(screen.getByText('El código son 6 números.')).toBeTruthy();

    await type('Código', '123456');
    await press('Confirmar');
    expect(repo.verifySignupCode).toHaveBeenCalledWith('ana@mail.com', '123456');
  });

  it('Reenviar código manda otro y lo avisa', async () => {
    repo.resendSignupCode.mockResolvedValue(OK);
    await renderScreen(<VerifyCodeScreen />, 'ana@mail.com');
    await pressLink('Reenviar código');

    expect(repo.resendSignupCode).toHaveBeenCalledWith('ana@mail.com');
    expect(screen.getByText('Te enviamos un código nuevo a ana@mail.com.')).toBeTruthy();
  });

  it('¿Ya tenías cuenta? vuelve al login', async () => {
    await renderScreen(<VerifyCodeScreen />, 'ana@mail.com');
    expect(screen.getByText(/¿Ya tenías cuenta\?/)).toBeTruthy();
    await pressLink('Iniciá sesión');
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/sign-in');
  });

  it('un límite de envíos se muestra en el formulario', async () => {
    repo.resendSignupCode.mockResolvedValue(
      fail({ kind: 'form', message: 'Pediste muchos códigos seguidos.' }),
    );
    await renderScreen(<VerifyCodeScreen />, 'ana@mail.com');
    await pressLink('Reenviar código');
    expect(screen.getByText('Pediste muchos códigos seguidos.')).toBeTruthy();
  });
});

describe('RecoverScreen', () => {
  it('manda el código y pasa a la confirmación', async () => {
    repo.sendRecoveryCode.mockResolvedValue(OK);
    await renderScreen(<RecoverScreen />);
    await type('Email', 'ana@mail.com');
    await press('Enviar');

    expect(repo.sendRecoveryCode).toHaveBeenCalledWith('ana@mail.com');
    expect(mockRouter.push).toHaveBeenCalledWith('/reset-password');
  });
});

describe('ResetPasswordScreen', () => {
  it('pide que las contraseñas coincidan', async () => {
    await renderScreen(<ResetPasswordScreen />, 'ana@mail.com');
    await type('Código', '123456');
    await type('Contraseña', 'contraseña-nueva');
    await type('Confirmar contraseña', 'otra-contraseña');
    await press('Confirmar');

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeTruthy();
    expect(repo.resetPassword).not.toHaveBeenCalled();
  });

  it('verifica el código y guarda la contraseña nueva', async () => {
    repo.resetPassword.mockResolvedValue(OK);
    await renderScreen(<ResetPasswordScreen />, 'ana@mail.com');
    await type('Código', '123456');
    await type('Contraseña', 'contraseña-nueva');
    await type('Confirmar contraseña', 'contraseña-nueva');
    await press('Confirmar');

    expect(repo.resetPassword).toHaveBeenCalledWith('ana@mail.com', {
      code: '123456',
      password: 'contraseña-nueva',
      confirmPassword: 'contraseña-nueva',
    });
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
