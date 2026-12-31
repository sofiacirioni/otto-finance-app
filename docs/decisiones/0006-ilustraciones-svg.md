# 0006 — Ilustraciones como SVG generados desde Figma

- Estado: aceptada
- Fecha: 2026-12-18

## Contexto

El spec pide para la Etapa 1 las mascotas como SVG fijos con `react-native-svg`. En Figma hay cuatro component sets de ilustración:

- `Pet` (Name × Expresion): 4 mascotas × 12 variantes. Once son las expresiones del spec; la duodécima, "Not found", es la ilustración de estado vacío (la mascota con una lupa dentro de un círculo).
- `Deco` (Theme): estrella (Otto), hoja (Mike), sakura (Saku) y nube (Pepe).
- `Accessory` (Type): gorros de cumpleaños y de Navidad.
- `Pattern` (Name): el cuadrillé de fondo de cada tema. Es un PNG de 2×2 cuadrados repetido.

Hay que decidir cómo entran al código, cuánto pesan y cómo se dibuja el patrón.

## Decisión

### SVG → componentes de react-native-svg, generados una vez y commiteados

`scripts/illustrations/generate.mjs` toma los SVG exportados de Figma y escribe un módulo TSX por grupo en `src/features/pet/ui/generated/`: uno por mascota (11 expresiones), uno para "Not found", uno para Deco y uno para los gorros. Los archivos generados se commitean y no se editan a mano.

- **Sin dependencias nuevas** para la conversión (ni SVGR ni `react-native-svg-transformer`). Los SVG de Figma usan pocas cosas (`g`, `path`, `ellipse`, `circle`, `rect`, `mask`, `clipPath`) y el script falla si aparece otra.
- **Limpieza.** El export de Figma trae el fondo del canvas, el rectángulo de la página y el borde punteado del component set. El script se queda solo con el grupo de la variante.
- **Máscaras → recortes.** "Not found" usa una máscara circular opaca. Se dibuja como `ClipPath`, que react-native-svg soporta igual en iOS, Android y web.
- **Colores resueltos.** Los colores quedan como hex, iguales a los de la colección `Illustration`. Un test verifica que cada color de los archivos generados esté en `illustration` de `tokens.ts`, sin excepciones: un color nuevo en Figma tiene que entrar primero como variable de `Illustration`.

`scripts/illustrations/manifest.json` lista cada componente de Figma: su id de nodo y su marco (posición y tamaño dentro del frame "Design system components"). El Christmas está girado −179,49° en Figma: para él vale la caja real del nodo, no su `x`/`y`.

### El marco de Figma es la caja de layout

El SVG exportado incluye todo lo que sobresale del componente (el "?" de Confused, las ✕ de Error), así que cada variante tiene otro tamaño. Si se dibujara cada SVG con su propio tamaño, la mascota saltaría al cambiar de expresión.

Por eso cada ilustración guarda el `frame` del componente dentro de su SVG. `IllustrationView` usa ese marco como caja de layout y dibuja el SVG desplazado, dejando que lo que sobresale quede afuera (`overflow: visible`). Todas las expresiones de una mascota ocupan exactamente lo mismo.

Los gorros se ubican con coordenadas relativas al marco de `Pet` (`accessoryPlacements` en el dominio). Salen de las composiciones "Birthday variant" y "Christmas variant" de Figma, que muestran cada gorro sobre la expresión Default.

### Peso del bundle: todo estático

Los cuatro módulos de mascota y los tres chicos suman unos 315 KB de código fuente sin minificar, unos 6 KB por variante. Se importan de forma estática.

- No vale la pena cargarlos de forma diferida: en nativo, Metro no divide el bundle (`import()` solo genera chunks en web).
- Si en algún momento pesa, se puede minificar el `d` de los paths al generar (redondear a 1 decimal ahorra cerca de un tercio).
- En la Etapa 2, con Rive, cada mascota pasa a un `.riv` en `assets/`, que se carga aparte del JS. Estos módulos quedan para "Not found", Deco y los gorros.

### Patrón: SVG con los tokens del tema, no el PNG

El PNG de Figma es un cuadro de 24 px (la imagen de 612 px a escala 0,0392) con cuatro cuadrados de 12 px, al 30 % de opacidad sobre blanco. Medidos en el PNG, sus colores son exactamente `background/primary-disabled` (arriba a la izquierda y abajo a la derecha), `background/primary` (abajo a la izquierda) y blanco (arriba a la derecha).

