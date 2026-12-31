import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useState, type ComponentProps } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { fontFamilies, stroke, typography } from '@/constants/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

const ICON_SIZE = 24;

/**
 * Clases del contenedor según el estado: `Default`, `Active` (con foco) o con error.
 * El error gana siempre. Con sombra sólida, el borde es `border/primary`, como en las demás
 * piezas con esa sombra.
 */
export function textAreaClassNames({
  focused,
  elevated,
  invalid,
}: {
  focused: boolean;
  elevated: boolean;
  invalid: boolean;
}): string {
  const border = invalid
    ? 'border-border-error'
    : elevated
      ? 'border-border-primary'
      : focused
        ? 'border-border-textarea-active'
        : 'border-border-textarea';
  const shadow = elevated ? ' shadow-solid' : '';
  return `flex-row items-center gap-2 rounded-medium bg-background-surface px-3 py-2 ${border}${shadow}`;
}

// Sin lineHeight: en iOS desplaza el texto dentro del TextInput. El alto mínimo reproduce el
// interlineado de `body` (24) y da los 43 de alto de Figma.
const inputStyle = {
  flex: 1,
  padding: 0,
  fontFamily: fontFamilies['rubik-regular'],
  fontSize: typography.body.size,
  minHeight: typography.body.lineHeight,
} as const;

type TextAreaProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  /** Ícono de Ionicons a la derecha (propiedad `Icono` de Figma). Sin ícono si falta. */
  icon?: IconName;
  /** Si está, el ícono es un botón (por ejemplo, mostrar u ocultar la contraseña). */
  onIconPress?: () => void;
  /** Etiqueta del botón del ícono para lectores de pantalla. */
  iconAccessibilityLabel?: string;
  /** Sombra sólida, como en las pantallas de Registrar. */
  elevated?: boolean;
  /** Mensaje de error: pinta el borde con `border/error` y lo muestra debajo del campo. */
  error?: string;
  /** Texto fijo antes del valor, como el símbolo de la moneda en un monto ("$", "US$"). */
  prefix?: string;
  /** Clase de color del valor (y del prefijo cuando hay valor). Por defecto, `text/primary`. */
  inputClassName?: string;
};

/** `textArea` de Figma: campo de texto con borde que cambia con el foco y con un error. */
export function TextArea({
  icon,
  onIconPress,
  iconAccessibilityLabel,
  elevated = false,
  error,
  prefix,
  inputClassName = 'text-text-primary',
  onFocus,
  onBlur,
  ...inputProps
}: TextAreaProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const iconColor = focused ? colors['icon/primary'] : colors['icon/secondary'];
  const invalid = Boolean(error);

  return (
    <View className="gap-1">
      <View
        className={textAreaClassNames({ focused, elevated, invalid })}
        style={{ borderWidth: stroke.fine }}
      >
        {prefix ? (
          <Text
            variant="body"
            className={inputProps.value ? inputClassName : 'text-text-secondary'}
            accessible={false}
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          className={inputClassName}
          style={inputStyle}
          placeholderTextColor={colors['text/secondary']}
          selectionColor={colors['background/accent']}
          accessibilityHint={error}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...inputProps}
        />
        {icon && onIconPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={iconAccessibilityLabel}
            onPress={onIconPress}
            hitSlop={8}
          >
            <Ionicons name={icon} size={ICON_SIZE} color={iconColor} />
          </Pressable>
        ) : icon ? (
          <Ionicons name={icon} size={ICON_SIZE} color={iconColor} accessible={false} />
        ) : null}
      </View>
      {/* El texto va en status/negative: el salmón del borde da 3.4:1, poco para letra chica. */}
      {error ? (
        <Text
          variant="smaller-body"
          className="text-status-negative"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
