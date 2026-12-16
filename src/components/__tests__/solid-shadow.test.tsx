import { render } from '@testing-library/react-native';
import { View } from 'react-native-css/components';

import { solidShadow, themes } from '@/constants/tokens';

const { registerCSS } = jest.requireActual<{ registerCSS: (css: string) => void }>(
  'react-native-css/jest',
);

/** Regla `shadow-solid` tal como la genera Tailwind 4.1.12 desde global.css. */
const shadowSolidCss = `
:root { --color-shadow-primary: ${themes.otto['shadow/primary']}; }
@property --tw-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-shadow-color { syntax: "*"; inherits: false; }
@property --tw-inset-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-inset-ring-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-ring-offset-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-ring-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
.shadow-solid {
  --tw-shadow: -7px 7px 0px 0px var(--tw-shadow-color, var(--color-shadow-primary));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
}
`;

describe('shadow-solid en nativo', () => {
  it('produce la sombra sólida de Figma con el color del tema', async () => {
    registerCSS(shadowSolidCss);
    const { getByTestId } = await render(<View testID="card" className="shadow-solid" />);
    const style = [getByTestId('card').props.style].flat(Infinity);
    const boxShadow = style.map((s) => s?.boxShadow).find(Boolean);
    expect(boxShadow).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          offsetX: solidShadow.offsetX,
          offsetY: solidShadow.offsetY,
          blurRadius: solidShadow.blur,
          color: themes.otto['shadow/primary'],
        }),
      ]),
    );
  });
});
