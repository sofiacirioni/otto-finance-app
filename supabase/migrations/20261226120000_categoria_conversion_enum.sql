-- Categoría de conversión (ADR 0003): nuevo valor del enum.
-- Va en su propio archivo porque Postgres no deja usar un valor nuevo de un enum
-- dentro de la misma transacción que lo agrega; lo usa la migración siguiente.

alter type public.category_kind add value if not exists 'conversion';
