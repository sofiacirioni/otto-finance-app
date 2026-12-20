import { createContext, use, useMemo, useState, type PropsWithChildren } from 'react';

type AuthFlowContextValue = {
  /** Mail que se está registrando o recuperando, para las pantallas del código. */
  email: string;
  setEmail: (email: string) => void;
};

const AuthFlowContext = createContext<AuthFlowContextValue | null>(null);

export function useAuthFlow(): AuthFlowContextValue {
  const value = use(AuthFlowContext);
  if (!value) throw new Error('useAuthFlow debe usarse dentro de <AuthFlowProvider />');
  return value;
}

/**
 * Pasa el mail entre las pantallas de acceso en memoria: como parámetro de la ruta quedaría
 * en la URL en web. Ver ADR 0007.
 */
export function AuthFlowProvider({ children }: PropsWithChildren) {
  const [email, setEmail] = useState('');
  const value = useMemo(() => ({ email, setEmail }), [email]);
  return <AuthFlowContext value={value}>{children}</AuthFlowContext>;
}
