// Clasifica los errores de Supabase Auth para decidir cómo mostrarlos.
// https://supabase.com/docs/guides/auth/debugging/error-codes

export type AuthField = 'email' | 'password' | 'code';

export type AuthFailure =
  /** Se muestra en el `TextArea` del campo. */
  | { kind: 'field'; field: AuthField; message: string }
  /** Se muestra en el formulario, sin un campo concreto. */
  | { kind: 'form'; message: string }
  /** Login con un mail que todavía no confirmó la cuenta. */
  | { kind: 'unconfirmed' }
  /** Sin conexión o servidor caído: `StateView` Offline con Reintentar. */
  | { kind: 'network' }
  /** Cualquier otro: `StateView` Error con Reintentar. */
  | { kind: 'unexpected' };

/** Lo que importa de un `AuthError` de supabase-js, sin depender de la librería. */
export type AuthErrorLike = { name?: string; code?: string; status?: number };

const FIELD_ERRORS: Record<string, { field: AuthField; message: string }> = {
  invalid_credentials: { field: 'password', message: 'El mail o la contraseña no son correctos.' },
  email_address_invalid: { field: 'email', message: 'Ese mail no es válido.' },
  weak_password: {
    field: 'password',
    message: 'Esa contraseña es fácil de adivinar. Probá con una más larga.',
  },
  same_password: {
    field: 'password',
    message: 'La contraseña nueva tiene que ser distinta de la anterior.',
  },
  otp_expired: { field: 'code', message: 'El código venció o no es correcto. Pedí uno nuevo.' },
};

const FORM_ERRORS: Record<string, string> = {
  over_email_send_rate_limit:
    'Pediste muchos códigos seguidos. Esperá unos minutos y probá de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  signup_disabled: 'El registro de cuentas nuevas está deshabilitado.',
};

export function classifyAuthError(error: AuthErrorLike): AuthFailure {
  // supabase-js lanza AuthRetryableFetchError cuando el pedido no llega (status 0) o el
  // servidor no responde (502, 503, 504).
  if (error.name === 'AuthRetryableFetchError') return { kind: 'network' };
  if (error.code === 'email_not_confirmed') return { kind: 'unconfirmed' };

  const field = error.code ? FIELD_ERRORS[error.code] : undefined;
  if (field) return { kind: 'field', ...field };

  const form = error.code ? FORM_ERRORS[error.code] : undefined;
  if (form) return { kind: 'form', message: form };

  return { kind: 'unexpected' };
}

/** Un error lanzado (no devuelto) por supabase-js: si es de red, Offline; si no, inesperado. */
export function classifyThrown(thrown: unknown): AuthFailure {
  // supabase-js ya convierte las fallas de fetch en AuthRetryableFetchError. Un TypeError
  // cualquiera puede ser un bug: no se toma como falta de conexión.
  const name = thrown instanceof Error ? thrown.name : undefined;
  return name === 'AuthRetryableFetchError' ? { kind: 'network' } : { kind: 'unexpected' };
}
