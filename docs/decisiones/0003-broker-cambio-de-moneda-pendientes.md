# 0003 — Broker sin credenciales, cambio de moneda y pendientes del asistente

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto

El ADR 0002 dejó tres temas fuera de alcance o abiertos: las tenencias del broker, la compra y venta de dólares, y dónde viven los movimientos pendientes del asistente. Al escribir la especificación aparecieron preguntas concretas sobre cada uno:

- La especificación preveía "sincronización por API" con brokers. Varias de esas APIs piden usuario y contraseña del broker, y CLAUDE.md deja fuera de alcance conectarse con credenciales.
- Pasar plata entre una cuenta en pesos y una en dólares es muy común en Argentina, pero la tarjeta de Registrar solo tenía Gasto, Ingreso y Transferencia.
- La regla 4 de CLAUDE.md dice que lo que propone la IA entra como pendiente, y el ADR 0002 menciona una tabla de pendientes, pero en Registrar la propuesta ya se muestra en una tarjeta que el usuario confirma.

## Decisión

### 1. Broker: solo importación, solo plata

- Ninguna conexión con brokers usa credenciales del usuario, ni por API ni por scraping.
- En Etapa 3 la cuenta `broker` se alimenta solo por importación de archivos, con `source = 'import'` y `external_id` como cualquier otro conector.
- Una cuenta `broker` registra solo plata (saldo disponible en ARS o USD). Las tenencias (acciones, bonos, cedears) quedan fuera de alcance hasta un ADR propio.

### 2. Cambio de moneda: una Transferencia con dos montos

- Entra en Etapa 1. No es un tipo nuevo: es una **Transferencia** entre dos cuentas propias de distinta moneda.
- Cuando las monedas de las cuentas difieren, la tarjeta muestra dos montos (el que sale y el que entra) y calcula la cotización a partir de ellos.
- Se registra con la categoría de conversión, de modo que los asientos sigan sumando cero por moneda (invariante del ADR 0002). Ejemplo, comprar USD 100 con $ 120.000 (montos en unidades para leer; en la base van en centavos):
  - Banco −120.000 ARS · Conversión +120.000 ARS
  - Conversión −100 USD · Cuenta USD +100 USD
  - Cotización: 1.200 ARS por USD.
- **Categoría de conversión:** nuevo valor `conversion` en `category_kind`. Es una categoría del sistema, una por usuario (como "Saldo inicial"): no se crea, edita ni borra desde la app, y los reportes de gastos e ingresos la ignoran. Alcanza con una sola porque la moneda la lleva cada asiento, no la categoría; el ADR 0002 hablaba de "una por moneda", y esto lo reemplaza.
- **Cotización fechada:** la cotización es el cociente entre los dos montos y su fecha es `occurred_at` de la transacción. No se guarda en una columna aparte: se deriva de los asientos, igual que los saldos, así no puede desincronizarse.
- La migración (nuevo valor del enum, categoría por defecto para usuarios nuevos y existentes, políticas RLS como `opening`) se hace en la tarea de cambio de moneda de Etapa 1, con sus tests pgTAP. Hecha junto con Registrar en modo manual: `20261226120000_categoria_conversion_enum.sql` y `20261226120100_categoria_conversion.sql` (la categoría se llama "Conversión de moneda"), con tests en `supabase/tests/database/conversion.test.sql`.

### 3. Pendientes del asistente

- **Etapa 2:** la propuesta del asistente (texto o voz) vive solo en pantalla, en la tarjeta de Registrar, hasta que el usuario guarda. No se persiste nada antes de confirmar; al guardar se registra con `source = 'assistant'`. Si el usuario sale de la pantalla, la propuesta se pierde.
- **Etapa 3:** con Gmail los movimientos llegan sin que el usuario esté mirando, así que ahí se crea la tabla de pendientes (con RLS, `source` y `external_id`). Al confirmarse, un pendiente se registra en el libro por `registrar_transaccion`.

Esto cumple la regla 4: la IA propone y el usuario confirma; lo único que cambia es dónde vive la propuesta en cada etapa.

## Consecuencias

- No hay credenciales de brokers que guardar ni proteger.
- El patrimonio en un broker queda incompleto (sin tenencias) hasta el ADR que las modele.
- Comprar o vender dólares no aparece como gasto ni ingreso en los reportes, y la cotización de cada operación queda disponible sin una tabla extra.
- Los reportes que hoy ignoran `opening` deben ignorar también `conversion`.
- Etapa 2 no necesita migraciones para el asistente; la tabla de pendientes se diseña recién con el conector de Gmail.
