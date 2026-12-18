/**
 * Tokens del sistema de diseño, copiados de las colecciones de variables de Figma
 * (archivo "Otto-app"). Los nombres son los mismos que en Figma.
 *
 * Es la única fuente de verdad: `src/global.css` es una proyección de este archivo
 * y un test verifica que coincidan. Ver docs/decisiones/0004-sistema-de-temas-nativewind.md.
 */

/** Colección `Primitives` (oculta en Figma). Solo se usa para armar los temas. */
const primitives = {
  'honey/100': '#ffeec6',
  'honey/200': '#ffd97f',
  'honey/300': '#ffc34a',
  'honey/400': '#ffab20',
  'honey/600': '#dd6202',
  'honey/950': '#461302',
  'honey/950-alpha-80': '#461302cc',
  'latte/200': '#eed4ba',
  'latte/300': '#e4ba94',
  'latte/700': '#8f5f3f',
  'lime/100': '#eef4d3',
  'lime/200': '#dde9ad',
  'lime/300': '#c4d979',
  'lime/400': '#adc853',
  'lime/500': '#8fad35',
  'lime/700': '#556922',
  'salmon/100': '#ffe3e1',
  'salmon/200': '#ffccc9',
  'salmon/300': '#fea8a3',
  'salmon/400': '#fb766e',
  'salmon/500': '#f24b41',
  'salmon/700': '#bc2219',
  'sky/100': '#d9f3f4',
  'sky/200': '#bbe8ea',
  'sky/300': '#87d4d9',
  'sky/400': '#4ebac2',
  'sky/500': '#339da7',
  'sky/700': '#2a6974',
  'neutral/white': '#fafafa',
} as const;

const p = primitives;

export const themeNames = ['otto', 'mike', 'saku', 'pepe'] as const;
export type ThemeName = (typeof themeNames)[number];
export const defaultThemeName: ThemeName = 'otto';

/** Tokens de `Theme` que son iguales en los cuatro modos. */
const shared = {
  'text/primary': p['honey/950'],
  'text/secondary': p['latte/700'],
  // Igual en los 4 temas: el tono 400 de cada familia daba 1.65–2.54:1. Ver ADR 0004.
  'text/disabled': p['latte/700'],
  'text/inverse': p['neutral/white'],
  'border/primary': p['honey/950'],
  // Bordes del textArea, iguales en los 4 temas: los tonos 200 y 400 de cada familia daban
  // 1.2–2.5:1 sobre surface, y WCAG 1.4.11 pide 3:1 para el borde de un campo. Ver ADR 0004.
  'border/textarea': p['latte/700'],
  'border/textarea-active': p['honey/950'],
  'border/error': p['salmon/500'],
  'background/surface': p['neutral/white'],
  'background/overlay': p['honey/950-alpha-80'],
  'status/positive': p['lime/700'],
  'status/negative': p['salmon/700'],
  'icon/primary': p['honey/950'],
  'icon/secondary': p['latte/700'],
  'tag/blue-bg': p['sky/100'],
  'tag/blue-text': p['sky/700'],
  'tag/yellow-bg': p['honey/200'],
  'tag/yellow-text': p['honey/950'],
  'tag/green-bg': p['lime/100'],
  'tag/green-text': p['lime/700'],
  'tag/pink-bg': p['salmon/100'],
  'tag/pink-text': p['salmon/700'],
} as const;

type ThemeOwnColors = {
  'background/primary': string;
  'background/primary-pressed': string;
  'background/primary-disabled': string;
  'background/accent': string;
  'text/link': string;
  'text/link-subtle': string;
  'border/disabled': string;
};

export type ThemeColorName = keyof typeof shared | keyof ThemeOwnColors | 'shadow/primary';
export type ThemeColors = Record<ThemeColorName, string>;

function buildTheme(own: ThemeOwnColors): ThemeColors {
  // En Figma, `shadow/primary` es un alias de `background/primary`.
  return { ...shared, ...own, 'shadow/primary': own['background/primary'] };
}

/** Colección `Theme`, un objeto por modo. */
export const themes: Record<ThemeName, ThemeColors> = {
  otto: buildTheme({
    'background/primary': p['honey/200'],
    'background/primary-pressed': p['honey/300'],
    'background/primary-disabled': p['honey/100'],
    'background/accent': p['honey/600'],
    'text/link': p['sky/700'],
    'text/link-subtle': p['honey/600'],
    'border/disabled': p['honey/200'],
  }),
  mike: buildTheme({
    'background/primary': p['lime/200'],
    'background/primary-pressed': p['lime/300'],
    'background/primary-disabled': p['lime/100'],
    'background/accent': p['lime/500'],
    'text/link': p['honey/600'],
    'text/link-subtle': p['lime/700'],
    'border/disabled': p['lime/200'],
  }),
  saku: buildTheme({
    'background/primary': p['salmon/200'],
    'background/primary-pressed': p['salmon/300'],
    'background/primary-disabled': p['salmon/100'],
    'background/accent': p['salmon/500'],
    'text/link': p['lime/700'],
    'text/link-subtle': p['salmon/700'],
    'border/disabled': p['salmon/200'],
  }),
  pepe: buildTheme({
    'background/primary': p['sky/200'],
    'background/primary-pressed': p['sky/300'],
    'background/primary-disabled': p['sky/100'],
    'background/accent': p['sky/500'],
    'text/link': p['salmon/700'],
    'text/link-subtle': p['sky/700'],
    'border/disabled': p['sky/200'],
  }),
};

