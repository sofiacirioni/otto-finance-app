# 0005 — Íconos con @react-native-vector-icons/ionicons

- Estado: aceptada
- Fecha: 2026-12-16

## Contexto

El diseño usa Ionicons (`icon/eye-outline`, `icon/chevron-forward`, `icon/mic-outline`…) y el spec lo confirma. En Expo SDK 58, `@expo/vector-icons` ya no viene con `expo` y la guía de íconos de Expo lo marca como deprecado; recomienda los paquetes de `@react-native-vector-icons`. Todavía no hay build de desarrollo: todo se prueba en Expo Go.

## Decisión

- Se usa **`@react-native-vector-icons/ionicons`** (14.0.0, instalado con `npx expo install`) con el **import por defecto**: `import { Ionicons } from '@react-native-vector-icons/ionicons'`.
- Con ese import, la fuente se carga en tiempo de ejecución con `ExpoAsset` y `ExpoFontLoader` (módulos incluidos en Expo Go). No hace falta código nativo. El módulo nativo `VectorIcons` solo se usa para `getImageSource` y es opcional.
- **No** se usa el import `/static` ni su config plugin: necesitan un build nativo. `npx expo install` agrega el plugin a `app.json` y se quitó a propósito; solo suma la fuente al `Info.plist`, lo que hace falta únicamente con `/static`.
- Los nombres de los íconos son los de Figma sin el prefijo `icon/`. El color sale de los tokens `icon/primary` e `icon/secondary`.
- No mezclar con paquetes de `@expo/vector-icons`: según Expo, combinarlos puede mostrar `?` o cuadrados vacíos.

## Consecuencias

- Un ícono aparece un instante después del primer render, mientras carga su fuente.
- Cuando exista el build de desarrollo se puede pasar al import `/static` con su plugin, para tener la fuente embebida desde el arranque.
