/// <reference types="node" />
// Tipos de Node solo para leer archivos del repo desde el test.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  cssColorVar,
  fontFamilies,
  radius,
  space,
  themeDependentColorNames,
  themeCssVariables,
  typography,
} from '../tokens';

const root = path.resolve(__dirname, '../../..');
const css = readFileSync(path.join(root, 'src/global.css'), 'utf8');
const metroConfig = readFileSync(path.join(root, 'metro.config.js'), 'utf8');

function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`No está el bloque ${selector} en global.css`);
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}

function declarations(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const match of source.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) result[name] = value.trim().replace(/^'(.*)'$/, '$1');
  }
  return result;
}

const theme = declarations(block('@theme'));
const rootVars = declarations(block(':root'));

describe('global.css coincide con tokens.ts', () => {
  const otto = themeCssVariables('otto');

  it('los colores de @theme son los del tema Otto', () => {
    const colors = Object.fromEntries(
      Object.entries(theme).filter(([name]) => name.startsWith('--color-') && name !== '--color-*'),
    );
    expect(colors).toEqual(otto);
  });

  it('los colores de :root son los del tema Otto', () => {
    expect(rootVars).toEqual(otto);
  });

  it('el paso de espaciado es space[1] en px', () => {
    expect(theme['--spacing']).toBe(`${space[1]}px`);
  });

  it('los radios son los de Figma', () => {
    for (const [name, value] of Object.entries(radius)) {
      expect(theme[`--radius-${name}`]).toBe(`${value}px`);
    }
  });

  it('las fuentes y los estilos de texto son los de Figma', () => {
    for (const [key, family] of Object.entries(fontFamilies)) {
      expect(theme[`--font-${key}`]).toBe(family);
    }
    for (const [variant, style] of Object.entries(typography)) {
      expect(theme[`--text-${variant}`]).toBe(`${style.size}px`);
      // El interlineado va como proporción; react-native-css lo multiplica por el tamaño
      // y redondea a 2 decimales, así que tiene que dar los px de Figma.
      const ratio = theme[`--text-${variant}--line-height`];
      expect(ratio).toMatch(/^\d+(\.\d+)?$/);
      expect(Math.round(Number(ratio) * style.size * 100) / 100).toBe(style.lineHeight);
    }
  });
});

describe('metro.config.js', () => {
  it('excluye del inlineado exactamente los colores que cambian según el tema', () => {
    const listed = [...metroConfig.matchAll(/'(--color-[\w-]+)'/g)].map(([, name]) => name);
    expect(listed.sort()).toEqual(themeDependentColorNames.map(cssColorVar).sort());
  });
});
