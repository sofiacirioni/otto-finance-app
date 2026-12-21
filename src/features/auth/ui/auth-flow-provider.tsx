import { createContext, use, useCallback, useMemo, useState, type PropsWithChildren } from 'react';

/** Para qué se pidió el código: confirmar la cuenta nueva o restablecer la contraseña. */
export type CodeFlow = 'signup' | 'recovery';

type AuthFlowContextValue = {
  /** Mail al que se mandó el código. */
  email: string;
  flow: CodeFlow;
  /** Se llama al mandar el código, antes de pasar a la pantalla de verificación. */
  startCodeFlow: (flow: CodeFlow, email: string) => void;
};

const AuthFlowContext = createContext<AuthFlowContextValue | null>(null);

export function useAuthFlow(): AuthFlowContextValue {
  const value = use(AuthFlowContext);
  if (!value) throw new Error('useAuthFlow debe usarse dentro de <AuthFlowProvider />');
  return value;
}

/**
 * Pasa el mail y el flujo entre las pantallas de acceso en memoria: como parámetro de la ruta
 * el mail quedaría en la URL en web. Ver ADR 0007.
 */
export function AuthFlowProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<{ email: string; flow: CodeFlow }>({
    email: '',
    flow: 'signup',
  });
  const startCodeFlow = useCallback(
    (flow: CodeFlow, email: string) => setState({ flow, email }),
    [],
  );
  const value = useMemo(() => ({ ...state, startCodeFlow }), [state, startCodeFlow]);
  return <AuthFlowContext value={value}>{children}</AuthFlowContext>;
}
