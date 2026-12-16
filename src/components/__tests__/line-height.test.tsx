import { render } from '@testing-library/react-native';
import { Text } from 'react-native-css/components';

// Con import normal, TypeScript resuelve el .ts fuente de react-native-css (condición
// `react-native` de sus exports) y lo revisa con las reglas estrictas del proyecto.
const { registerCSS } = jest.requireActual<{ registerCSS: (css: string) => void }>(
  'react-native-css/jest',
);

/**
 * Tailwind escribe el interlineado como `var(--tw-leading, <valor de --text-*--line-height>)`.
 * react-native-css 4.0.0-rc.1 pierde la unidad de ese valor y lo multiplica por el tamaño de
 * fuente, por eso global.css usa proporciones. Ver docs/decisiones/0004-sistema-de-temas-nativewind.md.
 */
describe('interlineado en nativo', () => {
  it('una proporción da los px de Figma', async () => {
    registerCSS(`.title { font-size: 40px; line-height: var(--tw-leading, 1.2); }`);
    const { getByText } = await render(<Text className="title">Hola</Text>);
    expect(getByText('Hola')).toHaveStyle({ fontSize: 40, lineHeight: 48 });
  });

  it('en px se multiplica por el tamaño (el bug que evita la proporción)', async () => {
    registerCSS(`.title { font-size: 40px; line-height: var(--tw-leading, 48px); }`);
    const { getByText } = await render(<Text className="title">Hola</Text>);
    // Si esto deja de dar 1920, el bug se arregló y se puede volver a px.
    expect(getByText('Hola')).toHaveStyle({ lineHeight: 1920 });
  });
});
