import type { Session } from '@supabase/supabase-js';
import { act, render } from '@testing-library/react-native';
import { useEffect } from 'react';

import * as auth from '../../data/auth-repository';
import type { AuthResult } from '../../data/auth-repository';
import { SessionProvider, useSession } from '../session-provider';

jest.mock('../../data/auth-repository', () => ({
  resetPassword: jest.fn(),
  signOut: jest.fn(),
  getSession: jest.fn(),
  onSessionChange: jest.fn(),
}));

const repo = jest.mocked(auth);
const session = { access_token: 'token' } as Session;
const input = { code: '123456', password: 'contraseña-nueva' };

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

beforeEach(() => {
  jest.clearAllMocks();
  repo.getSession.mockResolvedValue(null);
  repo.onSessionChange.mockReturnValue(() => {});
});

describe('SessionProvider: recuperación de contraseña', () => {
  it('mantiene isRecoveringPassword durante el pedido y lo baja al terminar bien', async () => {
    const request = deferred<AuthResult>();
    repo.resetPassword.mockReturnValue(request.promise);
    await render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    expect(probe.value.isRecoveringPassword).toBe(false);

    let result: Promise<AuthResult>;
    await act(async () => {
      result = probe.value.resetPassword('ana@mail.com', input);
    });
    expect(probe.value.isRecoveringPassword).toBe(true);

    await act(async () => {
      request.resolve({ ok: true });
      await result;
    });
    expect(repo.resetPassword).toHaveBeenCalledWith('ana@mail.com', input);
    expect(probe.value.isRecoveringPassword).toBe(false);
  });

  it('si falla con la sesión ya iniciada, sigue en recuperación para reintentar', async () => {
    repo.resetPassword.mockResolvedValue({
      ok: false,
      failure: { kind: 'field', field: 'password', message: 'Igual a la anterior.' },
    });
    await render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    repo.getSession.mockResolvedValue(session);

    await act(async () => {
      await probe.value.resetPassword('ana@mail.com', input);
    });
    expect(probe.value.isRecoveringPassword).toBe(true);

    await act(async () => probe.value.endPasswordRecovery());
    expect(probe.value.isRecoveringPassword).toBe(false);
  });

  it('si el código falla (sin sesión), deja de estar en recuperación', async () => {
    repo.resetPassword.mockResolvedValue({
      ok: false,
      failure: { kind: 'field', field: 'code', message: 'El código venció.' },
    });
    await render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );

    await act(async () => {
      await probe.value.resetPassword('ana@mail.com', input);
    });
    expect(probe.value.isRecoveringPassword).toBe(false);
  });
});
