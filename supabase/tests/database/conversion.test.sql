-- Tests de la categoría de conversión y de los movimientos de Registrar (ADR 0002 y 0003).
-- Correr con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Ana:  00000000-0000-0000-0000-00000000000a
-- Beto: 00000000-0000-0000-0000-00000000000b
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@otto.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@otto.test');

create function pg_temp.account_id(p_name text) returns uuid
language sql stable as $$ select id from public.accounts where name = p_name $$;

create function pg_temp.balance(p_name text) returns bigint
language sql stable as $$
  select balance from public.account_balances where account_id = pg_temp.account_id(p_name)
$$;

create function pg_temp.category_id(p_kind public.category_kind) returns uuid
language sql stable as $$ select id from public.categories where kind = p_kind $$;

grant execute on function pg_temp.account_id(text), pg_temp.balance(text),
  pg_temp.category_id(public.category_kind) to authenticated;

-- ---------------------------------------------------------------------------
-- Alta de usuario
-- ---------------------------------------------------------------------------

select is(
  (select count(*)::int from public.categories
    where user_id = '00000000-0000-0000-0000-00000000000a' and kind = 'conversion'),
  1,
  'el alta de usuario crea una única categoría de conversión'
);

select lives_ok(
  $$ select private.seed_user('00000000-0000-0000-0000-00000000000a') $$,
  'volver a correr el alta no falla'
);

select is(
  (select count(*)::int from public.categories
    where user_id = '00000000-0000-0000-0000-00000000000a' and kind = 'conversion'),
  1,
  'volver a correr el alta no duplica la categoría de conversión'
);

select throws_ok(
  $$ insert into public.categories (user_id, name, kind)
     values ('00000000-0000-0000-0000-00000000000a', 'Otra conversión', 'conversion') $$,
  '23505',
  null,
  'no puede haber dos categorías de conversión por usuario'
);

-- ---------------------------------------------------------------------------
-- Como Ana
-- ---------------------------------------------------------------------------
do $$ begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
end $$;
set local role authenticated;

select throws_ok(
  $$ insert into public.categories (name, kind) values ('Mi conversión', 'conversion') $$,
  '42501',
  null,
  'no se puede crear una categoría de conversión'
);

update public.categories set name = 'Renombrada' where kind = 'conversion';
delete from public.categories where kind = 'conversion';

select is(
  (select name from public.categories where kind = 'conversion'),
  'Conversión de moneda',
  'la categoría de conversión no se puede editar ni borrar'
);

do $$ begin
  perform public.crear_cuenta('Banco', 'bank', 'ARS', 50000000);
  perform public.crear_cuenta('Dólares', 'cash', 'USD', 0);
  perform public.crear_cuenta('Tarjeta', 'credit_card', 'ARS', -3000000);
end $$;

-- Comprar USD 100 con $ 120.000.
select lives_ok(
  $$ select public.registrar_transaccion(now(), 'Cambio de moneda', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco'), 'amount', -12000000, 'currency', 'ARS'),
       jsonb_build_object('category_id', pg_temp.category_id('conversion'), 'amount', 12000000, 'currency', 'ARS'),
       jsonb_build_object('category_id', pg_temp.category_id('conversion'), 'amount', -10000, 'currency', 'USD'),
       jsonb_build_object('account_id', pg_temp.account_id('Dólares'), 'amount', 10000, 'currency', 'USD'))) $$,
  'registra una transferencia entre monedas con la categoría de conversión'
);

select is(pg_temp.balance('Banco'), 38000000::bigint, 'sale el monto en pesos de la cuenta de origen');
select is(pg_temp.balance('Dólares'), 10000::bigint, 'entra el monto en dólares en la cuenta de destino');

select throws_ok(
  $$ select public.registrar_transaccion(now(), 'Conversión a medias', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco'), 'amount', -12000000, 'currency', 'ARS'),
       jsonb_build_object('category_id', pg_temp.category_id('conversion'), 'amount', 12000000, 'currency', 'ARS'),
       jsonb_build_object('category_id', pg_temp.category_id('conversion'), 'amount', -10000, 'currency', 'USD'))) $$,
  'P0001',
  null,
  'una conversión sin el monto que entra no suma cero por moneda'
);

-- Pago del resumen: transferencia de banco a tarjeta, la deuda baja.
select lives_ok(
  $$ select public.registrar_transaccion(now(), 'Transferencia', jsonb_build_array(
       jsonb_build_object('account_id', pg_temp.account_id('Banco'), 'amount', -1000000, 'currency', 'ARS'),
       jsonb_build_object('account_id', pg_temp.account_id('Tarjeta'), 'amount', 1000000, 'currency', 'ARS'))) $$,
  'registra el pago de la tarjeta como transferencia'
);

select is(pg_temp.balance('Tarjeta'), -2000000::bigint, 'el pago baja la deuda de la tarjeta');

-- ---------------------------------------------------------------------------
-- Como Beto
-- ---------------------------------------------------------------------------
do $$ begin
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
end $$;

select is(
  (select count(*)::int from public.categories where kind = 'conversion'),
  1,
  'Beto ve solo su propia categoría de conversión'
);

select is(
  (select user_id from public.categories where kind = 'conversion'),
  '00000000-0000-0000-0000-00000000000b'::uuid,
  'la categoría de conversión que ve Beto es la suya'
);

select * from finish();
rollback;
