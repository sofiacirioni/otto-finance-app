import { render } from '@testing-library/react-native';

import { typography, type TextVariant } from '@/constants/tokens';

import { Text, textClassNames, textVariantClassNames } from '../text';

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

  it('usa text/primary si no se pasa otro color', () => {
    expect(textClassNames('body').split(' ')).toContain('text-text-primary');
    expect(textClassNames('body', 'mt-2').split(' ')).toContain('text-text-primary');
  });

  it('no agrega text/primary si className trae un color del tema', () => {
    for (const color of ['text-text-link', 'text-text-inverse', 'text-status-negative']) {
      const classes = textClassNames('buttons', color).split(' ');
      expect(classes).toContain(color);
      expect(classes).not.toContain('text-text-primary');
    }
  });

  it('un estilo de texto en className no cuenta como color', () => {
    expect(textClassNames('body', 'text-legales').split(' ')).toContain('text-text-primary');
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
