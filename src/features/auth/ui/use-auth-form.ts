import { useCallback, useRef, useState } from 'react';
import type { z } from 'zod';

import type { AuthResult } from '../data/auth-repository';
import { validateForm } from '../domain/credentials';

/** Falla que reemplaza el formulario por un `StateView` con Reintentar. */
export type BlockingFailure = { kind: 'network' | 'unexpected'; retry: () => void };

type Handlers = { onSuccess?: () => void };

/**
 * Estado de un formulario de acceso: valores, errores por campo (validación con Zod y errores de
 * Supabase), mensaje del formulario, envío en curso y fallas de conexión con Reintentar.
 */
export function useAuthForm<T extends Record<string, unknown>>(
  schema: z.ZodType<T>,
  initialValues: Record<Extract<keyof T, string>, string>,
) {
  type Field = Extract<keyof T, string>;
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'info' } | null>(null);
  const [pending, setPending] = useState(false);
  const [blocking, setBlocking] = useState<BlockingFailure | null>(null);
  const pendingRef = useRef(false);

  /** Cambia un campo y borra su error: el mensaje ya no corresponde a lo escrito. */
  const setValue = useCallback((field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
    setMessage(null);
  }, []);

  /** Corre una acción contra Supabase y muestra el resultado. Reintentar la repite igual. */
  async function run(action: () => Promise<AuthResult>, handlers: Handlers = {}) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setBlocking(null);
    setMessage(null);
    const result = await action();
    pendingRef.current = false;
    setPending(false);

    if (result.ok) {
      handlers.onSuccess?.();
      return;
    }
    const { failure } = result;
    switch (failure.kind) {
      case 'field':
        if (failure.field in initialValues)
          setErrors((current) => ({ ...current, [failure.field]: failure.message }));
        else setMessage({ text: failure.message, tone: 'error' });
        break;
      case 'form':
        setMessage({ text: failure.message, tone: 'error' });
        break;
      case 'network':
      case 'unexpected':
        setBlocking({ kind: failure.kind, retry: () => void run(action, handlers) });
        break;
      case 'unconfirmed':
        setMessage({
          text: 'Confirmá tu cuenta con el código que te enviamos por mail.',
          tone: 'error',
        });
        break;
    }
  }

  /**
   * Valida con el schema y, si está bien, corre la acción con los valores limpios. `override`
   * sirve para enviar lo recién escrito, que todavía no está en el estado (avance automático).
   */
  function submit(
    action: (value: T) => Promise<AuthResult>,
    handlers?: Handlers,
    override?: Partial<Record<Field, string>>,
  ) {
    const validation = validateForm(schema, { ...values, ...override });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    void run(() => action(validation.value), handlers);
  }

  return {
    values,
    setValue,
    errors: errors as Partial<Record<Field, string>>,
    message,
    showMessage: (text: string, tone: 'error' | 'info') => setMessage({ text, tone }),
    pending,
    blocking,
    /** Vuelve al formulario desde el `StateView`. */
    dismissBlocking: () => setBlocking(null),
    submit,
    run,
  };
}
