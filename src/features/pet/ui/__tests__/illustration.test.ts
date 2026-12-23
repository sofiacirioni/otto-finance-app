import { illustrationBoxStyle } from '../illustration';
import { petIllustrations } from '../pet';

describe('illustrationBoxStyle', () => {
  const error = petIllustrations.otto.error;

  it('la vista cubre todo el SVG, incluido lo que sobresale del marco', () => {
    const box = illustrationBoxStyle(error, 160);
    const scale = 160 / error.frame.height;
    expect(box.width).toBeCloseTo(error.width * scale);
    expect(box.height).toBeCloseTo(error.height * scale);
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
    const cx = (error.frame.x + error.frame.width / 2) * scale;
    const cy = (error.frame.y + error.frame.height / 2) * scale;
    expect(box.transformOrigin).toBe(`${cx}px ${cy}px`);
  });
});
