import type { LedgerFailure } from '@/lib/ledger-errors';

/**
 * Texto para mostrar cuando falla registrar, editar o anular un movimiento. `null` para las
 * fallas que no son un mensaje sino una pantalla (sin conexión o error inesperado, con
 * Reintentar). `action` distingue el alta (Registrar) de la edición de un movimiento guardado.
 */
export function transactionErrorMessage(
  failure: LedgerFailure,
  action: 'register' | 'edit' = 'edit',
): string | null {
  switch (failure) {
    case 'account_archived':
      return action === 'register'
        ? 'Esa cuenta está archivada. Elegí otra.'
        : 'Desarchivá la cuenta para editar este movimiento.';
    case 'account_not_found':
      return 'Esa cuenta ya no existe.';
    case 'transaction_not_found':
      return 'Este movimiento ya no existe o fue anulado.';
    case 'unbalanced':
      return 'Los montos del movimiento no cierran. Revisalos y probá de nuevo.';
    case 'duplicate':
      return 'Este movimiento ya estaba registrado.';
    case 'network':
    case 'unexpected':
      return null;
  }
}
