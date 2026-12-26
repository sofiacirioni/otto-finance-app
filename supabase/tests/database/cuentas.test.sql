-- Tests de cuentas: alta con saldo inicial, edición, archivado y permisos (ADR 0008).
-- Correr con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

select plan(46);

-- Ana:  00000000-0000-0000-0000-00000000000a
-- Beto: 00000000-0000-0000-0000-00000000000b
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@otto.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@otto.test');

-- Ids de las cuentas, guardados por nombre para usarlos en los tests.
create function pg_temp.account_id(p_name text) returns uuid
language sql stable as $$ select id from public.accounts where name = p_name $$;

create function pg_temp.balance(p_name text) returns bigint
language sql stable as $$
  select balance from public.account_balances where account_id = pg_temp.account_id(p_name)
$$;

create function pg_temp.opening(p_name text) returns public.transactions
language sql stable as $$
  select * from public.transactions
   where source = 'manual' and external_id = 'opening:' || pg_temp.account_id(p_name)
$$;

grant execute on function pg_temp.account_id(text), pg_temp.balance(text), pg_temp.opening(text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Como Ana: alta
-- ---------------------------------------------------------------------------
do $$ begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
end $$;
set local role authenticated;

select lives_ok(
  $$ select public.crear_cuenta('Banco', 'bank', 'ARS', 10000000) $$,
  'crea una cuenta con saldo inicial'
);

select is(pg_temp.balance('Banco'), 10000000::bigint, 'el saldo de la cuenta es el saldo inicial');

select is(
  (select count(*)::int from public.transactions where external_id like 'opening:%'),
  1,
  'el saldo inicial es una única transacción de apertura'
);

select is(
  (select (pg_temp.opening('Banco')).description), 'Saldo inicial',
  'la apertura se describe como "Saldo inicial"'
);

select results_eq(
  $$ select c.kind::text, e.amount
       from public.entries e
       join public.categories c on c.id = e.category_id
      where e.transaction_id = (pg_temp.opening('Banco')).id $$,
  $$ values ('opening', -10000000::bigint) $$,
  'la contrapartida es la categoría "Saldo inicial" con el monto opuesto'
);

select lives_ok(
  $$ select public.crear_cuenta('Efectivo', 'cash', 'ARS', 0) $$,
  'crea una cuenta sin saldo inicial'
);

select is(pg_temp.opening('Efectivo') is null, true, 'sin saldo inicial no hay apertura');
select is(pg_temp.balance('Efectivo'), 0::bigint, 'una cuenta sin saldo inicial arranca en 0');

select lives_ok(
  $$ select public.crear_cuenta('Visa', 'credit_card', 'ARS', -3000000) $$,
  'crea una tarjeta de crédito con deuda'
);

select is(pg_temp.balance('Visa'), -3000000::bigint, 'la deuda de la tarjeta queda como saldo negativo');

select lives_ok(
  $$ select public.crear_cuenta('  Mercado Pago  ', 'wallet', 'ARS', 0) $$,
  'acepta un nombre con espacios alrededor'
);

select is(
  pg_temp.account_id('Mercado Pago') is not null, true,
  'guarda el nombre sin los espacios de los costados'
);

select throws_ok(
  $$ select public.crear_cuenta('banco', 'bank', 'USD', 0) $$,
  '23505',
  null,
  'no deja repetir el nombre de una cuenta activa (sin importar mayúsculas)'
);

select lives_ok(
  $$ select public.crear_cuenta('Ahorro USD', 'bank', 'USD', 50000) $$,
  'crea una cuenta en dólares'
);

select is(
  (select currency::text from public.entries
    where transaction_id = (pg_temp.opening('Ahorro USD')).id and category_id is not null),
  'USD',
  'la apertura de una cuenta en USD va en USD'
);

-- ---------------------------------------------------------------------------
-- Como Ana: edición
-- ---------------------------------------------------------------------------
select lives_ok(
  $$ select public.editar_cuenta(pg_temp.account_id('Banco'), 'Banco Galicia', 'bank', 15000000) $$,
  'edita nombre y saldo inicial'
);

select is(pg_temp.balance('Banco Galicia'), 15000000::bigint, 'el saldo refleja el saldo inicial nuevo');

select is(
  (select count(*)::int from public.transactions
    where external_id = 'opening:' || pg_temp.account_id('Banco Galicia')),
  1,
  'editar el saldo inicial no crea otra apertura'
);

select lives_ok(
  $$ select public.editar_cuenta(pg_temp.account_id('Banco Galicia'), 'Banco Galicia', 'bank', 0) $$,
  'pone el saldo inicial en 0'
);

select is(pg_temp.balance('Banco Galicia'), 0::bigint, 'con saldo inicial 0 el saldo vuelve a 0');
select is(
  (pg_temp.opening('Banco Galicia')).voided_at is not null, true,
  'con saldo inicial 0 la apertura queda anulada'
);

select lives_ok(
  $$ select public.editar_cuenta(pg_temp.account_id('Banco Galicia'), 'Banco Galicia', 'bank', 2000000) $$,
  'vuelve a poner un saldo inicial'
);

select is(pg_temp.balance('Banco Galicia'), 2000000::bigint, 'el saldo vuelve a contar el saldo inicial');
select is(
  (pg_temp.opening('Banco Galicia')).voided_at is null, true,
  'la apertura anulada se reactiva'
);

select lives_ok(
  $$ select public.editar_cuenta(pg_temp.account_id('Efectivo'), 'Efectivo', 'cash', 50000) $$,
  'agrega saldo inicial a una cuenta que no tenía'
);

select is(pg_temp.balance('Efectivo'), 50000::bigint, 'crea la apertura al editar');

-- ---------------------------------------------------------------------------
-- Como Ana: escrituras directas rechazadas
-- ---------------------------------------------------------------------------
select throws_ok(
  $$ insert into public.accounts (name, type, currency) values ('Directa', 'cash', 'ARS') $$,
  '42501',
  null,
  'no se puede crear una cuenta sin pasar por crear_cuenta'
);

select throws_ok(
  $$ update public.accounts set currency = 'USD' where name = 'Efectivo' $$,
  '42501',
  null,
  'no se puede cambiar la moneda (ni editar la cuenta directo)'
);

select throws_ok(
  $$ delete from public.accounts where name = 'Efectivo' $$,
  '42501',
  null,
  'no se puede borrar una cuenta'
);

-- ---------------------------------------------------------------------------
-- Como Ana: archivado
-- ---------------------------------------------------------------------------
select lives_ok(
  $$ select set_config('test.gasto', public.registrar_transaccion(now(), 'Supermercado', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco Galicia'), 'amount', -100000, 'currency', 'ARS'),
       jsonb_build_object('category_id', (select id from public.categories where name = 'Supermercado'),
                          'amount', 100000, 'currency', 'ARS')))::text, true) $$,
  'registra un gasto antes de archivar'
);

