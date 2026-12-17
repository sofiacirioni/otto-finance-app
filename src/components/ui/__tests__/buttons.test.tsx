import { fireEvent, render } from '@testing-library/react-native';

import { buttonFrameClassNames } from '../button-frame';
import { PrimaryButton } from '../primary-button';
import { SecondaryButton } from '../secondary-button';

describe('clases de los botones (variantes State de Figma)', () => {
  it('primary cambia el fondo en cada estado', () => {
    expect(buttonFrameClassNames.primary.default).toContain('bg-background-primary ');
    expect(buttonFrameClassNames.primary.pressed).toContain('bg-background-primary-pressed');
    expect(buttonFrameClassNames.primary.disabled).toContain('bg-background-primary-disabled');
  });

  it('secondary solo tiene fondo al presionarlo', () => {
    expect(buttonFrameClassNames.secondary.default).not.toContain('bg-');
    expect(buttonFrameClassNames.secondary.pressed).toContain('bg-background-primary-disabled');
    expect(buttonFrameClassNames.secondary.disabled).not.toContain('bg-');
  });

  it('disabled usa el borde deshabilitado en las dos variantes', () => {
    expect(buttonFrameClassNames.primary.disabled).toContain('border-border-disabled');
    expect(buttonFrameClassNames.secondary.disabled).toContain('border-border-disabled');
  });
});

describe.each([
  ['PrimaryButton', PrimaryButton],
  ['SecondaryButton', SecondaryButton],
])('%s', (_name, Button) => {
  it('es un botón accesible con su texto', async () => {
    const { getByRole } = await render(<Button label="Ingresar" onPress={() => {}} />);
    const button = getByRole('button', { name: 'Ingresar' });
    expect(button).toBeEnabled();
  });

  it('llama a onPress', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(<Button label="Ingresar" onPress={onPress} />);
    await fireEvent.press(getByRole('button', { name: 'Ingresar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('deshabilitado no responde y lo anuncia', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(<Button label="Ingresar" onPress={onPress} disabled />);
    const button = getByRole('button', { name: 'Ingresar' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
