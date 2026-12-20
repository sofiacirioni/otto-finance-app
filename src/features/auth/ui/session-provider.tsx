import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import * as auth from '../data/auth-repository';
import type { AuthResult } from '../data/auth-repository';
import type { ResetPasswordInput } from '../domain/credentials';

type SessionContextValue = {
  session: Session | null;
  isLoading: boolean;
  /**
   * `true` mientras se restablece la contraseña: verificar el código inicia la sesión antes de
   * guardar la contraseña nueva, y las pantallas de acceso tienen que seguir visibles. Ver ADR 0007.
   */
  isRecoveringPassword: boolean;
  resetPassword: (
    email: string,
    input: Pick<ResetPasswordInput, 'code' | 'password'>,
  ) => Promise<AuthResult>;
  /** Deja la recuperación a medias (la persona sale de la pantalla). */
  endPasswordRecovery: () => void;
  signOut: typeof auth.signOut;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession debe usarse dentro de <SessionProvider />');
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);

  useEffect(() => {
    let active = true;
    auth
      .getSession()
      .then((s) => {
        if (active) setSession(s);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    const unsubscribe = auth.onSessionChange((s) => setSession(s));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const resetPassword = useCallback<SessionContextValue['resetPassword']>(async (email, input) => {
    // Antes del pedido: la sesión que crea verifyOtp no tiene que cambiar de pantalla.
    setIsRecoveringPassword(true);
    const result = await auth.resetPassword(email, input);
    // Si falló pero el código ya inició la sesión, la persona se queda para reintentar.
    if (result.ok || !(await auth.getSession())) setIsRecoveringPassword(false);
    return result;
  }, []);

  const endPasswordRecovery = useCallback(() => setIsRecoveringPassword(false), []);

  const value = useMemo(
    () => ({
      session,
      isLoading,
      isRecoveringPassword,
      resetPassword,
      endPasswordRecovery,
      signOut: auth.signOut,
    }),
    [session, isLoading, isRecoveringPassword, resetPassword, endPasswordRecovery],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
