import { z } from 'zod';

import { classifyLedgerError, type PostgrestErrorLike } from '@/lib/ledger-errors';
import { supabase } from '@/lib/supabase';

import {
  accountDetailSchema,
  accountFailure,
  accountSchema,
  type Account,
  type AccountDetail,
  type AccountFailure,
  type AccountFormValue,
} from '../domain/account';

export type Result<T> = { ok: true; value: T } | { ok: false; failure: AccountFailure };

/** Una respuesta de Supabase (`error` + `status`) pasada a falla de la app. */
function failed(error: PostgrestErrorLike, status: number): { ok: false; failure: AccountFailure } {
  // En desarrollo, el error real va a la consola de Metro: la pantalla solo dice "Algo salió mal".
  if (__DEV__) console.warn('[cuentas] Supabase respondió con un error', status, error);
  return { ok: false, failure: accountFailure(classifyLedgerError({ ...error, status })) };
}

const UNEXPECTED = { ok: false, failure: { kind: 'unexpected' } } as const;

/** Corre un pedido y convierte también lo que se lance (o no valide) en una falla. */
async function run<T>(request: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await request();
  } catch (thrown) {
    if (__DEV__) console.warn('[cuentas] Falló un pedido', thrown);
    return UNEXPECTED;
  }
}

const accountRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: accountSchema.shape.type,
  currency: accountSchema.shape.currency,
  archived_at: z.string().nullable(),
});

const balanceRowSchema = z.object({ account_id: z.uuid(), balance: z.number().int() });

/** La apertura de una cuenta y sus asientos (ADR 0008). */
const openingRowSchema = z.object({
  voided_at: z.string().nullable(),
  entries: z.array(z.object({ account_id: z.uuid().nullable(), amount: z.number().int() })),
});

const openingExternalId = (accountId: string) => `opening:${accountId}`;

/** Todas las cuentas del usuario, con su saldo, en orden de alta. */
export function listAccounts(): Promise<Result<Account[]>> {
  return run(async () => {
    const [accounts, balances] = await Promise.all([
      supabase
        .from('accounts')
        .select('id, name, type, currency, archived_at')
        .order('created_at', { ascending: true }),
      supabase.from('account_balances').select('account_id, balance'),
    ]);
    if (accounts.error) return failed(accounts.error, accounts.status);
    if (balances.error) return failed(balances.error, balances.status);

    const rows = z.array(accountRowSchema).safeParse(accounts.data);
    const balanceRows = z.array(balanceRowSchema).safeParse(balances.data);
    if (!rows.success || !balanceRows.success) return UNEXPECTED;

    const balanceById = new Map(balanceRows.data.map((b) => [b.account_id, b.balance]));
    return {
      ok: true,
      value: rows.data.map((row) =>
        accountSchema.parse({
          id: row.id,
          name: row.name,
          type: row.type,
          currency: row.currency,
          archivedAt: row.archived_at,
          balance: balanceById.get(row.id) ?? 0,
        }),
      ),
    };
  });
}

/** Una cuenta con su saldo y su saldo inicial vigente, para editarla. */
export function getAccount(id: string): Promise<Result<AccountDetail>> {
  return run(async () => {
    const [account, balance, opening] = await Promise.all([
      supabase
        .from('accounts')
        .select('id, name, type, currency, archived_at')
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('account_balances')
        .select('account_id, balance')
        .eq('account_id', id)
        .maybeSingle(),
      supabase
        .from('transactions')
        .select('voided_at, entries(account_id, amount)')
        .eq('source', 'manual')
        .eq('external_id', openingExternalId(id))
        .maybeSingle(),
    ]);
    for (const response of [account, balance, opening]) {
      if (response.error) return failed(response.error, response.status);
    }
    if (!account.data) {
      return { ok: false, failure: accountFailure('account_not_found') };
    }

    const row = accountRowSchema.safeParse(account.data);
    const balanceRow = balanceRowSchema.nullable().safeParse(balance.data);
    const openingRow = openingRowSchema.nullable().safeParse(opening.data);
    if (!row.success || !balanceRow.success || !openingRow.success) return UNEXPECTED;

    const openingEntry =
      openingRow.data && openingRow.data.voided_at === null
        ? openingRow.data.entries.find((e) => e.account_id === id)
        : undefined;

    return {
      ok: true,
      value: accountDetailSchema.parse({
        id: row.data.id,
        name: row.data.name,
        type: row.data.type,
        currency: row.data.currency,
        archivedAt: row.data.archived_at,
        balance: balanceRow.data?.balance ?? 0,
        openingBalance: openingEntry?.amount ?? 0,
      }),
    };
  });
}

/** Crea la cuenta y su apertura en una sola operación (`crear_cuenta`). Devuelve el id. */
export function createAccount(form: AccountFormValue): Promise<Result<string>> {
  return run(async () => {
    const { data, error, status } = await supabase.rpc('crear_cuenta', {
      p_name: form.name,
      p_type: form.type,
      p_currency: form.currency,
      p_opening_balance: form.openingBalance,
    });
    if (error) return failed(error, status);
    const id = z.uuid().safeParse(data);
    return id.success ? { ok: true, value: id.data } : UNEXPECTED;
  });
}

/** Cambia nombre, tipo y saldo inicial. La moneda no se edita (ADR 0008). */
export function updateAccount(
  id: string,
  form: Omit<AccountFormValue, 'currency'>,
): Promise<Result<void>> {
  return run(async () => {
    const { error, status } = await supabase.rpc('editar_cuenta', {
      p_account_id: id,
      p_name: form.name,
      p_type: form.type,
      p_opening_balance: form.openingBalance,
    });
    return error ? failed(error, status) : { ok: true, value: undefined };
  });
}

export function setAccountArchived(id: string, archived: boolean): Promise<Result<void>> {
  return run(async () => {
    const { error, status } = await supabase.rpc('archivar_cuenta', {
      p_account_id: id,
      p_archived: archived,
    });
    return error ? failed(error, status) : { ok: true, value: undefined };
  });
}