/** Nombre visible de la mascota de cada tema (variable `mascot` de Figma). */
export const mascotNames: Record<ThemeName, string> = {
  otto: 'Otto',
  mike: 'Mike',
  saku: 'Saku',
  pepe: 'Pepe',
};

/** Colección `Illustration`: colores fijos de mascotas y adornos, no cambian con el tema. */
export const illustration = {
  'illustration/outline': p['honey/950'],
  'illustration/white': p['neutral/white'],
  'illustration/otto-fur': p['latte/300'],
  'illustration/otto-fur-light': p['latte/200'],
  'illustration/mike-fur': p['honey/200'],
  'illustration/mike-fur-light': p['honey/100'],
  'illustration/saku-fur': p['neutral/white'],
  'illustration/saku-spot': p['latte/300'],
  'illustration/saku-spot-light': p['latte/200'],
  'illustration/pepe-skin': p['lime/300'],
  'illustration/pepe-skin-light': p['lime/100'],
  'illustration/accent': p['salmon/500'],
  'illustration/accent-dark': p['salmon/700'],
  'illustration/accent-light': p['salmon/300'],
  'illustration/blush': p['salmon/100'],
  'illustration/star': p['honey/300'],
  'illustration/star-light': p['honey/100'],
  'illustration/honey': p['honey/200'],
  'illustration/water': p['sky/300'],
  'illustration/water-light': p['sky/100'],
  // El "?" de Confused.
  'illustration/question': p['honey/400'],
  // Relleno y trazo punteado de cada `Deco`.
  'illustration/deco-otto-fill': p['honey/100'],
  'illustration/deco-otto-stroke': p['honey/400'],
  'illustration/deco-mike-fill': p['lime/100'],
  'illustration/deco-mike-stroke': p['lime/500'],
  'illustration/deco-saku-fill': p['salmon/100'],
  'illustration/deco-saku-stroke': p['salmon/300'],
  'illustration/deco-pepe-fill': p['sky/100'],
  'illustration/deco-pepe-stroke': p['sky/500'],
} as const;

/**
 * Colección `Dimensions`, `space/*`. La clave es el paso de Tailwind (1 paso = 4 px):
 * `p-4` son 16 px = `space/16`. Solo existen estos siete pasos.
 */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  12: 48,
} as const;

/** Colección `Dimensions`, `radius/*`. */
export const radius = {
  small: 8,
  medium: 12,
  large: 20,
  full: 999,
} as const;

/** Colección `Dimensions`, `stroke/*` (grosores de borde). */
export const stroke = {
  fine: 1.5,
  medium: 3.5,
  thick: 7,
} as const;

/** Estilo de efecto `solid-shadow`: sombra sólida, sin desenfoque, color `shadow/primary`. */
export const solidShadow = { offsetX: -7, offsetY: 7, blur: 0 } as const;

/** Familias cargadas con `useFonts`: una por peso, con el nombre del archivo estático. */
export const fontFamilies = {
  'fredoka-semibold': 'Fredoka_600SemiBold',
  'fredoka-bold': 'Fredoka_700Bold',
  'rubik-light': 'Rubik_300Light',
  'rubik-regular': 'Rubik_400Regular',
  'rubik-medium': 'Rubik_500Medium',
  'rubik-semibold': 'Rubik_600SemiBold',
} as const;

export type FontFamilyKey = keyof typeof fontFamilies;

type TextStyleToken = {
  family: FontFamilyKey;
  size: number;
  lineHeight: number;
  underline?: true;
  tabularNumbers?: true;
};

/** Estilos de texto de Figma. Interlineado en px, como en Figma. */
export const typography = {
  display: { family: 'fredoka-bold', size: 40, lineHeight: 48 },
  'title-1': { family: 'fredoka-bold', size: 32, lineHeight: 40 },
  'title-2': { family: 'fredoka-semibold', size: 24, lineHeight: 32 },
  subtitle: { family: 'rubik-semibold', size: 20, lineHeight: 28 },
  body: { family: 'rubik-regular', size: 16, lineHeight: 24 },
  'smaller-body': { family: 'rubik-regular', size: 14, lineHeight: 20 },
  tags: { family: 'rubik-medium', size: 12, lineHeight: 16 },
  buttons: { family: 'rubik-medium', size: 16, lineHeight: 20 },
  numbers: { family: 'rubik-medium', size: 16, lineHeight: 24, tabularNumbers: true },
  'body-links': { family: 'rubik-regular', size: 14, lineHeight: 20, underline: true },
  legales: { family: 'rubik-light', size: 12, lineHeight: 16 },
} as const satisfies Record<string, TextStyleToken>;

export type TextVariant = keyof typeof typography;

/** Nombre de la variable CSS de un color del tema: `text/primary` → `--color-text-primary`. */
export function cssColorVar(name: ThemeColorName): `--${string}` {
  return `--color-${name.replace('/', '-')}`;
}

/** Variables CSS de un tema, en el formato que espera `VariableContextProvider`. */
export function themeCssVariables(name: ThemeName): Record<`--${string}`, string> {
  const colors = themes[name];
  return Object.fromEntries(
    (Object.keys(colors) as ThemeColorName[]).map((key) => [cssColorVar(key), colors[key]]),
  );
}

/** Colores que cambian según el tema: son los únicos que Metro no debe inlinear. */
export const themeDependentColorNames: ThemeColorName[] = (
  Object.keys(themes.otto) as ThemeColorName[]
).filter((key) => themeNames.some((name) => themes[name][key] !== themes.otto[key]));
