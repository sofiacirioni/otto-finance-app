/// <reference types="node" />
// Tipos de Node solo para leer archivos del repo desde el test.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { space } from '../tokens';

/**
 * Tailwind genera cualquier paso de espaciado (`p-5`, `gap-7`), pero Figma solo define siete.
 * Este test recorre src/ y falla si una clase de padding, margin o gap usa otro paso.
 * Ver docs/decisiones/0004-sistema-de-temas-nativewind.md.
 */
const allowedSteps = new Set(Object.keys(space));
const spacingClass =
  /(?<![\w-])-?(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-(\d+(?:\.\d+)?)(?![\w.-])/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('clases de espaciado', () => {
  it('solo usan los pasos de Figma (1, 2, 3, 4, 6, 8 y 12)', () => {
    const src = path.resolve(__dirname, '../..');
    const offenders: string[] = [];
    for (const file of sourceFiles(src)) {
      for (const match of readFileSync(file, 'utf8').matchAll(spacingClass)) {
        const [whole, , step] = match;
        if (step && !allowedSteps.has(step)) {
          offenders.push(`${path.relative(src, file)}: ${whole}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('detecta un paso fuera de Figma', () => {
    const found = [...'flex-1 p-4 gap-7 mx-12 pt-5'.matchAll(spacingClass)]
      .map(([whole, , step]) => ({ whole, step }))
      .filter(({ step }) => step && !allowedSteps.has(step))
      .map(({ whole }) => whole);
    expect(found).toEqual(['gap-7', 'pt-5']);
  });
});
