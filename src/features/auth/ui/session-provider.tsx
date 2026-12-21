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
   * `true` desde que se verifica el código de recuperación hasta que se guarda la contraseña
   * nueva: el código inicia la sesión, pero las pantallas de acceso tienen que seguir visibles
   * para la pantalla Nueva contraseña. Ver ADR 0007.
   */
  isRecoveringPassword: boolean;
  verifyRecoveryCode: (email: string, code: string) => Promise<AuthResult>;
  /** Guarda la contraseña nueva y termina la recuperación: la app pasa al home. */
  updatePassword: (input: Pick<ResetPasswordInput, 'password'>) => Promise<AuthResult>;
  /** Deja la recuperación a medias (la persona sale de Nueva contraseña). */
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

  const verifyRecoveryCode = useCallback<SessionContextValue['verifyRecoveryCode']>(
    async (email, code) => {
      // Antes del pedido: la sesión que crea verifyOtp no tiene que cambiar de pantalla.
      setIsRecoveringPassword(true);
      const result = await auth.verifyRecoveryCode(email, code);
      // Con el código mal no se inició ninguna sesión: no hay nada que retener.
      if (!result.ok) setIsRecoveringPassword(false);
      return result;
    },
    [],
  );

  const updatePassword = useCallback<SessionContextValue['updatePassword']>(async (input) => {
    const result = await auth.updatePassword(input);
    // Si falla (por ejemplo, la misma contraseña de antes), la persona sigue para reintentar.
    if (result.ok) setIsRecoveringPassword(false);
    return result;
  }, []);

  const endPasswordRecovery = useCallback(() => setIsRecoveringPassword(false), []);

  const value = useMemo(
    () => ({
      session,
      isLoading,
      isRecoveringPassword,
      verifyRecoveryCode,
      updatePassword,
      endPasswordRecovery,
      signOut: auth.signOut,
    }),
    [
      session,
      isLoading,
      isRecoveringPassword,
      verifyRecoveryCode,
      updatePassword,
      endPasswordRecovery,
    ],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
