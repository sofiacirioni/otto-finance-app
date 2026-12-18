import { themeNames, themes } from '@/constants/tokens';

import {
  accessoryPlacements,
  accessoryTypes,
  patternTile,
  petNames,
  stateViewIllustrations,
} from '../pet';

/** Colores de los cuadrados medidos en los PNG del componente `Pattern` de Figma. */
const figmaPatternColors = {
  otto: { topLeft: '#ffeec6', bottomLeft: '#ffd97f', bottomRight: '#ffeec6' },
  mike: { topLeft: '#eef4d3', bottomLeft: '#dde9ad', bottomRight: '#eef4d3' },
  saku: { topLeft: '#ffe3e1', bottomLeft: '#ffccc9', bottomRight: '#ffe3e1' },
  pepe: { topLeft: '#d9f3f4', bottomLeft: '#bbe8ea', bottomRight: '#d9f3f4' },
};

describe('patternTile', () => {
  it('mide lo mismo que en Figma: cuadro de 24 px, cuadrados de 12 px, 30 % de opacidad', () => {
    expect(patternTile.size).toBe(24);
    expect(patternTile.squareSize).toBe(12);
    expect(patternTile.opacity).toBe(0.3);
  });

  it.each(themeNames)('con los tokens de %s da los colores del PNG de Figma', (theme) => {
    const colorAt = (x: number, y: number) => {
      const square = patternTile.squares.find((s) => s.x === x && s.y === y);
      return square && themes[theme][square.color];
    };
    expect(colorAt(0, 0)).toBe(figmaPatternColors[theme].topLeft);
    expect(colorAt(0, 12)).toBe(figmaPatternColors[theme].bottomLeft);
    expect(colorAt(12, 12)).toBe(figmaPatternColors[theme].bottomRight);
    // Arriba a la derecha es blanco en el PNG: queda vacío y se ve el fondo.
    expect(colorAt(12, 0)).toBeUndefined();
  });
});

describe('stateViewIllustrations', () => {
  it('usa Greeting, Not found, Error y Offline', () => {
    expect(stateViewIllustrations).toEqual({
      empty: { kind: 'pet', expression: 'greeting' },
      'not-found': { kind: 'empty', type: 'not-found' },
      error: { kind: 'pet', expression: 'error' },
      offline: { kind: 'pet', expression: 'offline' },
    });
  });
});

describe('accessoryPlacements', () => {
  it.each(petNames)('ubica los dos gorros sobre %s, arriba de la cabeza', (pet) => {
    for (const type of accessoryTypes) {
      const { y } = accessoryPlacements[pet][type];
      expect(y).toBeLessThan(0);
    }
  });
});
