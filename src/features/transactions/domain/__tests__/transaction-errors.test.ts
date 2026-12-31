import { classifyLedgerError } from '@/lib/ledger-errors';

import { transactionErrorMessage } from '../transaction-errors';

describe('transactionErrorMessage', () => {
  it('pide desarchivar la cuenta para editar un movimiento de una cuenta archivada', () => {
    const failure = classifyLedgerError({ code: 'P0001', hint: 'otto:account_archived' });
    expect(transactionErrorMessage(failure)).toBe(
      'Desarchivá la cuenta para editar este movimiento.',
    );
  });

  it('al registrar en una cuenta recién archivada, pide elegir otra', () => {
    expect(transactionErrorMessage('account_archived', 'register')).toBe(
      'Esa cuenta está archivada. Elegí otra.',
    );
  });

  it('sin conexión o error inesperado no es un mensaje: va a una pantalla con Reintentar', () => {
    expect(transactionErrorMessage('network')).toBeNull();
    expect(transactionErrorMessage('unexpected')).toBeNull();
  });
});
