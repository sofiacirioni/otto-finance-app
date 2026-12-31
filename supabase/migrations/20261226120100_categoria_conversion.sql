-- Categoría de conversión: una por usuario, del sistema, como "Saldo inicial".
-- Una Transferencia entre cuentas de distinta moneda la usa para que los asientos sumen cero
-- por moneda. Decisiones: docs/decisiones/0003-broker-cambio-de-moneda-pendientes.md

-- Una sola categoría de conversión por usuario: la moneda la lleva cada asiento, no la categoría.
create unique index categories_user_conversion_key
  on public.categories (user_id)
  where kind = 'conversion';

-- ---------------------------------------------------------------------------
-- Alta de usuario: suma la categoría de conversión
-- ---------------------------------------------------------------------------

create or replace function private.seed_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (p_user_id)
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, kind)
  select p_user_id, c.name, c.kind::public.category_kind
    from (values
      ('Saldo inicial', 'opening'),
      ('Sueldo', 'income'),
      ('Trabajos independientes', 'income'),
      ('Intereses y rendimientos', 'income'),
      ('Otros ingresos', 'income'),
      ('Supermercado', 'expense'),
      ('Comida y delivery', 'expense'),
      ('Transporte', 'expense'),
      ('Servicios', 'expense'),
      ('Alquiler y expensas', 'expense'),
      ('Salud', 'expense'),
      ('Ocio', 'expense'),
      ('Ropa', 'expense'),
      ('Educación', 'expense'),
      ('Comisiones e impuestos', 'expense'),
      ('Otros gastos', 'expense')
    ) as c (name, kind)
   where not exists (select 1 from public.categories where user_id = p_user_id);

  -- Aparte del bloque anterior, que solo corre si el usuario no tenía ninguna categoría.
  insert into public.categories (user_id, name, kind)
  values (p_user_id, 'Conversión de moneda', 'conversion')
  on conflict (user_id) where kind = 'conversion' do nothing;
end;
$$;

-- Usuarios que ya existían antes de esta migración.
insert into public.categories (user_id, name, kind)
select id, 'Conversión de moneda', 'conversion'
  from public.profiles
on conflict (user_id) where kind = 'conversion' do nothing;

-- ---------------------------------------------------------------------------
-- RLS: las categorías del sistema se ven, pero no se tocan
-- ---------------------------------------------------------------------------

drop policy "categories: crear propias" on public.categories;
drop policy "categories: editar propias" on public.categories;
drop policy "categories: borrar propias" on public.categories;

create policy "categories: crear propias" on public.categories
  for insert to authenticated
  with check (user_id = (select auth.uid()) and kind not in ('opening', 'conversion'));
create policy "categories: editar propias" on public.categories
  for update to authenticated
  using (user_id = (select auth.uid()) and kind not in ('opening', 'conversion'))
  with check (user_id = (select auth.uid()) and kind not in ('opening', 'conversion'));
create policy "categories: borrar propias" on public.categories
  for delete to authenticated
  using (user_id = (select auth.uid()) and kind not in ('opening', 'conversion'));
