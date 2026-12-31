import { fireEvent, render } from '@testing-library/react-native';

import { ThemeProvider } from '@/components/theme-provider';
import { themes } from '@/constants/tokens';

import { TextArea, textAreaClassNames } from '../text-area';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn() },
}));

const renderInTheme = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('textAreaClassNames', () => {
  const base = { focused: false, elevated: false, invalid: false };

  it('Default: borde de textarea y fondo surface', () => {
    const classes = textAreaClassNames(base);
    expect(classes).toMatch(/border-border-textarea(\s|$)/);
    expect(classes).toContain('bg-background-surface');
    expect(classes).not.toContain('shadow-solid');
  });

  it('Active (con foco): borde activo', () => {
    expect(textAreaClassNames({ ...base, focused: true })).toContain(
      'border-border-textarea-active',
    );
  });

  it('elevated agrega la sombra sólida con el borde oscuro, con o sin foco', () => {
    for (const focused of [false, true]) {
      const classes = textAreaClassNames({ ...base, focused, elevated: true });
      expect(classes).toContain('shadow-solid');
      expect(classes).toContain('border-border-primary');
      expect(classes).not.toContain('border-border-textarea');
    }
  });

  it('con error el borde es border/error en cualquier estado', () => {
    for (const focused of [false, true]) {
      for (const elevated of [false, true]) {
        const classes = textAreaClassNames({ focused, elevated, invalid: true });
        expect(classes).toContain('border-border-error');
        expect(classes).not.toContain('border-border-textarea');
        expect(classes).not.toContain('border-border-primary');
      }
    }
  });
});

describe('TextArea', () => {
  it('muestra el placeholder en text/secondary', async () => {
    const { getByPlaceholderText } = await renderInTheme(<TextArea placeholder="Email" />);
    expect(getByPlaceholderText('Email').props.placeholderTextColor).toBe(
      themes.otto['text/secondary'],
    );
  });

  it('avisa del foco y del cambio de texto', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = await renderInTheme(
      <TextArea
        placeholder="Email"
        onFocus={onFocus}
        onBlur={onBlur}
        onChangeText={onChangeText}
      />,
    );
    const input = getByPlaceholderText('Email');
    await fireEvent(input, 'focus');
    await fireEvent.changeText(input, 'ana@mail.com');
    await fireEvent(input, 'blur');
    expect(onFocus).toHaveBeenCalled();
    expect(onChangeText).toHaveBeenCalledWith('ana@mail.com');
    expect(onBlur).toHaveBeenCalled();
  });

  it('el ícono con acción es un botón con su etiqueta', async () => {
    const onIconPress = jest.fn();
    const { getByRole } = await renderInTheme(
      <TextArea
        placeholder="Contraseña"
        icon="eye-outline"
        onIconPress={onIconPress}
        iconAccessibilityLabel="Mostrar contraseña"
      />,
    );
    await fireEvent.press(getByRole('button', { name: 'Mostrar contraseña' }));
    expect(onIconPress).toHaveBeenCalled();
  });

  it('sin acción, el ícono no es un botón', async () => {
    const { queryByRole } = await renderInTheme(<TextArea placeholder="Nota" icon="mic-outline" />);
    expect(queryByRole('button')).toBeNull();
  });

  it('con error muestra la leyenda y la anuncia como pista del campo', async () => {
    const { getByText, getByPlaceholderText } = await renderInTheme(
      <TextArea placeholder="Email" error="Ingresá un email válido" />,
    );
    expect(getByText('Ingresá un email válido')).toBeTruthy();
    expect(getByPlaceholderText('Email').props.accessibilityHint).toBe('Ingresá un email válido');
  });

  it('sin error no hay leyenda', async () => {
    const { queryByText } = await renderInTheme(<TextArea placeholder="Email" />);
    expect(queryByText(/válido/)).toBeNull();
  });

  it('el prefijo va en gris sin valor y toma el color del valor cuando hay', async () => {
    const { getByText, rerender } = await renderInTheme(
      <TextArea prefix="$" value="" inputClassName="text-status-negative" />,
    );
    expect(getByText('$').props.className).toContain('text-text-secondary');

    await rerender(
      <ThemeProvider>
        <TextArea prefix="$" value="100" inputClassName="text-status-negative" />
      </ThemeProvider>,
    );
    expect(getByText('$').props.className).toContain('text-status-negative');
  });
});
