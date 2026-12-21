import { act, render } from '@testing-library/react-native';
import { useEffect } from 'react';

import * as auth from '../../data/auth-repository';
import type { AuthResult } from '../../data/auth-repository';
import { SessionProvider, useSession } from '../session-provider';

jest.mock('../../data/auth-repository', () => ({
  verifyRecoveryCode: jest.fn(),
  updatePassword: jest.fn(),
  signOut: jest.fn(),
  getSession: jest.fn(),
  onSessionChange: jest.fn(),
}));

const repo = jest.mocked(auth);
const passwordInput = { password: 'contraseña-nueva' };

const probe = {} as { value: ReturnType<typeof useSession> };
/** Guarda el contexto de cada render (en un efecto: el render no tiene efectos secundarios). */
function Probe() {
  const value = useSession();
  useEffect(() => {
    probe.value = value;
  });
  return null;
}

/** Promesa que se resuelve desde el test, para ver el estado durante el pedido. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

async function renderProvider() {
  await render(
    <SessionProvider>
      <Probe />
    </SessionProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  repo.getSession.mockResolvedValue(null);
  repo.onSessionChange.mockReturnValue(() => {});
});

describe('SessionProvider: recuperación de contraseña', () => {
  it('retiene las pantallas de acceso desde antes de verificar el código', async () => {
    const request = deferred<AuthResult>();
    repo.verifyRecoveryCode.mockReturnValue(request.promise);
    await renderProvider();
    expect(probe.value.isRecoveringPassword).toBe(false);

    let result: Promise<AuthResult>;
    await act(async () => {
      result = probe.value.verifyRecoveryCode('ana@mail.com', '123456');
    });
    // Durante el pedido: la sesión que crea verifyOtp no tiene que cambiar de pantalla.
    expect(probe.value.isRecoveringPassword).toBe(true);

    await act(async () => {
      request.resolve({ ok: true });
      await result;
    });
    expect(repo.verifyRecoveryCode).toHaveBeenCalledWith('ana@mail.com', '123456');
    expect(probe.value.isRecoveringPassword).toBe(true);
  });

  it('con el código mal deja de retener', async () => {
    repo.verifyRecoveryCode.mockResolvedValue({
      ok: false,
      failure: { kind: 'field', field: 'code', message: 'El código venció.' },
    });
    await renderProvider();
    await act(async () => {
      await probe.value.verifyRecoveryCode('ana@mail.com', '000000');
    });
    expect(probe.value.isRecoveringPassword).toBe(false);
  });

  it('al guardar la contraseña nueva termina la recuperación', async () => {
    repo.verifyRecoveryCode.mockResolvedValue({ ok: true });
    repo.updatePassword.mockResolvedValue({ ok: true });
    await renderProvider();
    await act(async () => {
      await probe.value.verifyRecoveryCode('ana@mail.com', '123456');
    });
    await act(async () => {
      await probe.value.updatePassword(passwordInput);
    });
    expect(repo.updatePassword).toHaveBeenCalledWith(passwordInput);
    expect(probe.value.isRecoveringPassword).toBe(false);
  });

  it('si guardar falla, sigue en recuperación para reintentar', async () => {
    repo.verifyRecoveryCode.mockResolvedValue({ ok: true });
    repo.updatePassword.mockResolvedValue({
      ok: false,
      failure: { kind: 'field', field: 'password', message: 'Igual a la anterior.' },
    });
    await renderProvider();
    await act(async () => {
      await probe.value.verifyRecoveryCode('ana@mail.com', '123456');
    });
    await act(async () => {
      await probe.value.updatePassword(passwordInput);
    });
    expect(probe.value.isRecoveringPassword).toBe(true);

    await act(async () => probe.value.endPasswordRecovery());
    expect(probe.value.isRecoveringPassword).toBe(false);
  });
});
