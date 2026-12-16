import { render } from '@testing-library/react-native';

import { typography, type TextVariant } from '@/constants/tokens';

import { Text, textVariantClassNames } from '../text';

describe('Text', () => {
  it('cada variante usa la familia y el tamaño de su estilo de Figma', () => {
    for (const [variant, style] of Object.entries(typography) as [
      TextVariant,
      (typeof typography)[TextVariant],
    ][]) {
      const classes = textVariantClassNames[variant].split(' ');
      expect(classes).toContain(`font-${style.family}`);
      expect(classes).toContain(`text-${variant}`);
      expect(classes.includes('underline')).toBe('underline' in style);
    }
  });

  it('numbers usa números tabulares', async () => {
    const { getByText } = await render(<Text variant="numbers">$ 1.234</Text>);
    expect(getByText('$ 1.234')).toHaveStyle({ fontVariant: ['tabular-nums'] });
  });

  it('las demás variantes no fuerzan números tabulares', async () => {
    const { getByText } = await render(<Text variant="body">Hola</Text>);
    expect(getByText('Hola')).not.toHaveStyle({ fontVariant: ['tabular-nums'] });
  });
});
