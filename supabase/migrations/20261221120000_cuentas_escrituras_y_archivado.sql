-- Cuentas: escrituras por funciones, saldo inicial como transacción de apertura y archivado.
-- Decisiones: docs/decisiones/0008-cuentas-saldo-inicial-y-archivado.md

-- ---------------------------------------------------------------------------
-- Cuentas: solo lectura directa
-- ---------------------------------------------------------------------------

revoke insert, update, delete on public.accounts from authenticated;

drop policy "accounts: crear propias" on public.accounts;
drop policy "accounts: editar propias" on public.accounts;
drop policy "accounts: borrar propias" on public.accounts;

-- ---------------------------------------------------------------------------
-- Una cuenta archivada no acepta asientos nuevos
-- ---------------------------------------------------------------------------

create function private.reject_archived_account_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.account_id is not null and exists (
    select 1 from public.accounts where id = new.account_id and archived_at is not null
  ) then
    raise exception 'La cuenta está archivada'
      using errcode = 'P0001', hint = 'otto:account_archived';
  end if;
  return new;
end;
$$;

create trigger entries_reject_archived_account
  before insert or update of account_id on public.entries
  for each row execute function private.reject_archived_account_entry();

-- ---------------------------------------------------------------------------
-- Saldo inicial
-- ---------------------------------------------------------------------------

-- Asientos de la apertura: "Saldo inicial" −X y la cuenta +X (X negativo en una tarjeta con deuda).
create function private.opening_entries(
  p_user_id uuid,
  p_account_id uuid,
  p_currency public.currency_code,
  p_amount bigint
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_array(
    jsonb_build_object(
      'category_id', (select id from public.categories where user_id = p_user_id and kind = 'opening'),
      'amount', -p_amount,
      'currency', p_currency),
    jsonb_build_object('account_id', p_account_id, 'amount', p_amount, 'currency', p_currency));
$$;

-- Una apertura por cuenta: este external_id con source 'manual' (único por usuario, ADR 0002).
create function private.opening_external_id(p_account_id uuid)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'opening:' || p_account_id::text;
$$;

-- ---------------------------------------------------------------------------
-- Escrituras de cuentas
-- ---------------------------------------------------------------------------

create function public.crear_cuenta(
  p_name text,
  p_type public.account_type,
  p_currency public.currency_code,
  p_opening_balance bigint default 0
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_account_id uuid;
begin
  if v_user_id is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  insert into public.accounts (user_id, name, type, currency)
  values (v_user_id, btrim(p_name), p_type, p_currency)
  returning id into v_account_id;

  if coalesce(p_opening_balance, 0) <> 0 then
    perform public.registrar_transaccion(
      now(),
      'Saldo inicial',
      private.opening_entries(v_user_id, v_account_id, p_currency, p_opening_balance),
      'manual',
      private.opening_external_id(v_account_id));
  end if;

  return v_account_id;
end;
$$;

create function public.editar_cuenta(
  p_account_id uuid,
  p_name text,
  p_type public.account_type,
  p_opening_balance bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_currency public.currency_code;
  v_archived_at timestamptz;
  v_opening_id uuid;
  v_opening_at timestamptz;
  v_opening_voided_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  select currency, archived_at into v_currency, v_archived_at
    from public.accounts
   where id = p_account_id and user_id = v_user_id
     for update;

  if not found then
    raise exception 'Cuenta inexistente'
      using errcode = 'P0002', hint = 'otto:account_not_found';
  end if;

  if v_archived_at is not null then
    raise exception 'La cuenta está archivada'
      using errcode = 'P0001', hint = 'otto:account_archived';
  end if;

  update public.accounts
     set name = btrim(p_name),
         type = p_type
   where id = p_account_id;

  select id, occurred_at, voided_at
    into v_opening_id, v_opening_at, v_opening_voided_at
    from public.transactions
   where user_id = v_user_id
     and source = 'manual'
     and external_id = private.opening_external_id(p_account_id);

  if coalesce(p_opening_balance, 0) = 0 then
    -- Sin saldo inicial: anular la apertura si había una vigente.
    if v_opening_id is not null and v_opening_voided_at is null then
      update public.transactions
         set voided_at = now(), updated_at = now()
       where id = v_opening_id;
    end if;
  elsif v_opening_id is null then
    perform public.registrar_transaccion(
      now(),
      'Saldo inicial',
      private.opening_entries(v_user_id, p_account_id, v_currency, p_opening_balance),
      'manual',
      private.opening_external_id(p_account_id));
  else
    -- Reactivar (si estaba anulada) y reemplazar los asientos, con la fecha original.
    update public.transactions
       set voided_at = null, updated_at = now()
     where id = v_opening_id and voided_at is not null;

    perform public.editar_transaccion(
      v_opening_id,
      v_opening_at,
      'Saldo inicial',
      private.opening_entries(v_user_id, p_account_id, v_currency, p_opening_balance));
  end if;
end;
$$;

create function public.archivar_cuenta(p_account_id uuid, p_archived boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  update public.accounts
     set archived_at = case when p_archived then coalesce(archived_at, now()) end
   where id = p_account_id and user_id = v_user_id;

  if not found then
    raise exception 'Cuenta inexistente'
      using errcode = 'P0002', hint = 'otto:account_not_found';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

revoke all on function private.reject_archived_account_entry() from public, anon, authenticated;
revoke all on function private.opening_entries(uuid, uuid, public.currency_code, bigint)
  from public, anon, authenticated;
revoke all on function private.opening_external_id(uuid) from public, anon, authenticated;

revoke all on function public.crear_cuenta(text, public.account_type, public.currency_code, bigint)
  from public, anon;
revoke all on function public.editar_cuenta(uuid, text, public.account_type, bigint) from public, anon;
revoke all on function public.archivar_cuenta(uuid, boolean) from public, anon;
grant execute on function public.crear_cuenta(text, public.account_type, public.currency_code, bigint)
  to authenticated;
grant execute on function public.editar_cuenta(uuid, text, public.account_type, bigint) to authenticated;
grant execute on function public.archivar_cuenta(uuid, boolean) to authenticated;
