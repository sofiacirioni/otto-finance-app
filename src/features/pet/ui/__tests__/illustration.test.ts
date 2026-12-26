import { ILLUSTRATION_BLEED, illustrationBoxStyle, illustrationViewBox } from '../illustration';
import { petIllustrations } from '../pet';

describe('illustrationBoxStyle', () => {
  const error = petIllustrations.otto.error;
  const b = ILLUSTRATION_BLEED;

  it('la vista cubre todo el SVG más el margen extra', () => {
    const box = illustrationBoxStyle(error, 160);
    const scale = 160 / error.frame.height;
    expect(box.width).toBeCloseTo((error.width + 2 * b) * scale);
    expect(box.height).toBeCloseTo((error.height + 2 * b) * scale);
  });

  it('el viewBox deja lugar al círculo de Error que sale del export (x ≈ −7.5)', () => {
    const [minX, minY, w, h] = illustrationViewBox(error).split(' ').map(Number);
    expect(minX).toBeLessThanOrEqual(-7.5);
    expect(minY).toBe(-b);
    expect(w).toBe(error.width + 2 * b);
    expect(h).toBe(error.height + 2 * b);
  });

  it('con los márgenes, la caja de layout es el marco del componente', () => {
    const box = illustrationBoxStyle(error, 160);
    const scale = 160 / error.frame.height;
    const layoutWidth = box.width + Number(box.marginLeft) + Number(box.marginRight);
    const layoutHeight = box.height + Number(box.marginTop) + Number(box.marginBottom);
    expect(layoutWidth).toBeCloseTo(error.frame.width * scale);
    expect(layoutHeight).toBeCloseTo(160);
  });

  it('gira alrededor del centro del marco', () => {
    const box = illustrationBoxStyle(error, 160);
    const scale = 160 / error.frame.height;
    const cx = (error.frame.x + b + error.frame.width / 2) * scale;
    const cy = (error.frame.y + b + error.frame.height / 2) * scale;
    expect(box.transformOrigin).toBe(`${cx}px ${cy}px`);
  });
});
