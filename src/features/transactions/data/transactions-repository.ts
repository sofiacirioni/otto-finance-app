import { z } from 'zod';

import { classifyLedgerError, type PostgrestErrorLike } from '@/lib/ledger-errors';
import { supabase } from '@/lib/supabase';

import {
  pickableCategoryKinds,
  type MovementCategory,
  type MovementPayload,
} from '../domain/movement';
import { transactionErrorMessage } from '../domain/transaction-errors';

/** Cómo se muestra una falla: un mensaje junto a la tarjeta, o sin conexión / inesperado. */
export type TransactionFailure =
  { kind: 'form'; message: string } | { kind: 'network' } | { kind: 'unexpected' };

export type Result<T> = { ok: true; value: T } | { ok: false; failure: TransactionFailure };

const UNEXPECTED = { ok: false, failure: { kind: 'unexpected' } } as const;

function failed(
  error: PostgrestErrorLike,
  status: number,
): { ok: false; failure: TransactionFailure } {
  // En desarrollo, el error real va a la consola de Metro: la pantalla solo muestra el mensaje.
  if (__DEV__) console.warn('[movimientos] Supabase respondió con un error', status, error);
  const failure = classifyLedgerError({ ...error, status });
  if (failure === 'network') return { ok: false, failure: { kind: 'network' } };
  const message = transactionErrorMessage(failure, 'register');
  return { ok: false, failure: message ? { kind: 'form', message } : { kind: 'unexpected' } };
}

async function run<T>(request: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await request();
  } catch (thrown) {
    if (__DEV__) console.warn('[movimientos] Falló un pedido', thrown);
    return UNEXPECTED;
  }
}

const categoryRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum([...pickableCategoryKinds, 'conversion']),
});

export type MovementCategories = {
  categories: MovementCategory[];
  conversionCategoryId: string | null;
};

/**
 * Categorías activas para elegir (gasto e ingreso, en orden alfabético) y la de conversión del
 * usuario, que la tarjeta usa sola en un cambio de moneda.
 */
export function listMovementCategories(): Promise<Result<MovementCategories>> {
  return run(async () => {
    const { data, error, status } = await supabase
      .from('categories')
      .select('id, name, kind')
      .is('archived_at', null)
      .in('kind', [...pickableCategoryKinds, 'conversion'])
      .order('name', { ascending: true });
    if (error) return failed(error, status);

    const rows = z.array(categoryRowSchema).safeParse(data);
    if (!rows.success) return UNEXPECTED;

    const categories: MovementCategory[] = [];
    let conversionCategoryId: string | null = null;
    for (const row of rows.data) {
      if (row.kind === 'conversion') conversionCategoryId = row.id;
      else categories.push({ id: row.id, name: row.name, kind: row.kind });
    }
    return { ok: true, value: { categories, conversionCategoryId } };
  });
}

/** Guarda un movimiento confirmado por el usuario. Devuelve el id de la transacción. */
export function registerMovement(payload: MovementPayload): Promise<Result<string>> {
  return run(async () => {
    const { data, error, status } = await supabase.rpc('registrar_transaccion', {
      p_occurred_at: payload.occurredAt,
      p_description: payload.description,
      p_entries: payload.entries,
      p_source: 'manual',
    });
    if (error) return failed(error, status);
    const id = z.uuid().safeParse(data);
    return id.success ? { ok: true, value: id.data } : UNEXPECTED;
  });
}