select lives_ok(
  $$ select public.archivar_cuenta(pg_temp.account_id('Banco Galicia'), true) $$,
  'archiva una cuenta'
);

select is(
  (select archived_at is not null from public.accounts where name = 'Banco Galicia'), true,
  'la cuenta archivada se sigue viendo, con fecha de archivo'
);

select is(pg_temp.balance('Banco Galicia'), 1900000::bigint, 'la cuenta archivada conserva su saldo');

select throws_ok(
  $$ select public.registrar_transaccion(now(), 'Otro gasto', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco Galicia'), 'amount', -100, 'currency', 'ARS'),
       jsonb_build_object('category_id', (select id from public.categories where name = 'Ocio'),
                          'amount', 100, 'currency', 'ARS'))) $$,
  'P0001',
  'La cuenta está archivada',
  'una cuenta archivada no acepta movimientos nuevos'
);

select throws_ok(
  $$ select public.editar_transaccion(current_setting('test.gasto')::uuid, now(), 'Supermercado', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco Galicia'), 'amount', -200000, 'currency', 'ARS'),
       jsonb_build_object('category_id', (select id from public.categories where name = 'Supermercado'),
                          'amount', 200000, 'currency', 'ARS'))) $$,
  'P0001',
  'La cuenta está archivada',
  'no se puede editar un movimiento de una cuenta archivada'
);

select throws_ok(
  $$ select public.editar_cuenta(pg_temp.account_id('Banco Galicia'), 'Otro nombre', 'bank', 0) $$,
  'P0001',
  'La cuenta está archivada',
  'no se puede editar una cuenta archivada'
);

select lives_ok(
  $$ select public.anular_transaccion(current_setting('test.gasto')::uuid) $$,
  'se puede anular un movimiento de una cuenta archivada'
);

select lives_ok(
  $$ select public.archivar_cuenta(pg_temp.account_id('Banco Galicia'), false) $$,
  'desarchiva una cuenta'
);

select lives_ok(
  $$ select public.registrar_transaccion(now(), 'Gasto después de desarchivar', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco Galicia'), 'amount', -100, 'currency', 'ARS'),
       jsonb_build_object('category_id', (select id from public.categories where name = 'Ocio'),
                          'amount', 100, 'currency', 'ARS'))) $$,
  'una cuenta desarchivada vuelve a aceptar movimientos'
);

-- Archivada "Caja", se crea otra "Caja" activa: desarchivar la primera choca por el nombre.
select lives_ok(
  $$ select public.archivar_cuenta(public.crear_cuenta('Caja', 'cash', 'ARS', 0), true) $$,
  'crea y archiva "Caja"'
);

select lives_ok(
  $$ select public.crear_cuenta('Caja', 'cash', 'ARS', 0) $$,
  'una cuenta archivada libera su nombre'
);

select throws_ok(
  $$ select public.archivar_cuenta(
       (select id from public.accounts where name = 'Caja' and archived_at is not null), false) $$,
  '23505',
  null,
  'desarchivar no deja dos cuentas activas con el mismo nombre'
);

-- ---------------------------------------------------------------------------
-- Como Beto: no toca las cuentas de Ana
-- ---------------------------------------------------------------------------
reset role;
do $$ begin
  perform set_config('test.ana_banco', (select id::text from public.accounts where name = 'Banco Galicia'), true);
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
end $$;
set local role authenticated;

select throws_ok(
  $$ select public.editar_cuenta(current_setting('test.ana_banco')::uuid, 'Mía', 'bank', 0) $$,
  'P0002',
  null,
  'Beto no puede editar una cuenta de Ana'
);

select throws_ok(
  $$ select public.archivar_cuenta(current_setting('test.ana_banco')::uuid, true) $$,
  'P0002',
  null,
  'Beto no puede archivar una cuenta de Ana'
);

select lives_ok(
  $$ select public.crear_cuenta('Banco', 'bank', 'ARS', 100) $$,
  'Beto crea su cuenta, aunque Ana tenga una con el mismo nombre'
);

-- ---------------------------------------------------------------------------
-- Sin sesión (anon)
-- ---------------------------------------------------------------------------
reset role;
set local role anon;

select throws_ok(
  $$ select public.crear_cuenta('Anon', 'cash', 'ARS', 0) $$,
  '42501',
  null,
  'anon no puede crear cuentas'
);

select * from finish();
rollback;
