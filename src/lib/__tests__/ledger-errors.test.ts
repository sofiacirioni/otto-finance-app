import { classifyLedgerError } from '../ledger-errors';

describe('classifyLedgerError', () => {
  it.each([
    ['otto:account_archived', 'account_archived'],
    ['otto:account_not_found', 'account_not_found'],
    ['otto:transaction_not_found', 'transaction_not_found'],
    ['otto:unbalanced', 'unbalanced'],
    ['otto:min_entries', 'unbalanced'],
    ['otto:no_account_entry', 'unbalanced'],
  ])('lee el hint %s', (hint, expected) => {
    expect(classifyLedgerError({ code: 'P0001', hint, status: 400 })).toBe(expected);
  });

  it('un único repetido (23505) es duplicate', () => {
    expect(classifyLedgerError({ code: '23505', hint: null, status: 409 })).toBe('duplicate');
  });

  it('status 0 es falta de conexión', () => {
    expect(classifyLedgerError({ code: '', hint: '', status: 0 })).toBe('network');
  });

  it('cualquier otro es inesperado', () => {
    expect(classifyLedgerError({ code: '42501', hint: null, status: 403 })).toBe('unexpected');
  });
});
