import { themeNames, type ThemeColorName, type ThemeName } from '@/constants/tokens';

/** Cada tema tiene su mascota, con el mismo nombre (propiedad `Name` de `Pet` en Figma). */
export const petNames = themeNames;
export type PetName = ThemeName;

/**
 * Expresiones de la mascota (propiedad `Expresion` de `Pet` en Figma), en el orden del spec.
 * "Not found" está en el mismo component set de Figma pero no es una expresión: es la
 * ilustración de estado vacío de `EmptyIllustration`.
 */
export const petExpressions = [
  'default',
  'greeting',
  'listening',
  'thinking',
  'explaining',
  'pampered',
  'overspend',
  'confused',
  'cheers',
  'error',
  'offline',
] as const;
export type PetExpression = (typeof petExpressions)[number];

/** Gorros (componente `Accessory` de Figma). */
export const accessoryTypes = ['birthday', 'christmas'] as const;
export type AccessoryType = (typeof accessoryTypes)[number];

export type AccessoryPlacement = {
  /** Esquina superior izquierda del gorro, en unidades de Figma, relativa al marco de `Pet`. */
  x: number;
  y: number;
  /** Giro en grados, en sentido horario (Figma lo da antihorario). */
  rotation: number;
};

/**
 * Dónde va cada gorro sobre cada mascota. Sale de las composiciones "Birthday variant" y
 * "Christmas variant" de Figma, medidas desde la cabeza de la expresión Default. Con otras
 * expresiones el gorro queda en el mismo lugar del marco: si la cabeza se mueve (Greeting,
 * Offline), puede no calzar. El de cumpleaños está 5,5 unidades más abajo que en Figma (1 px
 * con la mascota a 72 px): así apoya mejor sobre la cabeza.
 */
export const accessoryPlacements: Record<PetName, Record<AccessoryType, AccessoryPlacement>> = {
  otto: {
    birthday: { x: 164, y: -65.5, rotation: 0 },
    christmas: { x: -3, y: -21, rotation: 0 },
  },
  mike: {
    birthday: { x: 182.5, y: -63.5, rotation: 0 },
    christmas: { x: 3.5, y: -20, rotation: 0 },
  },
  saku: {
    birthday: { x: 173.9, y: -63.5, rotation: 0 },
    christmas: { x: 0.9, y: -20, rotation: 0 },
  },
  pepe: {
    birthday: { x: 106.5, y: -55.5, rotation: -19.8 },
    christmas: { x: 0.6, y: -18.7, rotation: 0 },
  },
};

/** Ilustraciones de estado vacío. Por ahora solo "Not found" (la mascota con la lupa). */
export const emptyIllustrationTypes = ['not-found'] as const;
export type EmptyIllustrationType = (typeof emptyIllustrationTypes)[number];

/** Pantallas de estado: vacío, sin resultados, error y sin conexión. */
export const stateViewTypes = ['empty', 'not-found', 'error', 'offline'] as const;
export type StateViewType = (typeof stateViewTypes)[number];

export type StateViewIllustration =
  { kind: 'pet'; expression: PetExpression } | { kind: 'empty'; type: EmptyIllustrationType };

/** Qué ilustración lleva cada estado. */
export const stateViewIllustrations: Record<StateViewType, StateViewIllustration> = {
  // Provisorio: el estado vacío va a tener su propia ilustración. Mientras tanto, Greeting.
  empty: { kind: 'pet', expression: 'greeting' },
  'not-found': { kind: 'empty', type: 'not-found' },
  error: { kind: 'pet', expression: 'error' },
  offline: { kind: 'pet', expression: 'offline' },
};

/**
 * Cuadrillé de fondo (componente `Pattern` de Figma). En Figma es un PNG de 2×2 cuadrados
 * repetido en un cuadro de 24 px, al 30 % de opacidad sobre blanco. Acá se dibuja con los
 * tokens del tema, que son exactamente los colores del PNG.
 */
export const patternTile = {
  size: 24,
  opacity: 0.3,
  /** Cuadrados de 12 px; el de arriba a la derecha queda vacío (se ve el fondo). */
  squares: [
    { x: 0, y: 0, color: 'background/primary-disabled' },
    { x: 0, y: 12, color: 'background/primary' },
    { x: 12, y: 12, color: 'background/primary-disabled' },
  ] satisfies { x: number; y: number; color: ThemeColorName }[],
  squareSize: 12,
  background: 'background/surface' satisfies ThemeColorName,
} as const;
