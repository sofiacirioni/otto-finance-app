import { z } from 'zod';

import { currencies, formatMoney, parseAmount, type Currency } from '@/lib/money';

/**
 * Un movimiento de la tarjeta de Registrar (Gasto, Ingreso o Transferencia) y cómo se pasa a
 * los asientos de `registrar_transaccion` (doble partida, ADR 0002). La cotización de un cambio
 * de moneda no se guarda aparte: sale de los dos montos (ADR 0003).
 */

export const movementTypes = ['expense', 'income', 'transfer'] as const;
export type MovementType = (typeof movementTypes)[number];

export const movementTypeLabels: Record<MovementType, string> = {
  expense: 'Gasto',
  income: 'Ingreso',
  transfer: 'Transferencia',
};

/** Una cuenta que se puede elegir: solo las activas llegan acá. */
export type MovementAccount = { id: string; name: string; currency: Currency };

/** Categorías que se eligen a mano. "Saldo inicial" y la de conversión son del sistema. */
export const pickableCategoryKinds = ['income', 'expense'] as const;
export type MovementCategory = {
  id: string;
  name: string;
  kind: (typeof pickableCategoryKinds)[number];
};

/** Lo que hace falta además del formulario para validarlo y armar los asientos. */
export type MovementContext = {
  accounts: MovementAccount[];
  categories: MovementCategory[];
  /** Categoría de conversión del usuario (ADR 0003). */
  conversionCategoryId: string | null;
  /** Ahora, para la fecha de "Hoy" y para no aceptar días futuros. */
  now: Date;
};

/**
 * La tarjeta tal como está en pantalla. `accountId` es la cuenta del Gasto o del Ingreso y el
 * origen de la Transferencia: al cambiar de tipo se conserva.
 */
export type MovementFormInput = {
  type: MovementType;
  /** Monto escrito, sin signo: el tipo lo define. En una conversión, lo que sale. */
  amount: string;
  /** Lo que entra, solo en una Transferencia entre monedas distintas. */
  incomingAmount: string;
  accountId: string | null;
  toAccountId: string | null;
  categoryId: string | null;
  /** Día elegido, `YYYY-MM-DD` en la zona del dispositivo. */
  day: string;
  /** Descripción opcional ("Ej: verdulería"). */
  note: string;
};

export type MovementFormErrors = Partial<Record<keyof MovementFormInput, string>>;

/** Un asiento como lo recibe `registrar_transaccion` (montos en centavos). */
export type LedgerEntry =
  | { account_id: string; amount: number; currency: Currency }
  | { category_id: string; amount: number; currency: Currency };

export type MovementPayload = {
  occurredAt: string;
  description: string;
  entries: LedgerEntry[];
};

export type MovementValidation =
  | { ok: true; value: MovementPayload }
  | { ok: false; errors: MovementFormErrors; message?: string };

/** El día de hoy en la zona del dispositivo. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** `YYYY-MM-DD` → fecha local a las 12:00, o `null` si no es un día real. */
export function noonOf(day: string): Date | null {
  if (!dayKeySchema.safeParse(day).success) return null;
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const noon = new Date(year, month - 1, date, 12, 0, 0, 0);
  return dayKey(noon) === day ? noon : null;
}

/** El día anterior a `day`. */
export function previousDay(day: string): string {
  const noon = noonOf(day);
  if (!noon) throw new Error(`Día inválido: ${day}`);
  noon.setDate(noon.getDate() - 1);
  return dayKey(noon);
}

/**
 * Instante a guardar para el día elegido. Hoy: el momento real, así los movimientos del día
 * quedan en orden. Un día pasado: las 12:00 en la zona del dispositivo, lejos de la medianoche
 * para que el paso a UTC no lo cambie de día.
 */
export function occurredAtFor(day: string, now: Date): string {
  if (day === dayKey(now)) return now.toISOString();
  const noon = noonOf(day);
  if (!noon) throw new Error(`Día inválido: ${day}`);
  return noon.toISOString();
}

const monthNames = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