`PatternBackground` lo dibuja con un `<Pattern>` de react-native-svg y esos tokens:

- no pesa nada;
- se ve nítido en cualquier densidad;
- cambia de tema sin cargar otra imagen;
- no se desincroniza de los tokens.

El cuadrado blanco queda vacío y se ve el fondo `background/surface`, que es el blanco del sistema (no `#ffffff`). Un test compara los colores del patrón con los del PNG de Figma en los cuatro temas.

### Íconos del menú: el mismo script, con colores por rol

Los íconos de la barra inferior (`home-icon`, `profile-icon`, `resume-icon`, `chat-bot-icon` y el `add-circle` del componente `menu`) no son Ionicons: son vectores propios de Figma con variante inactiva (de línea) y activa (rellena). Entran por el mismo script, como `kind: "icon"` en `manifest.json`, con dos diferencias (agregado el 2026-12-21):

- **SVG del nodo solo.** Se usa el SVG del tamaño del ícono que devuelven `download_assets` o `get_design_context`, no el export con el canvas. El grupo raíz es el que nombra `figmaName`.
- **Sin colores fijos.** El color de un ícono depende del tema y del estado (activo: `background/accent`; inactivo: `icon/primary`). `colors` del manifest traduce cada hex de Figma a un rol (`color`, o `fill`/`plus`/`border` en el +) y el componente generado recibe `colors`. El script falla si aparece un hex sin rol, y un test verifica que el módulo generado no tenga ningún hex.

Se generan en `src/features/navigation/ui/generated/menu-icons.tsx` y se dibujan con `IconView`. En Figma solo está el ícono de Otto: los otros temas lo usan hasta que existan los suyos (`petTabIcons` en `main-menu.tsx`).

### Excepción: la cola del globo de diálogo

La cola de `speech-bubble/izquierda` es un trazo de tres puntos con sombra sólida, y Figma exporta esa sombra como filtro, que el script no convierte. Se dibuja a mano en `src/features/pet/ui/speech-bubble.tsx` con las medidas del export, con los colores del tema y con la sombra como copia corrida del trazo (igual que `shadow-solid`). Si la cola cambia en Figma, hay que actualizar esas medidas.

### API

- `Pet`, `Deco`, `PatternBackground` y `EmptyIllustration` toman la mascota del tema activo si no se les pasa `name`.
- `Pet` tiene las 11 expresiones del spec; "Not found" va aparte, en `EmptyIllustration type="not-found"`.
- `StateView type="empty | not-found | error | offline"` arma ilustración, título, mensaje y una acción opcional. Usa Greeting, Not found, Error y Offline.

## Para regenerar

1. Exportar como SVG cada nodo de `manifest.json` (por ejemplo, con `download_assets` del MCP de Figma) y guardarlo como `<file>.svg` en una carpeta.
2. `node scripts/illustrations/generate.mjs <carpeta>`. Con `--only <kind>` (`icon`, `pet`, `notFound`, `deco`, `accessory`) se regenera solo ese grupo y alcanza con exportar sus SVG.
3. `npx jest src/features/pet src/features/navigation`: el test de colores avisa si apareció un color fuera de `Illustration`, o un hex fijo en los íconos.

Si cambia la posición o el tamaño de un componente en Figma, hay que actualizar su marco en `manifest.json`.

## Consecuencias

- Unos 315 KB de TSX generado en el repo. No se revisan a mano: se revisa el script y los tests.
- `Illustration` sumó `illustration/question` (el "?" de Confused) y `illustration/deco-<tema>-fill` y `-stroke` (relleno y trazo punteado de cada Deco). Antes usaban `text/disabled` y primitivos sueltos.
- El gorro queda fijo respecto del marco: en expresiones donde la cabeza se mueve (Greeting, Offline, Error) puede no calzar. Si hace falta, se agrega la posición por expresión. El de cumpleaños va 5,5 unidades más abajo que en las composiciones de Figma (1 px con la mascota a 72 px), porque así apoya mejor.
- El estado vacío de `StateView` usa Greeting de forma provisoria: va a tener su propia ilustración.
- Lo que sobresale del marco no ocupa lugar en el layout: quien use `Pet` con Confused, Error o un gorro tiene que dejar espacio.
