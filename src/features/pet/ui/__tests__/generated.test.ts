import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { illustration } from '@/constants/tokens';

import { petExpressions, petNames } from '../../domain/pet';
import { accessoryIllustrations } from '../generated/accessory';
import { decoIllustrations } from '../generated/deco';
import { notFoundIllustrations } from '../generated/not-found';
import { petIllustrations } from '../pet';

const generatedDir = join(__dirname, '../generated');

function colorsIn(file: string): Set<string> {
  const source = readFileSync(join(generatedDir, file), 'utf8');
  return new Set(source.match(/#[0-9a-f]{6}\b/gi)?.map((c) => c.toLowerCase()));
}

const illustrationColors = new Set<string>(Object.values(illustration));

describe('ilustraciones generadas', () => {
  it.each(petNames)('%s tiene las 11 expresiones, todas con el mismo marco', (pet) => {
    const expressions = petIllustrations[pet];
    expect(Object.keys(expressions).sort()).toEqual([...petExpressions].sort());

    const frames = petExpressions.map((e) => expressions[e].frame);
    for (const frame of frames) {
      expect(frame.width).toBe(frames[0]?.width);
      expect(frame.height).toBe(frames[0]?.height);
    }
  });

  it('hay una ilustración Not found y una Deco por mascota, y los dos gorros', () => {
    expect(Object.keys(notFoundIllustrations).sort()).toEqual([...petNames].sort());
    expect(Object.keys(decoIllustrations).sort()).toEqual([...petNames].sort());
    expect(Object.keys(accessoryIllustrations).sort()).toEqual(['birthday', 'christmas']);
  });

  it('el marco de cada ilustración cae dentro del SVG exportado (salvo lo que sobresale)', () => {
    const all = [
      ...petNames.flatMap((p) => petExpressions.map((e) => petIllustrations[p][e])),
      ...Object.values(notFoundIllustrations),
      ...Object.values(decoIllustrations),
      ...Object.values(accessoryIllustrations),
    ];
    for (const { frame, width, height } of all) {
      expect(frame.x).toBeGreaterThanOrEqual(0);
      expect(frame.y).toBeGreaterThanOrEqual(0);
      // El export se redondea hacia afuera: el marco entra con un margen de 1 unidad.
      expect(frame.x + frame.width).toBeLessThanOrEqual(width + 1);
      expect(frame.y + frame.height).toBeLessThanOrEqual(height + 1);
    }
  });

  it.each(readdirSync(generatedDir).filter((f) => f.endsWith('.tsx')))(
    '%s usa solo colores de Illustration',
    (file) => {
      const outside = [...colorsIn(file)].filter((c) => !illustrationColors.has(c));
      expect(outside).toEqual([]);
    },
  );
});
