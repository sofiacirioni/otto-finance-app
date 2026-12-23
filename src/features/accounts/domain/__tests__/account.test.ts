import {
  accountFailure,
  openingBalanceFromInput,
  openingBalanceLabel,
  openingInputFromBalance,
  splitByArchived,
  validateAccountForm,
  type Account,
} from '../account';

const form = { name: 'Banco', type: 'bank', currency: 'ARS', openingBalance: '' } as const;

describe('validateAccountForm', () => {
  it('limpia el nombre y pasa el saldo a centavos', () => {
    const result = validateAccountForm({ ...form, name: '  Banco  ', openingBalance: '1.234,56' });
    expect(result).toEqual({
      ok: true,
      value: { name: 'Banco', type: 'bank', currency: 'ARS', openingBalance: 123456 },
    });
  });

  it('sin saldo inicial es 0', () => {
    const result = validateAccountForm(form);
    expect(result.ok && result.value.openingBalance).toBe(0);
  });

  it('en una tarjeta, lo que se debe se guarda como saldo negativo', () => {
    const result = validateAccountForm({ ...form, type: 'credit_card', openingBalance: '30.000' });
    expect(result.ok && result.value.openingBalance).toBe(-3000000);
  });

  it('pide un nombre', () => {
    expect(validateAccountForm({ ...form, name: '   ' })).toEqual({
      ok: false,
      errors: { name: 'Poné un nombre para la cuenta.' },
    });
  });

  it('no acepta más de 60 caracteres', () => {
    const result = validateAccountForm({ ...form, name: 'a'.repeat(61) });
    expect(result.ok ? null : result.errors.name).toBe('Usá hasta 60 caracteres.');
  });

  it.each(['abc', '-100', '1,234'])('rechaza el monto "%s"', (openingBalance) => {
    const result = validateAccountForm({ ...form, openingBalance });
    expect(result.ok ? null : result.errors.openingBalance).toBe(
      'Escribí un monto, por ejemplo 1.234,56.',
    );
  });
});

describe('saldo inicial de una tarjeta', () => {
  it('cambia la pregunta del campo', () => {
    expect(openingBalanceLabel('credit_card')).toBe('¿Cuánto debés?');
    expect(openingBalanceLabel('bank')).toBe('Saldo actual de la cuenta');
  });

  it('el campo muestra la deuda en positivo', () => {
    expect(openingInputFromBalance('credit_card', -3000000)).toBe(3000000);
    expect(openingInputFromBalance('bank', 3000000)).toBe(3000000);
  });

  it('ida y vuelta da lo mismo', () => {
    for (const type of ['bank', 'credit_card'] as const) {
      const saved = openingBalanceFromInput(type, 5000);
      expect(openingInputFromBalance(type, saved)).toBe(5000);
    }
  });
});

describe('accountFailure', () => {
  it('un nombre repetido es un error del campo nombre', () => {
    expect(accountFailure('duplicate')).toEqual({
      kind: 'field',
      field: 'name',
      message: 'Ya tenés una cuenta activa con ese nombre.',
    });
  });

  it('una cuenta archivada pide desarchivarla', () => {
    expect(accountFailure('account_archived')).toEqual({
      kind: 'form',
      message: 'Desarchivá la cuenta para editarla.',
    });
  });

  it('sin conexión es network', () => {
    expect(accountFailure('network')).toEqual({ kind: 'network' });
  });
});

describe('splitByArchived', () => {
  const account = (id: string, archivedAt: string | null): Account => ({
    id,
    name: id,
    type: 'cash',
    currency: 'ARS',
    archivedAt,
    balance: 0,
  });

  it('separa activas y archivadas manteniendo el orden', () => {
    const a = account('a', null);
    const b = account('b', '2026-12-21T00:00:00Z');
    const c = account('c', null);
    expect(splitByArchived([a, b, c])).toEqual({ active: [a, c], archived: [b] });
  });
});
