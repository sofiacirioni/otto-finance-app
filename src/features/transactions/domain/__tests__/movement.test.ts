import {
  categoriesFor,
  conversionPair,
  conversionRateLabel,
  dayKey,
  dayLabel,
  destinationAccounts,
  emptyMovement,
  noonOf,
  occurredAtFor,
  previousDay,
  validateMovement,
  withAccount,
  withType,
  type LedgerEntry,
  type MovementContext,
  type MovementFormInput,
} from '../movement';

const ids = {
  bank: '00000000-0000-4000-8000-000000000001',
  wallet: '00000000-0000-4000-8000-000000000002',
  usd: '00000000-0000-4000-8000-000000000003',
  card: '00000000-0000-4000-8000-000000000004',
  groceries: '00000000-0000-4000-8000-0000000000a1',
  salary: '00000000-0000-4000-8000-0000000000a2',
  conversion: '00000000-0000-4000-8000-0000000000a3',
};

// 26 de diciembre de 2026, 18:30 en la zona del dispositivo.
const now = new Date(2026, 11, 26, 18, 30);

const context: MovementContext = {
  accounts: [
    { id: ids.bank, name: 'Banco', currency: 'ARS' },
    { id: ids.wallet, name: 'Mercado Pago', currency: 'ARS' },
    { id: ids.usd, name: 'Dólares', currency: 'USD' },
    { id: ids.card, name: 'Tarjeta', currency: 'ARS' },
  ],
  categories: [
    { id: ids.groceries, name: 'Supermercado', kind: 'expense' },
    { id: ids.salary, name: 'Sueldo', kind: 'income' },
  ],
  conversionCategoryId: ids.conversion,
  now,
};

function form(overrides: Partial<MovementFormInput>): MovementFormInput {
  return { ...emptyMovement(now), ...overrides };
}

/** Suma de los asientos por moneda: la doble partida exige cero en cada una. */
function totalsByCurrency(entries: LedgerEntry[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const e of entries) totals[e.currency] = (totals[e.currency] ?? 0) + e.amount;
  return totals;
}

/** Cuánto cambia el saldo de una cuenta con estos asientos. */
function accountDelta(entries: LedgerEntry[], accountId: string): number {
  return entries
    .filter((e) => 'account_id' in e && e.account_id === accountId)
    .reduce((sum, e) => sum + e.amount, 0);
}

function expectValid(input: MovementFormInput) {
  const result = validateMovement(input, context);
  if (!result.ok) throw new Error(`Esperaba válido: ${JSON.stringify(result)}`);
  return result.value;
}

function expectErrors(input: MovementFormInput, ctx: MovementContext = context) {
  const result = validateMovement(input, ctx);
  if (result.ok) throw new Error('Esperaba errores');
  return result;
}

describe('días', () => {
  it('dayKey usa la fecha del dispositivo', () => {
    expect(dayKey(now)).toBe('2026-12-26');
    expect(dayKey(new Date(2026, 0, 5, 0, 10))).toBe('2026-01-05');
  });

  it('noonOf rechaza días que no existen', () => {
    expect(noonOf('2026-02-30')).toBeNull();
    expect(noonOf('ayer')).toBeNull();
    expect(noonOf('2026-02-28')?.getHours()).toBe(12);
  });

  it('previousDay cruza meses y años', () => {
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });

  it('dayLabel dice Hoy, Ayer o la fecha corta', () => {
    expect(dayLabel('2026-12-26', now)).toBe('Hoy');
    expect(dayLabel('2026-12-25', now)).toBe('Ayer');
    expect(dayLabel('2026-12-12', now)).toBe('12 dic');
    expect(dayLabel('2025-09-03', now)).toBe('3 sep 2025');
  });

  it('hoy se guarda con el momento real', () => {
    expect(occurredAtFor('2026-12-26', now)).toBe(now.toISOString());
  });

  it('un día pasado se guarda a las 12:00 en la zona del dispositivo', () => {
    const saved = new Date(occurredAtFor('2026-12-20', now));
    expect(saved.getHours()).toBe(12);
    expect(saved.getMinutes()).toBe(0);
    expect(dayKey(saved)).toBe('2026-12-20');
  });
});

