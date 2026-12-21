# 0008 — Cuentas: escrituras por funciones, saldo inicial y archivado

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

La Etapa 1 pide crear, editar y archivar cuentas (banco, billetera, efectivo, broker y tarjeta de crédito) con moneda y saldo inicial. El esquema base (ADR 0002) ya tiene `accounts.archived_at` y la categoría del sistema "Saldo inicial" (`opening`), pero:

- `authenticated` puede escribir `accounts` directo con RLS, incluso borrar una cuenta o cambiarle la moneda.
- Nada impide registrar movimientos en una cuenta archivada.
- El saldo inicial no tiene un lugar definido: si fuera una columna, habría dos fuentes de verdad para el saldo.

## Decisión

### Las cuentas se escriben solo por funciones

Igual que `transactions` y `entries`, `authenticated` solo puede **leer** `accounts`. Se quitan los permisos y las políticas de insert, update y delete. Las escrituras pasan por tres funciones `SECURITY DEFINER` con `search_path = ''` y `auth.uid()`:

- `crear_cuenta(nombre, tipo, moneda, saldo_inicial)`: crea la cuenta y, si el saldo no es 0, su transacción de apertura, en una sola operación. Si algo falla, no queda una cuenta sin su saldo.
- `editar_cuenta(id, nombre, tipo, saldo_inicial)`: cambia nombre y tipo y ajusta la apertura. **La moneda no se edita**: los asientos apuntan a la cuenta con una FK compuesta que incluye la moneda.
- `archivar_cuenta(id, archivada)`: archiva o desarchiva.

Así el ADR 0002 deja de decir que "cuentas y categorías se escriben directo con RLS": eso queda solo para categorías.

### Saldo inicial: una transacción de apertura

El saldo inicial **no es una columna**. Es una transacción como las demás:

| Caso                      | Asientos                                |
| ------------------------- | --------------------------------------- |
| Banco con $ 100.000       | Saldo inicial −100.000 · Banco +100.000 |
| Tarjeta que debe $ 30.000 | Saldo inicial +30.000 · Tarjeta −30.000 |

- `occurred_at` es el momento del alta (por ahora no se elige otra fecha).
- Se identifica por `source = 'manual'` y `external_id = 'opening:<account_id>'`: hay una sola por cuenta (lo garantiza el único `(user_id, source, external_id)` del ADR 0002).
- Con saldo 0 no se crea (los asientos no pueden ser 0).
- Al editar: si el saldo pasa a 0, la apertura se **anula**; si vuelve a ser distinto de 0, se reactiva y se reemplazan sus asientos. Si nunca existió, se crea.
- En la UI, una tarjeta de crédito pide "¿Cuánto debés?" en positivo y se guarda como saldo negativo.

### Archivar

- Una cuenta archivada **no se borra**: sigue apareciendo con su historial y su saldo.
- **No acepta asientos nuevos.** Un trigger sobre `entries` rechaza el insert con el hint `otto:account_archived`. Eso bloquea `registrar_transaccion` y también `editar_transaccion` sobre movimientos viejos de esa cuenta, porque esa función reemplaza los asientos. La app lo muestra como "Desarchivá la cuenta para editar este movimiento".
- **Anular** un movimiento de una cuenta archivada sí se puede: no toca los asientos.
- `editar_cuenta` sobre una archivada también se rechaza con `otto:account_archived`.
- Desarchivar puede chocar con el nombre de otra cuenta activa (único por usuario entre las activas): la base lo rechaza con `23505`.

### Errores para el cliente

| Situación                            | Código  | Hint                     |
| ------------------------------------ | ------- | ------------------------ |
| Cuenta archivada                     | `P0001` | `otto:account_archived`  |
| Cuenta inexistente o de otro usuario | `P0002` | `otto:account_not_found` |
| Nombre repetido entre las activas    | `23505` | —                        |

## Consecuencias

- El saldo de una cuenta sigue saliendo solo de sus asientos, incluido el inicial.
- El patrimonio de una tarjeta con deuda resta, como corresponde.
- Las tres funciones nuevas saltean RLS: tienen tests pgTAP de aislamiento entre usuarios.
- El color de etiqueta de la cuenta queda para la tarea del Inicio (necesita una columna).
