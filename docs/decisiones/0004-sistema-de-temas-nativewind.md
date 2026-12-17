# 0004 — Sistema de temas con NativeWind v5

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto

El diseño en Figma define cuatro temas (Otto, Mike, Saku y Pepe) como modos de la colección de variables `Theme`, más tres colecciones que no cambian con el tema: `Primitives` (paleta, oculta), `Dimensions` (espacios, radios, bordes) e `Illustration` (colores fijos de las mascotas). El tema se elige en Perfil y cambia en tiempo de ejecución, sin reiniciar la app.

El spec fija NativeWind para la UI y pide que el código use los mismos nombres que Figma. Con Expo SDK 58 hay dos opciones:

- **NativeWind 4.2.7**, la versión estable: usa Tailwind CSS 3 y está documentada para Expo 57. Cambia de tema con `vars()`, que la versión siguiente marca como deprecado.
- **NativeWind 5.0.0-rc.2**, una pre-release: usa Tailwind CSS 4 (tokens en CSS con `@theme`) y sus notas de versión la declaran para Expo 58, React Native 0.88.1, Reanimated 4.7.1 y Worklets 0.13.0, que son exactamente las versiones del proyecto. Cambia de tema con `VariableContextProvider`.

## Decisión

### Versión

NativeWind **5.0.0-rc.2** con versiones exactas, sin `^`:

| Paquete                | Versión    | Origen del pin                                      |
| ---------------------- | ---------- | --------------------------------------------------- |
| `nativewind`           | 5.0.0-rc.2 | Notas de rc.2                                       |
| `react-native-css`     | 4.0.0-rc.1 | Notas de rc.2 (tiene que coincidir con NativeWind)  |
| `tailwindcss`          | 4.1.12     | Docs de instalación v5 (peer: `>4.1.11`)            |
| `@tailwindcss/postcss` | 4.1.12     | Docs de instalación v5                              |
| `lightningcss`         | 1.30.1     | Docs v5; también como `overrides` en `package.json` |

Actualizar NativeWind es una tarea aparte: se cambian todos los pines juntos y se corren los tests de temas.

### Tokens: una sola fuente en TypeScript

`src/constants/tokens.ts` copia las colecciones de Figma con sus mismos nombres y es dominio puro (sin React Native):

- `primitives`: solo para armar los temas. Ningún componente los usa directo.
- `themes`: uno por modo, con los tokens semánticos de `Theme` ya resueltos a hex.
- `illustration`, `space`, `radius`, `stroke`, `shadow` y `typography`.

`src/global.css` declara en `@theme` los valores del tema Otto (el default) y Metro los deja sin inlinear (`inlineVariables.exclude`), porque cambian en tiempo de ejecución. Un test verifica que `global.css` coincide con `tokens.ts`, así no se desincronizan.

### Cambio de tema

`ThemeProvider` envuelve la app con `VariableContextProvider` y le pasa las variables CSS del tema activo. `useTheme()` devuelve el nombre, el setter y los tokens resueltos, para lo que no se estiliza con clases (SVG de las mascotas, barra de estado, gráficos).

El tema elegido se guarda **en el dispositivo** con `expo-sqlite/kv-store` y se lee de forma sincrónica al arrancar, para no mostrar un tema equivocado. Sincronizarlo con el perfil en Supabase queda para la pantalla de Perfil.

No hay modo oscuro: Figma no lo define.

### Contraste

`text/disabled` es `latte/700` en los cuatro temas, también en Figma (antes era el tono 400 de cada familia). El tono 400 daba entre 1.65:1 y 2.54:1 sobre el fondo de un botón deshabilitado, y se leía con dificultad. WCAG 1.4.3 exime a los componentes deshabilitados, pero los pedimos legibles con un piso de 3:1 (el umbral de WCAG para texto grande y componentes). `latte/700` da entre 4.47:1 y 5.19:1, y sigue distinguiéndose del texto habilitado. Los tonos 500 de Saku y Pepe no llegaban a 3:1, y el 700 de Saku es el rojo de `status/negative`.

El borde del textArea tampoco llegaba al mínimo. Sin foco usaba `border/disabled` (tono 200, entre 1.23:1 y 1.37:1 sobre surface), y con foco el tono 400 (entre 1.80:1 y 2.54:1). WCAG 1.4.11 pide 3:1 para el borde de un campo. Ahora los tres estados usan tokens iguales en los cuatro temas: `border/textarea` (`latte/700`, 5.19:1) sin foco, `border/textarea-active` (`honey/950`, 14.85:1) con foco, y `border/error` (`salmon/500`, el acento de las ilustraciones, 3.43:1) con error. El foco no puede ir en el color del tema porque Saku solo tiene tonos salmón, y el que llega a 3:1 se confundiría con el error. La leyenda del error va en `status/negative` (5.95:1), porque el salmón del borde no llega a 4.5:1 para letra chica. `border/disabled` queda para los botones deshabilitados.

