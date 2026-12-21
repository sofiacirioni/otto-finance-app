import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Ingresá un mail válido.' }));

/** Contraseña nueva. Supabase guarda un hash bcrypt, que solo usa los primeros 72 bytes. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    error: `La contraseña tiene que tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
  })
  .max(PASSWORD_MAX_LENGTH, {
    error: `La contraseña puede tener hasta ${PASSWORD_MAX_LENGTH} caracteres.`,
  });

/** En el login solo se pide que no esté vacía: no se adelantan las reglas de la contraseña. */
const currentPasswordSchema = z.string().min(1, { error: 'Ingresá tu contraseña.' });

/** El largo del código se configura en Supabase (Email OTP Length = 6). */
export const OTP_CODE_LENGTH = 6;

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { error: `El código son ${OTP_CODE_LENGTH} números.` });

/** `true` cuando el texto ya es un código completo: la pantalla lo verifica sin esperar el botón. */
export function isCompleteCode(text: string): boolean {
  return otpCodeSchema.safeParse(text).success;
}

/** Espera antes de poder pedir otro código. */
export const RESEND_COOLDOWN_SECONDS = 30;

/** Segundos que faltan hasta `endsAt` (ms), redondeados hacia arriba; nunca negativos. */
export function secondsUntil(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export const signInSchema = z.object({ email: emailSchema, password: currentPasswordSchema });
export const signUpSchema = z.object({ email: emailSchema, password: newPasswordSchema });
export const recoverSchema = z.object({ email: emailSchema });
export const verifyCodeSchema = z.object({ code: otpCodeSchema });
/** Nueva contraseña, después de verificar el código de recuperación. */
export const resetPasswordSchema = z
  .object({ password: newPasswordSchema, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    error: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type RecoverInput = z.infer<typeof recoverSchema>;
export type VerifyCodeInput = z.infer<typeof verifyCodeSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** Errores por campo: el primero de cada uno, listo para el `error` del `TextArea`. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type FormValidation<T> =
  { ok: true; value: T } | { ok: false; errors: FieldErrors<Extract<keyof T, string>> };

export function validateForm<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  input: Record<Extract<keyof T, string>, string>,
): FormValidation<T> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };

  const errors: FieldErrors<Extract<keyof T, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as Extract<keyof T, string> | undefined;
    if (field !== undefined && errors[field] === undefined) errors[field] = issue.message;
  }
  return { ok: false, errors };
}