/** Cómo se muestra el día en la fila Fecha: "Hoy", "Ayer", "12 dic" o "12 dic 2025". */
export function dayLabel(day: string, now: Date): string {
  const today = dayKey(now);
  if (day === today) return 'Hoy';
  if (day === previousDay(today)) return 'Ayer';
  const noon = noonOf(day);
  if (!noon) return day;
  const label = `${noon.getDate()} ${monthNames[noon.getMonth()]}`;
  return noon.getFullYear() === now.getFullYear() ? label : `${label} ${noon.getFullYear()}`;
}

/** La tarjeta vacía: Gasto, de hoy. */
export function emptyMovement(now: Date): MovementFormInput {
  return {
    type: 'expense',
    amount: '',
    incomingAmount: '',
    accountId: null,
    toAccountId: null,
    categoryId: null,
    day: dayKey(now),
    note: '',
  };
}

/** Categorías que ofrece la hoja según el tipo. La Transferencia no lleva categoría. */
export function categoriesFor(
  type: MovementType,
  categories: MovementCategory[],
): MovementCategory[] {
  if (type === 'transfer') return [];
  return categories.filter((c) => c.kind === type);
}

/** Cuentas para el destino de una Transferencia: todas menos la de origen. */
export function destinationAccounts(
  accounts: MovementAccount[],
  fromAccountId: string | null,
): MovementAccount[] {
  return accounts.filter((a) => a.id !== fromAccountId);
}

/** Cambia el tipo: la categoría de un tipo no sirve en otro, el resto se conserva. */
export function withType(input: MovementFormInput, type: MovementType): MovementFormInput {
  if (type === input.type) return input;
  return { ...input, type, categoryId: null };
}

/** Cambia el origen de una Transferencia: si quedaba igual al destino, el destino se vacía. */
export function withAccount(input: MovementFormInput, accountId: string): MovementFormInput {
  return {
    ...input,
    accountId,
    toAccountId: input.toAccountId === accountId ? null : input.toAccountId,
  };
}

/**
 * Las dos cuentas de una Transferencia cuando tienen monedas distintas (cambio de moneda);
 * `null` si falta alguna o si comparten moneda.
 */
export function conversionPair(
  input: Pick<MovementFormInput, 'type' | 'accountId' | 'toAccountId'>,
  accounts: MovementAccount[],
): { from: MovementAccount; to: MovementAccount } | null {
  if (input.type !== 'transfer') return null;
  const from = accounts.find((a) => a.id === input.accountId);
  const to = accounts.find((a) => a.id === input.toAccountId);
  if (!from || !to || from.currency === to.currency) return null;
  return { from, to };
}

/**
 * Cotización de un cambio de moneda, en pesos por dólar, para mostrar: "$ 1.200 por US$ 1".
 * Se calcula en enteros (redondeando al centavo) para no pasar por `float`.
 */
export function conversionRateLabel(
  outgoing: { cents: number; currency: Currency },
  incoming: { cents: number; currency: Currency },
): string | null {
  if (outgoing.currency === incoming.currency) return null;
  if (outgoing.cents <= 0 || incoming.cents <= 0) return null;
  const ars = outgoing.currency === 'ARS' ? outgoing : incoming;
  const usd = outgoing.currency === 'USD' ? outgoing : incoming;
  // Pesos (en centavos) por un dólar: ars / usd * 100, redondeado.
  const numerator = BigInt(ars.cents) * 100n;
  const denominator = BigInt(usd.cents);
  const rate = (numerator * 2n + denominator) / (denominator * 2n);
  return `${formatMoney(Number(rate), 'ARS')} por US$ 1`;
}

const NOTE_MAX = 200;

/** Monto positivo en centavos, o el error del campo. */
function positiveAmount(text: string, emptyMessage: string): number | string {
  if (text.trim() === '') return emptyMessage;
  const cents = parseAmount(text);
  if (cents === null) return 'Escribí un monto, por ejemplo 1.234,56.';
  if (cents <= 0) return 'El monto tiene que ser mayor a 0.';
  return cents;
}