`contrast.test.ts` verifica en los cuatro temas 4.5:1 para el texto habilitado de botones y campos, 3:1 para el deshabilitado y 3:1 para los bordes del textArea.

### Nombres de las clases

Los colores usan los nombres de Figma con el prefijo de la propiedad de Tailwind: `bg-background-primary`, `text-text-primary`, `border-border-primary`, `bg-status-positive`. Los radios son `rounded-small`, `rounded-medium`, `rounded-large` y `rounded-full`. La sombra es `shadow-solid`.

### Espaciado: escala de Tailwind limitada a Figma

Se mantiene la numeración de Tailwind (un paso = 4 px, `--spacing: 4px`), pero solo se usan los siete valores de Figma.

La escala no se puede cortar en el CSS: `nativewind/theme` importa `tailwindcss-safe-area` (clases como `pt-safe`), que necesita la variable base `--spacing`. Con esa variable definida, Tailwind genera cualquier paso (`p-5` daría 20 px). Por eso el límite lo hace cumplir un test (`spacing-classes.test.ts`) que recorre `src/` y falla si una clase de padding, margin o gap usa un paso que no está en la tabla.

| Clase de Tailwind | px  | Figma      |
| ----------------- | --- | ---------- |
| `*-1`             | 4   | `space/4`  |
| `*-2`             | 8   | `space/8`  |
| `*-3`             | 12  | `space/12` |
| `*-4`             | 16  | `space/16` |
| `*-6`             | 24  | `space/24` |
| `*-8`             | 32  | `space/32` |
| `*-12`            | 48  | `space/48` |

Los valores se escriben en px y no en rem, porque en nativo NativeWind no usa 16 px como base del rem.

### Tipografía

Fuentes estáticas de `@expo-google-fonts/fredoka` y `@expo-google-fonts/rubik`, una familia por peso (`Fredoka_700Bold`, `Rubik_500Medium`…), porque las fuentes variables no funcionan en React Native y `fontWeight` con fuentes cargadas no es confiable en Android. Se cargan con `useFonts` en el layout raíz: el plugin de `expo-font` necesita un build de desarrollo, que todavía no existe.

Un componente `Text` con `variant` aplica los 11 estilos de Figma, incluidos "body links" (subrayado) y "legales". `numbers` usa números tabulares con `style` (`fontVariant`), porque la clase `tabular-nums` no genera ese estilo en nativo.

El interlineado va en `global.css` como proporción (px de Figma / tamaño: 48/40 = 1.2), no en px. Tailwind lo escribe como `var(--tw-leading, …)`, y react-native-css 4.0.0-rc.1 pierde la unidad al resolver ese `var()` y lo multiplica por el tamaño de fuente: 48 px en un texto de 40 se volvía 1920. `tokens.ts` sigue en px, como Figma. `line-height.test.tsx` reproduce el bug y va a fallar cuando se arregle, para volver a px.

Los grosores de borde (`stroke/*`) quedan solo en `tokens.ts`: Tailwind 4 no tiene un namespace de tema para el ancho de borde.

## Plan B

Si NativeWind v5 da problemas que bloqueen (un bug sin salida en el RC, una incompatibilidad con una versión nueva de Expo, o que nunca llegue a estable), se vuelve a **estilos de React Native puros**: `StyleSheet` y `style` construidos desde `tokens.ts` y `useTheme()`.

Para que esa salida sea barata:

- Los tokens viven en TypeScript, no solo en CSS. `global.css` es una proyección de `tokens.ts`.
- `useTheme().tokens` ya da los valores resueltos del tema activo.
- La tipografía pasa por el componente `Text`, no por clases sueltas.

La migración sería reemplazar `className` por `style` en los componentes, sin tocar tokens ni contexto.

## Consecuencias

- Una dependencia central en pre-release: hay que seguir los RC de NativeWind y actualizar con los pines juntos.
- Los nombres de clases son los de Figma, aunque algunos repiten la palabra (`text-text-primary`).
- Un espaciado que no está en Figma hace fallar los tests: hay que agregarlo primero en Figma y en `tokens.ts`.
- Cambiar de tema no recarga la app y se recuerda entre sesiones en el mismo dispositivo.
