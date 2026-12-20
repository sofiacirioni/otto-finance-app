import type { AuthError, Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

import { classifyAuthError, classifyThrown, type AuthFailure } from '../domain/auth-errors';
import type { ResetPasswordInput, SignInInput, SignUpInput } from '../domain/credentials';

export type AuthResult = { ok: true } | { ok: false; failure: AuthFailure };

const OK: AuthResult = { ok: true };

function fromError(error: AuthError | null): AuthResult {
  return error ? { ok: false, failure: classifyAuthError(error) } : OK;
}

/** Corre un pedido a Supabase y convierte también lo que se lance en un `AuthResult`. */
async function run(request: () => Promise<AuthResult>): Promise<AuthResult> {
  try {
    return await request();
  } catch (thrown) {
    return { ok: false, failure: classifyThrown(thrown) };
  }
}

export function signIn({ email, password }: SignInInput): Promise<AuthResult> {
  return run(async () =>
    fromError((await supabase.auth.signInWithPassword({ email, password })).error),
  );
}

/** Códigos con los que Supabase diría que el mail ya tiene cuenta. */
const EXISTING_ACCOUNT_CODES = new Set(['user_already_exists', 'email_exists']);

/**
 * Crea la cuenta y Supabase manda el código de confirmación (plantilla Confirm signup).
 * Nunca revela si el mail ya tiene cuenta (enumeración de cuentas, ADR 0007): en ese caso
 * Supabase devuelve un usuario sin identidades y no manda código, y acá se responde igual
 * que con un mail nuevo.
 */
export function signUp({ email, password }: SignUpInput): Promise<AuthResult> {
  return run(async () => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error && EXISTING_ACCOUNT_CODES.has(error.code ?? '')) return OK;
    return fromError(error);
  });
}

/** Verifica el código de confirmación; si es correcto, Supabase inicia la sesión. */
export function verifySignupCode(email: string, code: string): Promise<AuthResult> {
  return run(async () =>
    fromError((await supabase.auth.verifyOtp({ email, token: code, type: 'email' })).error),
  );
}

export function resendSignupCode(email: string): Promise<AuthResult> {
  return run(async () => fromError((await supabase.auth.resend({ email, type: 'signup' })).error));
}

/** Manda el código para restablecer la contraseña (plantilla Reset password). */
export function sendRecoveryCode(email: string): Promise<AuthResult> {
  return run(async () => fromError((await supabase.auth.resetPasswordForEmail(email)).error));
}

/**
 * Verifica el código de recuperación (inicia la sesión) y guarda la contraseña nueva. Si ya hay
 * sesión, el código se usó en un intento anterior en el que falló `updateUser`: solo se reintenta
 * guardar la contraseña.
 */
export function resetPassword(
  email: string,
  { code, password }: Pick<ResetPasswordInput, 'code' | 'password'>,
): Promise<AuthResult> {
  return run(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
      if (error) return fromError(error);
    }
    return fromError((await supabase.auth.updateUser({ password })).error);
  });
}

export function signOut(): Promise<AuthResult> {
  return run(async () => fromError((await supabase.auth.signOut()).error));
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onSessionChange(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