/**
 * Valida la tarjeta y arma los asientos (ADR 0002: positivo si entra plata a ese lugar,
 * negativo si sale; suman cero por moneda).
 *
 * - Gasto: cuenta −X · categoría +X.
 * - Ingreso: categoría −X · cuenta +X.
 * - Transferencia de igual moneda: origen −X · destino +X (sin categoría: no es gasto).
 * - Transferencia entre monedas: origen −A · conversión +A, y conversión −B · destino +B.
 */
export function validateMovement(
  input: MovementFormInput,
  context: MovementContext,
): MovementValidation {
  const errors: MovementFormErrors = {};
  const account = context.accounts.find((a) => a.id === input.accountId);

  const amount = positiveAmount(input.amount, 'Escribí el monto.');
  if (typeof amount === 'string') errors.amount = amount;

  const note = input.note.trim();
  if (note.length > NOTE_MAX) errors.note = `Usá hasta ${NOTE_MAX} caracteres.`;

  const day = noonOf(input.day);
  if (!day) errors.day = 'Elegí una fecha.';
  else if (input.day > dayKey(context.now)) errors.day = 'La fecha no puede ser futura.';

  if (input.type !== 'transfer') {
    if (!account) errors.accountId = 'Elegí una cuenta.';
    const category = categoriesFor(input.type, context.categories).find(
      (c) => c.id === input.categoryId,
    );
    if (!category) errors.categoryId = 'Elegí una categoría.';

    if (Object.keys(errors).length > 0 || !account || !category || typeof amount === 'string') {
      return { ok: false, errors };
    }
    const sign = input.type === 'expense' ? -1 : 1;
    return {
      ok: true,
      value: {
        occurredAt: occurredAtFor(input.day, context.now),
        description: note || category.name,
        entries: [
          { account_id: account.id, amount: sign * amount, currency: account.currency },
          { category_id: category.id, amount: -sign * amount, currency: account.currency },
        ],
      },
    };
  }

  // Transferencia.
  const to = context.accounts.find((a) => a.id === input.toAccountId);
  if (!account) errors.accountId = 'Elegí la cuenta de origen.';
  if (!to) errors.toAccountId = 'Elegí la cuenta de destino.';
  else if (to.id === input.accountId) {
    errors.toAccountId = 'Elegí una cuenta distinta a la de origen.';
  }

  const converts = account !== undefined && to !== undefined && account.currency !== to.currency;
  let incoming: number | string = 0;
  if (converts) {
    incoming = positiveAmount(input.incomingAmount, 'Escribí cuánto entra.');
    if (typeof incoming === 'string') errors.incomingAmount = incoming;
  }

  let message: string | undefined;
  if (converts && !context.conversionCategoryId) {
    message = 'No pudimos preparar el cambio de moneda. Probá de nuevo más tarde.';
  }

  if (
    Object.keys(errors).length > 0 ||
    message ||
    !account ||
    !to ||
    typeof amount === 'string' ||
    typeof incoming === 'string'
  ) {
    return { ok: false, errors, message };
  }

  const occurredAt = occurredAtFor(input.day, context.now);
  if (!converts) {
    return {
      ok: true,
      value: {
        occurredAt,
        description: note || 'Transferencia',
        entries: [
          { account_id: account.id, amount: -amount, currency: account.currency },
          { account_id: to.id, amount, currency: to.currency },
        ],
      },
    };
  }

  const conversion = context.conversionCategoryId as string;
  return {
    ok: true,
    value: {
      occurredAt,
      description: note || 'Cambio de moneda',
      entries: [
        { account_id: account.id, amount: -amount, currency: account.currency },
        { category_id: conversion, amount, currency: account.currency },
        { category_id: conversion, amount: -incoming, currency: to.currency },
        { account_id: to.id, amount: incoming, currency: to.currency },
      ],
    },
  };
}

/** Moneda que muestra el campo del monto: la de la cuenta elegida, pesos si no hay. */
export function amountCurrency(accountId: string | null, accounts: MovementAccount[]): Currency {
  return accounts.find((a) => a.id === accountId)?.currency ?? currencies[0];
}
