import { themeNames, themes, type ThemeColorName } from '../tokens';

/** Relación de contraste de WCAG 2.x entre dos colores hex de 6 dígitos. */
function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

// WCAG 1.4.3 exige 4.5:1 para texto normal. Los deshabilitados están exentos, pero tienen que
// seguir siendo legibles: les pedimos 3:1, el umbral de WCAG para texto grande y componentes.
const AA_TEXT = 4.5;
const DISABLED_TEXT = 3;

const pairs: { text: ThemeColorName; background: ThemeColorName; min: number; what: string }[] = [
  { text: 'text/primary', background: 'background/primary', min: AA_TEXT, what: 'botón primario' },
  {
    text: 'text/primary',
    background: 'background/primary-pressed',
    min: AA_TEXT,
    what: 'botón primario presionado',
  },
  {
    text: 'text/primary',
    background: 'background/primary-disabled',
    min: AA_TEXT,
    what: 'botón secundario presionado',
  },
  {
    text: 'text/primary',
    background: 'background/surface',
    min: AA_TEXT,
    what: 'texto en surface',
  },
  {
    text: 'text/secondary',
    background: 'background/surface',
    min: AA_TEXT,
    what: 'placeholder en surface',
  },
  {
    text: 'text/disabled',
    background: 'background/primary-disabled',
    min: DISABLED_TEXT,
    what: 'botón primario deshabilitado',
  },
  {
    text: 'text/disabled',
    background: 'background/surface',
    min: DISABLED_TEXT,
    what: 'botón secundario deshabilitado',
  },
];

describe('contraste de texto (WCAG 2.2)', () => {
  it.each(themeNames.flatMap((theme) => pairs.map((pair) => ({ theme, ...pair }))))(
    '$theme: $what ($text sobre $background) llega a $min:1',
    ({ theme, text, background, min }) => {
      const colors = themes[theme];
      expect(contrastRatio(colors[text], colors[background])).toBeGreaterThanOrEqual(min);
    },
  );

  it('el texto deshabilitado se distingue del habilitado', () => {
    for (const theme of themeNames) {
      const colors = themes[theme];
      expect(colors['text/disabled']).not.toBe(colors['text/primary']);
    }
  });
});

// WCAG 1.4.11 exige 3:1 para el borde que delimita un campo habilitado.
const UI_BOUNDARY = 3;

describe('contraste de los bordes del textArea (WCAG 2.2)', () => {
  const borders: ThemeColorName[] = ['border/textarea', 'border/textarea-active', 'border/error'];

  it.each(themeNames.flatMap((theme) => borders.map((border) => ({ theme, border }))))(
    '$theme: $border sobre surface llega a 3:1',
    ({ theme, border }) => {
      const colors = themes[theme];
      expect(contrastRatio(colors[border], colors['background/surface'])).toBeGreaterThanOrEqual(
        UI_BOUNDARY,
      );
    },
  );

  it('los tres estados tienen bordes distintos y el error lleva texto legible', () => {
    for (const theme of themeNames) {
      const colors = themes[theme];
      expect(new Set(borders.map((border) => colors[border])).size).toBe(3);
      expect(
        contrastRatio(colors['status/negative'], colors['background/surface']),
      ).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });
});
