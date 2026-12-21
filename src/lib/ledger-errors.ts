/**
 * Errores que devuelven las funciones del libro (registrar/editar/anular transacciones, crear/
 * editar/archivar cuentas). La base los marca con un `hint` `otto:*` (ADR 0002 y 0008); cada
 * feature decide qué texto mostrar.
 */
export type LedgerFailure =
  | 'account_archived'
  | 'account_not_found'
  | 'transaction_not_found'
  | 'unbalanced'
  /** Choca con un único: por ejemplo, otra cuenta activa con el mismo nombre. */
  | 'duplicate'
  /** El pedido no llegó o no hubo respuesta. */
  | 'network'
  | 'unexpected';

/** Lo que importa de un `PostgrestError` y del status de la respuesta. */
export type PostgrestErrorLike = { code?: string; hint?: string | null; status?: number };

const HINTS: Record<string, LedgerFailure> = {
  'otto:account_archived': 'account_archived',
  'otto:account_not_found': 'account_not_found',
  'otto:transaction_not_found': 'transaction_not_found',
  'otto:unbalanced': 'unbalanced',
  'otto:min_entries': 'unbalanced',
  'otto:no_account_entry': 'unbalanced',
};

export function classifyLedgerError(error: PostgrestErrorLike): LedgerFailure {
  // postgrest-js devuelve status 0 cuando el fetch falla (sin conexión, timeout).
  if (error.status === 0) return 'network';
  const fromHint = error.hint ? HINTS[error.hint] : undefined;
  if (fromHint) return fromHint;
  if (error.code === '23505') return 'duplicate';
  return 'unexpected';
}
