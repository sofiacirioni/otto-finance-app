import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { ReactNode } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { fontFamilies, typography } from '@/constants/tokens';

const CHEVRON_SIZE = 16;

type FieldRowProps = {
  label: string;
  /** Valor cargado (estado `filled`). Sin valor se muestra `placeholder` (estado `empty`). */
  value?: string;
  placeholder: string;
  /** Abre la lista o el selector. */
  onPress: () => void;
  error?: string;
  disabled?: boolean;
};

/**
 * `field-row` de Figma: etiqueta a la izquierda, valor (o ayuda en gris) a la derecha y flecha.
 * Al tocarla abre la lista o el selector.
 */
export function FieldRow({
  label,
  value,
  placeholder,
  onPress,
  error,
  disabled = false,
}: FieldRowProps) {
  const { colors } = useTheme();
  const filled = Boolean(value);
  return (
    <RowFrame error={error}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        accessibilityHint={error}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        className="flex-row items-center gap-2 py-3"
      >
        <Text variant="smaller-body" className="text-text-secondary">
          {label}
        </Text>
        <Text
          variant="smaller-body"
          numberOfLines={1}
          className={filled ? 'flex-1 text-right' : 'flex-1 text-right text-text-secondary'}
        >
          {value ?? placeholder}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={CHEVRON_SIZE}
          color={colors['icon/primary']}
          accessible={false}
        />
      </Pressable>
    </RowFrame>
  );
}

// Sin lineHeight: en iOS desplaza el texto dentro del TextInput (como en TextArea).
const inputStyle = {
  flex: 1,
  padding: 0,
  textAlign: 'right',
  fontFamily: fontFamilies['rubik-regular'],
  fontSize: typography['smaller-body'].size,
  minHeight: typography['smaller-body'].lineHeight,
} as const;

type FieldInputRowProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  error?: string;
  disabled?: boolean;
};

/**
 * `field-row` sin flecha (propiedad `Mostrar flecha` apagada) para un dato que se escribe ahí
 * mismo, como la descripción.
 */
export function FieldInputRow({
  label,
  value,
  placeholder,
  onChangeText,
  maxLength,
  error,
  disabled = false,
}: FieldInputRowProps) {
  const { colors } = useTheme();
  return (
    <RowFrame error={error}>
      <View className="flex-row items-center gap-2 py-3">
        <Text variant="smaller-body" className="text-text-secondary" accessible={false}>
          {label}
        </Text>
        <TextInput
          className="text-text-primary"
          style={inputStyle}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors['text/secondary']}
          selectionColor={colors['background/accent']}
          accessibilityLabel={label}
          accessibilityHint={error}
          maxLength={maxLength}
          editable={!disabled}
          returnKeyType="done"
        />
      </View>
    </RowFrame>
  );
}

/** Línea inferior en `border/disabled` y, si hay, el error debajo. */
function RowFrame({ error, children }: { error?: string; children: ReactNode }) {
  return (
    <View className={error ? 'border-b border-border-error' : 'border-b border-border-disabled'}>
      {children}
      {error ? (
        <Text
          variant="smaller-body"
          className="pb-2 text-status-negative"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