describe('Gasto', () => {
  it('sale de la cuenta y entra en la categoría', () => {
    const value = expectValid(
      form({ amount: '5.000', accountId: ids.wallet, categoryId: ids.groceries }),
    );
    expect(value.entries).toEqual([
      { account_id: ids.wallet, amount: -500000, currency: 'ARS' },
      { category_id: ids.groceries, amount: 500000, currency: 'ARS' },
    ]);
  });

  it('sin descripción usa el nombre de la categoría', () => {
    const value = expectValid(
      form({ amount: '100', accountId: ids.bank, categoryId: ids.groceries }),
    );
    expect(value.description).toBe('Supermercado');
  });

  it('con descripción la usa, sin espacios de más', () => {
    const value = expectValid(
      form({
        amount: '100',
        accountId: ids.bank,
        categoryId: ids.groceries,
        note: '  verdulería ',
      }),
    );
    expect(value.description).toBe('verdulería');
  });

  it('una compra con tarjeta aumenta la deuda', () => {
    const value = expectValid(
      form({ amount: '30.000', accountId: ids.card, categoryId: ids.groceries }),
    );
    expect(accountDelta(value.entries, ids.card)).toBe(-3000000);
  });

  it('pide monto, cuenta y categoría', () => {
    expect(expectErrors(form({})).errors).toEqual({
      amount: 'Escribí el monto.',
      accountId: 'Elegí una cuenta.',
      categoryId: 'Elegí una categoría.',
    });
  });

  it('no acepta una categoría de ingreso', () => {
    const { errors } = expectErrors(
      form({ amount: '100', accountId: ids.bank, categoryId: ids.salary }),
    );
    expect(errors.categoryId).toBe('Elegí una categoría.');
  });

  it('no acepta una cuenta que no está en la lista (archivada)', () => {
    const { errors } = expectErrors(
      form({
        amount: '100',
        accountId: '00000000-0000-4000-8000-0000000000ff',
        categoryId: ids.groceries,
      }),
    );
    expect(errors.accountId).toBe('Elegí una cuenta.');
  });

  it('no acepta montos en 0 ni mal escritos', () => {
    const base = { accountId: ids.bank, categoryId: ids.groceries };
    expect(expectErrors(form({ ...base, amount: '0' })).errors.amount).toBe(
      'El monto tiene que ser mayor a 0.',
    );
    expect(expectErrors(form({ ...base, amount: '12,345' })).errors.amount).toBe(
      'Escribí un monto, por ejemplo 1.234,56.',
    );
  });

  it('no acepta días futuros', () => {
    const { errors } = expectErrors(
      form({ amount: '100', accountId: ids.bank, categoryId: ids.groceries, day: '2026-12-27' }),
    );
    expect(errors.day).toBe('La fecha no puede ser futura.');
  });

  it('limita la descripción a 200 caracteres', () => {
    const { errors } = expectErrors(
      form({
        amount: '100',
        accountId: ids.bank,
        categoryId: ids.groceries,
        note: 'a'.repeat(201),
      }),
    );
    expect(errors.note).toBe('Usá hasta 200 caracteres.');
  });
});

describe('Ingreso', () => {
  it('sale de la categoría y entra en la cuenta', () => {
    const value = expectValid(
      form({ type: 'income', amount: '800.000', accountId: ids.bank, categoryId: ids.salary }),
    );
    expect(value.entries).toEqual([
      { account_id: ids.bank, amount: 80000000, currency: 'ARS' },
      { category_id: ids.salary, amount: -80000000, currency: 'ARS' },
    ]);
  });
});

describe('Transferencia', () => {
  it('entre cuentas de igual moneda mueve plata sin categoría', () => {
    const value = expectValid(
      form({ type: 'transfer', amount: '50.000', accountId: ids.wallet, toAccountId: ids.bank }),
    );
    expect(value.entries).toEqual([
      { account_id: ids.wallet, amount: -5000000, currency: 'ARS' },
      { account_id: ids.bank, amount: 5000000, currency: 'ARS' },
    ]);
    expect(value.description).toBe('Transferencia');
  });

  it('el pago de la tarjeta desde el banco baja la deuda', () => {
    const value = expectValid(
      form({ type: 'transfer', amount: '10.000', accountId: ids.bank, toAccountId: ids.card }),
    );
    const cardBalance = -3000000;
    expect(cardBalance + accountDelta(value.entries, ids.card)).toBe(-2000000);
    expect(accountDelta(value.entries, ids.bank)).toBe(-1000000);
    expect(value.entries.some((e) => 'category_id' in e)).toBe(false);
  });

  it('no acepta la misma cuenta como origen y destino', () => {
    const { errors } = expectErrors(
      form({ type: 'transfer', amount: '100', accountId: ids.bank, toAccountId: ids.bank }),
    );
    expect(errors.toAccountId).toBe('Elegí una cuenta distinta a la de origen.');
  });

  it('pide origen y destino', () => {
    const { errors } = expectErrors(form({ type: 'transfer', amount: '100' }));
    expect(errors).toEqual({
      accountId: 'Elegí la cuenta de origen.',
      toAccountId: 'Elegí la cuenta de destino.',
    });
  });

  it('el destino no ofrece la cuenta de origen', () => {
    expect(destinationAccounts(context.accounts, ids.bank).map((a) => a.id)).toEqual([
      ids.wallet,
      ids.usd,
      ids.card,
    ]);
  });

  it('elegir como origen la cuenta de destino vacía el destino', () => {
    const next = withAccount(form({ type: 'transfer', toAccountId: ids.bank }), ids.bank);
    expect(next.accountId).toBe(ids.bank);
    expect(next.toAccountId).toBeNull();
  });
});

