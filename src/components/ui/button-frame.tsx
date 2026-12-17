import { Pressable, View, type PressableProps } from 'react-native';

import { Text } from '@/components/text';
import { stroke } from '@/constants/tokens';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonState = 'default' | 'pressed' | 'disabled';

/** Fondo y borde de cada estado, como las variantes `State` de primary-button y secondary-button. */
export const buttonFrameClassNames: Record<ButtonVariant, Record<ButtonState, string>> = {
  primary: {
    default: 'bg-background-primary border-border-primary',
    pressed: 'bg-background-primary-pressed border-border-primary',
    disabled: 'bg-background-primary-disabled border-border-disabled',
  },
  secondary: {
    default: 'border-border-primary',
    pressed: 'bg-background-primary-disabled border-border-primary',
    disabled: 'border-border-disabled',
  },
};

const borderWidth = { borderWidth: stroke.fine } as const;

type ButtonFrameProps = {
  variant: ButtonVariant;
  state: ButtonState;
  label: string;
};

/**
 * Aspecto del botón en un estado dado, sin interacción. Lo usan los botones y la pantalla de
 * muestra (para ver el estado `pressed` fijo).
 */
export function ButtonFrame({ variant, state, label }: ButtonFrameProps) {
  return (
    <View
      className={`flex-row items-center justify-center rounded-medium px-6 py-3 ${buttonFrameClassNames[variant][state]}`}
      style={borderWidth}
    >
      <Text
        variant="buttons"
        className={state === 'disabled' ? 'text-center text-text-disabled' : 'text-center'}
      >
        {label}
      </Text>
    </View>
  );
}

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  disabled?: boolean;
};

/** Botón interactivo: el `Pressable` le pasa su estado real a `ButtonFrame`. */
export function PressableButton({
  variant,
  label,
  disabled = false,
  accessibilityState,
  ...props
}: ButtonProps & { variant: ButtonVariant }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...accessibilityState, disabled }}
      disabled={disabled}
      {...props}
    >
      {({ pressed }) => (
        <ButtonFrame
          variant={variant}
          state={disabled ? 'disabled' : pressed ? 'pressed' : 'default'}
          label={label}
        />
      )}
    </Pressable>
  );
}
