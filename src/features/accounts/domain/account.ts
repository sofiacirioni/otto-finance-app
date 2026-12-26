import { z } from 'zod';

import type { LedgerFailure } from '@/lib/ledger-errors';
import { currencies, parseAmount, type Currency } from '@/lib/money';

/** Tipos de cuenta (enum `account_type` de la base), en el orden en que se ofrecen. */
export const accountTypes = ['bank', 'wallet', 'cash', 'broker', 'credit_card'] as const;
export type AccountType = (typeof accountTypes)[number];

export const accountTypeLabels: Record<AccountType, string> = {
  bank: 'Banco',
  wallet: 'Billetera',
  cash: 'Efectivo',
  broker: 'Broker',
  credit_card: 'Tarjeta de crédito',
};

export const currencyLabels: Record<Currency, string> = { ARS: 'Pesos', USD: 'Dólares' };

/** Una cuenta con su saldo, como la lee la app. Montos en centavos. */
export const accountSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: z.enum(accountTypes),
  currency: z.enum(currencies),
  archivedAt: z.string().nullable(),
  balance: z.number().int(),
});
export type Account = z.infer<typeof accountSchema>;

/** Una cuenta para editar: además, su saldo inicial vigente (0 si no tiene). */
export const accountDetailSchema = accountSchema.extend({ openingBalance: z.number().int() });
export type AccountDetail = z.infer<typeof accountDetailSchema>;

/** La tarjeta de crédito pide lo que se debe, en positivo; el resto, el saldo. */
export function openingBalanceLabel(type: AccountType): string {
  return type === 'credit_card' ? '¿Cuánto debés?' : 'Saldo actual de la cuenta';
}

/**
 * Saldo inicial a guardar a partir de lo escrito (positivo). En una tarjeta es deuda: se
 * guarda negativo (ADR 0008).
 */
export function openingBalanceFromInput(type: AccountType, cents: number): number {
  return type === 'credit_card' ? -cents : cents;
}

/** Lo que se muestra en el campo para un saldo inicial guardado: la inversa de la anterior. */
export function openingInputFromBalance(type: AccountType, balance: number): number {
  return Math.abs(openingBalanceFromInput(type, balance));
}

/** Formulario de alta y edición. Los valores llegan como texto de los campos. */
export const accountFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Poné un nombre para la cuenta.')
      .max(60, 'Usá hasta 60 caracteres.'),
    type: z.enum(accountTypes, 'Elegí un tipo de cuenta.'),
    currency: z.enum(currencies, 'Elegí una moneda.'),
    // Vacío es 0. Se valida en el campo (no en el transform) para mostrarlo junto a los demás.
    openingBalance: z
      .string()
      .refine(
        (text) => text.trim() === '' || parseAmount(text) !== null,
        'Escribí un monto, por ejemplo 1.234,56.',
      ),
  })
  .transform((form) => {
    const cents = form.openingBalance.trim() === '' ? 0 : (parseAmount(form.openingBalance) ?? 0);
    return { ...form, openingBalance: openingBalanceFromInput(form.type, cents) };
  });
export type AccountFormInput = z.input<typeof accountFormSchema>;
export type AccountFormValue = z.output<typeof accountFormSchema>;

export type AccountFormErrors = Partial<Record<keyof AccountFormInput, string>>;

export type FormValidation =
  { ok: true; value: AccountFormValue } | { ok: false; errors: AccountFormErrors };

export function validateAccountForm(input: AccountFormInput): FormValidation {
  const parsed = accountFormSchema.safeParse(input);
  if (parsed.success) return { ok: true, value: parsed.data };
  const errors: AccountFormErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as keyof AccountFormInput | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}

/** Cómo se muestra cada falla al guardar o archivar una cuenta. */
export type AccountFailure =
  | { kind: 'field'; field: 'name'; message: string }
  | { kind: 'form'; message: string }
  | { kind: 'network' }
  | { kind: 'unexpected' };

export function accountFailure(failure: LedgerFailure): AccountFailure {
  switch (failure) {
    case 'duplicate':
      return {
        kind: 'field',
        field: 'name',
        message: 'Ya tenés una cuenta activa con ese nombre.',
      };
    case 'account_archived':
      return { kind: 'form', message: 'Desarchivá la cuenta para editarla.' };
    case 'account_not_found':
      return { kind: 'form', message: 'Esa cuenta ya no existe.' };
    case 'network':
      return { kind: 'network' };
    case 'transaction_not_found':
    case 'unbalanced':
    case 'unexpected':
      return { kind: 'unexpected' };
  }
}

/** Cuentas activas primero, después las archivadas; cada grupo en el orden en que llegó. */
export function splitByArchived(accounts: Account[]): { active: Account[]; archived: Account[] } {
  return {
    active: accounts.filter((a) => a.archivedAt === null),
    archived: accounts.filter((a) => a.archivedAt !== null),
  };
}