describe('Cambio de moneda', () => {
  const buyDollars = form({
    type: 'transfer',
    amount: '120.000',
    incomingAmount: '100',
    accountId: ids.bank,
    toAccountId: ids.usd,
  });

  it('registra cuatro asientos con la categoría de conversión', () => {
    const value = expectValid(buyDollars);
    expect(value.entries).toEqual([
      { account_id: ids.bank, amount: -12000000, currency: 'ARS' },
      { category_id: ids.conversion, amount: 12000000, currency: 'ARS' },
      { category_id: ids.conversion, amount: -10000, currency: 'USD' },
      { account_id: ids.usd, amount: 10000, currency: 'USD' },
    ]);
    expect(value.description).toBe('Cambio de moneda');
  });

  it('los asientos suman cero en cada moneda', () => {
    expect(totalsByCurrency(expectValid(buyDollars).entries)).toEqual({ ARS: 0, USD: 0 });
  });

  it('exige el monto que entra mayor a 0', () => {
    expect(expectErrors({ ...buyDollars, incomingAmount: '' }).errors.incomingAmount).toBe(
      'Escribí cuánto entra.',
    );
    expect(expectErrors({ ...buyDollars, incomingAmount: '0' }).errors.incomingAmount).toBe(
      'El monto tiene que ser mayor a 0.',
    );
  });

  it('exige el monto que sale mayor a 0', () => {
    expect(expectErrors({ ...buyDollars, amount: '0' }).errors.amount).toBe(
      'El monto tiene que ser mayor a 0.',
    );
  });

  it('sin categoría de conversión no se puede guardar', () => {
    const result = expectErrors(buyDollars, { ...context, conversionCategoryId: null });
    expect(result.message).toMatch(/cambio de moneda/);
  });

  it('entre igual moneda no pide el segundo monto', () => {
    expect(
      conversionPair(
        { type: 'transfer', accountId: ids.bank, toAccountId: ids.wallet },
        context.accounts,
      ),
    ).toBeNull();
    expect(
      conversionPair(
        { type: 'transfer', accountId: ids.bank, toAccountId: ids.usd },
        context.accounts,
      )?.to.currency,
    ).toBe('USD');
  });

  it('calcula la cotización en pesos por dólar', () => {
    expect(
      conversionRateLabel({ cents: 12000000, currency: 'ARS' }, { cents: 10000, currency: 'USD' }),
    ).toBe('$ 1.200 por US$ 1');
    // Vender dólares: también en pesos por dólar, redondeado al centavo.
    expect(
      conversionRateLabel({ cents: 30000, currency: 'USD' }, { cents: 37037000, currency: 'ARS' }),
    ).toBe('$ 1.234,57 por US$ 1');
    expect(
      conversionRateLabel({ cents: 0, currency: 'ARS' }, { cents: 100, currency: 'USD' }),
    ).toBeNull();
  });
});

describe('tipo', () => {
  it('las categorías se filtran por tipo; la Transferencia no tiene', () => {
    expect(categoriesFor('expense', context.categories).map((c) => c.name)).toEqual([
      'Supermercado',
    ]);
    expect(categoriesFor('income', context.categories).map((c) => c.name)).toEqual(['Sueldo']);
    expect(categoriesFor('transfer', context.categories)).toEqual([]);
  });

  it('cambiar de tipo vacía la categoría y conserva el resto', () => {
    const next = withType(
      form({ amount: '100', accountId: ids.bank, categoryId: ids.groceries }),
      'income',
    );
    expect(next).toMatchObject({ type: 'income', amount: '100', accountId: ids.bank });
    expect(next.categoryId).toBeNull();
  });
});
