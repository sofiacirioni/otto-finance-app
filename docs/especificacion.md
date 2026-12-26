# Otto — Especificación del proyecto

Última actualización: 2026-12-16

Este documento es la fuente de verdad del alcance y las etapas. Las decisiones técnicas puntuales viven en `docs/decisiones/` (ADR) y el diseño en Figma: [Otto-app](https://www.figma.com/design/2HuCuZQwi7SD6ZzBxtcjYk/Otto-app).

## Resumen

Otto es una app móvil de finanzas personales que junta todas tus cuentas (bancos, Mercado Pago, efectivo, broker) en un solo lugar y las lleva como un libro contable, con la menor carga manual posible. Una mascota con IA te muestra tu situación, te ayuda a registrar movimientos por texto o voz, responde preguntas sobre tus datos y te resume las noticias económicas con fuentes.

- **Para quién:** personas en Argentina que usan varias cuentas y billeteras y no quieren planillas.
- **Principio de diseño:** tan simple como para que la use cualquiera. Colores cálidos, poco texto, la mascota como guía.
- **Objetivo del proyecto:** proyecto de portfolio, construido con buenas prácticas de la industria.

## Plataforma

App móvil para iOS y Android, hecha con Expo (React Native) y TypeScript. Si más adelante hace falta una versión web, Expo puede exportarla.

- Registrar es más rápido desde el celular, en el momento del gasto.
- Widgets en la pantalla de inicio (saldo y registro rápido) y notificaciones confiables.
- Micrófono nativo para registrar por voz.
- Demo para reclutadores: APK de Android, TestFlight en iOS y un video corto en el README.

## Stack técnico

| Capa                     | Elección                                                                       | Para qué                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| App móvil                | Expo (React Native) + TypeScript + Expo Router                                 | iOS y Android con un solo código                                                            |
| UI                       | NativeWind + Reanimated                                                        | Interfaz con los tokens del sistema de diseño, animaciones suaves                           |
| Tipografía               | Fredoka (títulos y montos grandes) + Rubik (texto), vía `@expo-google-fonts`   | Estilo redondeado y legible                                                                 |
| Mascotas                 | Etapa 1: SVG con `react-native-svg`. Etapa 2: Rive (runtime para React Native) | Expresiones fijas primero, animación con estados después                                    |
| Base de datos y login    | Supabase (PostgreSQL + Auth + Storage + Edge Functions)                        | Datos relacionales, aislamiento por usuario (RLS)                                           |
| Esquema                  | Migraciones con Supabase CLI + tipos TypeScript generados                      | Esquema tipado y versionado                                                                 |
| Validación               | Zod                                                                            | Formularios, API y respuestas de la IA                                                      |
| IA                       | API de Claude (u OpenAI), llamada desde Edge Functions                         | Registro por lenguaje natural, preguntas, categorización. Las claves nunca viajan en la app |
| Voz                      | Grabación con expo-audio + transcripción en el servidor (Whisper o similar)    | Audio a texto en español rioplatense                                                        |
| Noticias                 | LLM con búsqueda web y citas                                                   | Resumen económico con fuentes enlazadas                                                     |
| Cotizaciones             | API pública de cotizaciones del dólar                                          | Pasar USD a ARS en el patrimonio total                                                      |
| Gráficos                 | Victory Native                                                                 | Reportes y evolución del patrimonio                                                         |
| Tareas programadas       | Supabase Cron                                                                  | Noticias, cotizaciones, recordatorios                                                       |
| Widgets y notificaciones | expo-widgets + expo-notifications                                              | Saldo y registro rápido en la pantalla de inicio, recordatorios                             |
| Calidad                  | ESLint, Prettier, Jest, Maestro (end-to-end), GitHub Actions                   | Estilo uniforme, tests y CI en cada PR                                                      |
| Builds                   | EAS Build + EAS Update                                                         | APK, TestFlight y actualizaciones sin pasar por la tienda                                   |

## Navegación y secciones

Barra inferior, de izquierda a derecha: **Inicio · Perfil · ( + ) · Resumen · Otto**. Las secciones más frecuentes (Resumen y la mascota) quedan del lado del pulgar. Cada ícono lleva su nombre debajo. La pestaña de la mascota toma el nombre del tema activo (Otto, Mike, Saku o Pepe).

| Sección        | Contenido                                                                                                                                                                   | Etapa              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Inicio         | Patrimonio total, ingresos y egresos del mes, pestañas por cuenta, últimos movimientos                                                                                      | 1                  |
| Perfil         | Ajustes y datos del usuario (ver abajo)                                                                                                                                     | 1                  |
| + Registrar    | Registro manual, por texto o por voz (ver "Registrar")                                                                                                                      | 1 manual, 2 IA     |
| Resumen        | Pasado: ingresos y egresos por período y categoría, con gráficos. Próximos meses: proyecciones (cuotas de tarjeta, suscripciones). Más adelante: presupuestos por categoría | 2 y 3              |
| Mascota (Otto) | Resumen de noticias con fuentes y chat sobre tus finanzas                                                                                                                   | 2 chat, 4 noticias |

**Desde Inicio:** detalle de cuenta (historial), agregar cuenta, detalle de movimiento (editar o anular), transferencia entre cuentas propias, buscar y filtrar movimientos (posterior).

**Perfil:** tema y mascota · cuentas y categorías · moneda y cotización · importar archivos (CSV) · notificaciones y recordatorios · seguridad (huella o Face ID) · exportar datos y eliminar cuenta · tutorial · políticas y términos · conexiones (Gmail, Etapa 3) · cerrar sesión.

**Acceso y bienvenida:** carga, login, registro, recuperar contraseña, términos. La primera vez: elegir mascota y crear la primera cuenta con su saldo inicial.

## Registrar

Pantalla única, sin pantalla de confirmación aparte. Se abre desde el botón + y mantiene la barra inferior para poder navegar.

- **Arriba:** la mascota con un globo de diálogo y un campo para escribir en lenguaje natural, con botón de micrófono.
- **Abajo, siempre visible:** la tarjeta "Nuevo movimiento", que empieza vacía. Campos: tipo (Gasto / Ingreso / Transferencia), monto (sin signo; el tipo define el signo y el color), descripción, categoría, cuenta y fecha ("Hoy" por defecto). Botón **Guardar**, deshabilitado hasta que haya monto.
- **Carga manual:** el usuario completa la tarjeta directamente. Categoría y cuenta se eligen en listas que se abren desde abajo.
- **Cambio de moneda:** no es un tipo aparte. Una Transferencia entre cuentas de distinta moneda (por ejemplo, comprar dólares) muestra dos montos, el que sale y el que entra, y calcula la cotización. Se registra con la categoría de conversión del sistema; la cotización queda fechada con la fecha del movimiento (ver ADR 0003).
- **Texto o voz (Etapa 2):** la IA interpreta lo escrito o dictado y **completa la tarjeta**. El usuario revisa, corrige y guarda. La IA nunca escribe en el libro contable sin confirmación. La propuesta vive solo en pantalla hasta que el usuario guarda: no se persiste como pendiente.
- **Modo voz:** fondo oscuro sobre toda la pantalla (incluida la barra) con la mascota en estado Escuchando, la transcripción en vivo y una X para cancelar. Después, estado Pensando. Si no entendió: estado Confused, "No te entendí, ¿probás de nuevo?" con botones Escribirlo y Reintentar.
- **Varios movimientos en un dictado:** la tarjeta indica "Movimiento 1 de 2" y al guardar pasa al siguiente.
- **Preguntas:** si lo dicho es una consulta ("¿cuánto gasté en delivery este mes?") y no un registro, la mascota responde breve en el globo y ofrece "Seguir en el chat", que abre la pestaña de la mascota con la conversación iniciada. Si es ambiguo, pregunta si registrar o consultar.
- **Al guardar:** la mascota festeja (Cheers) y la tarjeta queda lista para otro registro.
- **Edición posterior:** cualquier movimiento guardado se puede editar o anular desde su detalle.

## Mascotas y temas

Cuatro mascotas, cada una con su tema de color: **Otto** (oso, tema por defecto; "Otto" significa riqueza en germánico), **Mike** (golden retriever), **Saku** (gata) y **Pepe** (rana).

- El tema se elige en Perfil. Cambia colores, mascota, decoración y fondo con patrón. En Figma lo maneja la variable `mascot`; en código, un contexto de tema.
- **Expresiones** (componente `Pet`, propiedades Name × Expresion):

| Expresión  | Cuándo aparece                                    |
| ---------- | ------------------------------------------------- |
| Default    | Estado normal                                     |
| Greeting   | Bienvenida, login, primer ingreso del día         |
| Listening  | Modo voz, mientras graba                          |
| Thinking   | Mientras la IA procesa                            |
| Explaining | Pestaña de la mascota: noticias y respuestas      |
| Pampered   | Al tocar a la mascota (caricia)                   |
| Overspend  | Una categoría supera lo habitual o el presupuesto |
| Confused   | "No te entendí"                                   |
| Cheers     | Al registrar o al lograr algo                     |
| Error      | Algo salió mal                                    |
| Offline    | Sin conexión                                      |

- **Accesorios** (componente aparte `Accessory`): gorro de cumpleaños y de Navidad, combinables con cualquier expresión.
- **Ideas para más adelante:** modo dormido al abrir la app después de medianoche; modo vacaciones (descartado por ahora).
- **Estados vacíos:** en Inicio y la primera vez, la mascota guía al usuario hacia el +. En vacíos secundarios, ilustraciones simples (por ejemplo, "Not found" con lupa).
- **Animación:** Etapa 1 con SVG fijos por expresión. Etapa 2 en Rive: una mascota base por personaje con piezas separadas (brazos, pies, orejas, cara, ojos, boca) y las expresiones como estados.

## Sistema de diseño

Definido en Figma. El código usa los mismos nombres.

- **Colecciones de variables:** `Primitives` (paleta, oculta), `Theme` (tokens semánticos con modos Otto, Mike, Saku y Pepe), `Dimensions` (espacios en múltiplos de 4, radios, grosores de borde) e `Illustration` (colores fijos de las mascotas y adornos).
- **Reglas:** los componentes usan solo tokens de `Theme`, nunca primitivos. Los colores de estado (`status/positive`, `status/negative`) y de etiquetas de cuenta (`tag/*`) no dependen del tema.
- **Tipografía:** escala modular 1,25 con base 16. Display, Title-1 y Title-2 en Fredoka; subtitle, body, smaller-body, tags, buttons y numbers en Rubik. Montos en listas con números tabulares.
- **Retícula:** 4 columnas, márgenes de 24 y separación de 16, en pantallas de 390 de ancho.
- **Componentes:** primary-button, secondary-button, textArea (con ícono intercambiable), form-card (con espacios Contenido y Pie), field-row, type-selector, movement-row, account-chip, account-tab, date-header, section-tag, balance-card, speech-bubble, menu (variante Active por sección), íconos (Ionicons), Pet, Accessory, Deco, Pattern.
- **Texto de la interfaz:** castellano rioplatense con voseo ("Ingresá", "Revisá", "¿Querés…?"). Montos con formato argentino: `$ 189.992.939`, con signo + o − en listas.

## Arquitectura y principios

Cada fuente de datos es un **conector** intercambiable (manual, importación de archivos, mails, Open Finance en el futuro). Todo lo que entra pasa por el mismo formato y termina en un único libro contable.

**Modelo de datos** (detalle en `docs/decisiones/0002-esquema-base-doble-partida.md` y `0003-broker-cambio-de-moneda-pendientes.md`):

- Doble partida: `profiles`, `accounts`, `categories`, `transactions`, `entries`. Los asientos de cada transacción suman cero por moneda.
- Una transferencia entre cuentas propias es un movimiento entre cuentas, no un gasto. Pagar el resumen de la tarjeta también.
- Montos en enteros (centavos) y moneda por cuenta (ARS, USD). Nunca `float` para plata.
- Escrituras solo por funciones de la base (`registrar_transaccion`, `editar_transaccion`, `anular_transaccion`), con `auth.uid()`. RLS en todas las tablas.
- Cada movimiento guarda su origen (`manual`, `import`, `email`, `assistant`) y un identificador externo para evitar duplicados.

**Asistente (texto o voz):**

1. Si es voz, el audio se transcribe en el servidor.
2. El texto va al LLM con herramientas: `registrar_movimiento` (prepara la tarjeta para confirmar; la propuesta no se guarda hasta que el usuario confirma) y herramientas de consulta (`consultar_movimientos`, `resumen_por_categoria`, `saldo_de_cuentas`).
3. El modelo distingue registro de consulta. Las consultas usan SQL real: la IA no inventa números, solo interpreta y redacta.
4. Las respuestas se validan con Zod.

**Buenas prácticas:**

- Carpetas por funcionalidad (`src/features/<nombre>/{ui,domain,data}`); `src/app/` solo para rutas.
- `CLAUDE.md` con convenciones; esta especificación como referencia de alcance.
- Una rama y un PR por funcionalidad, conventional commits y CI con lint, tipos y tests.
- Decisiones importantes en `docs/decisiones/` (ADR).
- Secretos solo en variables de entorno o en el servidor.

## Etapas

Cada etapa termina con algo que funciona y se puede mostrar.

### Etapa 0 — Base del proyecto (hecha)

Repositorio con Expo y TypeScript, ESLint, Prettier, Jest y CI; `CLAUDE.md`; Supabase con login y esquema base de doble partida con tests de base de datos.

### Etapa 1 — MVP: cuentas y libro contable

- Tokens, temas y componentes base desde Figma; fuentes; mascotas como SVG.
- Navegación con la barra inferior; login, registro y recuperar contraseña.
- Pendiente, después del primer build de desarrollo con EAS: login con Google y Apple. Apple es obligatorio en iOS si ofrecemos Google (App Store Review Guidelines 4.8).
- Bienvenida: elegir mascota y crear la primera cuenta.
- Cuentas: crear, editar y archivar (banco, billetera, efectivo, broker, tarjeta) con moneda, saldo inicial y color de etiqueta. Detalle con historial. El saldo inicial es una transacción de apertura y una cuenta archivada no acepta movimientos (ADR 0008).
- Registrar en modo manual con la tarjeta (tipo, monto, descripción, categoría, cuenta, fecha).
- Detalle de movimiento: editar y anular. Transferencias entre cuentas propias.
- Cambio de moneda: Transferencia entre cuentas de distinta moneda con dos montos y cotización calculada, registrada con la categoría de conversión (ADR 0003).
- Inicio: patrimonio total, ingresos y egresos del mes, pestañas por cuenta y últimos movimientos.
- Perfil con las opciones básicas (tema, categorías, cerrar sesión).
- Importación de CSV de Mercado Pago y de un banco, con vista previa y detección de duplicados.
- Estados vacíos, error y sin conexión con la mascota.

**Terminado cuando:** podés cargar un mes real de tus cuentas y el patrimonio total coincide con la realidad.

### Etapa 2 — Inteligencia: asistente y mascota animada

- Entrada por texto en Registrar que completa la tarjeta.
- Voz con el modo escuchando, pensando y no te entendí; varios movimientos por dictado.
- Detección de preguntas con respuesta rápida y "Seguir en el chat".
- Pestaña de la mascota con chat sobre tus datos.
- Categorización automática que aprende de las correcciones.
- Resumen: gastos por categoría y período, comparación con el período anterior, evolución del patrimonio.
- Mascota animada en Rive con sus estados; caricia al tocarla.
- Cotización del dólar para sumar cuentas en USD.

**Terminado cuando:** registrás un gasto hablando y la mascota responde bien 10 preguntas de prueba sobre tus datos.

### Etapa 3 — Automatización

- Conexión con Gmail (OAuth, solo lectura): detecta avisos de bancos y billeteras y crea movimientos pendientes de confirmar. Acá se crea la tabla de pendientes (ADR 0003).
- Importación de resúmenes en PDF.
- Detección de suscripciones y pagos recurrentes; proyecciones en Resumen (próximos meses).
- Broker: solo importación de archivos, sin credenciales. La cuenta broker registra solo plata (ADR 0003).
- Widgets de la pantalla de inicio y notificaciones de recordatorio.
- Presupuestos por categoría (reacción Overspend de la mascota).

**Terminado cuando:** la mayoría de los movimientos de un mes entra sin carga manual, salvo el efectivo.

### Etapa 4 — Noticias y contexto

- Resumen económico diario (dólar, inflación, tasas, mercados), generado con búsqueda web y guardado con sus fuentes.
- La mascota presenta los 3 a 5 puntos más importantes, cada uno con su enlace.
- Chat sobre las noticias cruzado con tus saldos ("¿esto afecta mis ahorros en dólares?"), sin recomendar inversiones.

**Terminado cuando:** el resumen se genera solo cada mañana, con fuentes que funcionan, y el chat responde usando tus saldos reales.

## Fuera de alcance y riesgos

**Fuera de alcance**

- Conexión directa con bancos y billeteras: depende de Open Finance, que en Argentina todavía no funciona.
- Scraping del home banking con usuario y contraseña, y conexión con brokers por API con credenciales del usuario.
- Tenencias del broker (acciones, bonos, cedears): hasta que haya un ADR propio.
- Hacer pagos o transferencias reales desde la app: solo lectura y registro.
- Recomendaciones de inversión: la mascota informa, no aconseja.
- Modo vacaciones (detección de gastos en el exterior), por ahora.

**Riesgos**

| Riesgo                                                  | Mitigación                                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Cambia el formato de los CSV o de los mails de un banco | Un parser por fuente, con tests sobre archivos de ejemplo                                     |
| La IA interpreta mal un monto o una cuenta              | Siempre completa la tarjeta y el usuario confirma; validación con Zod                         |
| Costo de las APIs de IA                                 | Modelos chicos para categorizar, límite de uso por usuario, noticias generadas una vez al día |
| Datos financieros sensibles                             | RLS, funciones con `auth.uid()`, tokens cifrados, permisos mínimos                            |

**Open Finance:** sistema regulado por el BCRA (Decreto 353/2025) en el que el usuario autoriza a una app a leer sus datos bancarios por una API oficial. Para bancos y billeteras todavía no tiene fecha, así que no se programa ahora: queda prevista la interfaz de conectores.

## Fuentes

- [Open Finance existe "por decreto" pero aún no funciona — iProUP, noviembre 2026](https://www.iproup.com/finanzas/73032-finanzas-abiertas-open-finance-argentina-que-falta-incentivos-banco-central-noviembre-2026.amp)
- [Google Finance adds AI features for research — Google](https://blog.google/products-and-platforms/products/search/new-google-finance-ai-deep-search/)
- [Reporte de dinero en cuenta — Mercado Pago Developers](https://www.mercadopago.com.ar/developers/en/docs/mp-point-legacy/additional-content/reports/account-money/introduction)
