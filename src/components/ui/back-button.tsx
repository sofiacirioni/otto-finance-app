import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Pressable } from 'react-native';

import { useTheme } from '@/components/theme-provider';
import { stroke } from '@/constants/tokens';

/**
 * Volver: no está en Figma. Círculo con el borde y el fondo de la tarjeta, para que se lea
 * sobre el cuadrillé.
 */
export function BackButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      onPress={onPress}
      hitSlop={8}
      className="rounded-full border-border-primary bg-background-surface p-2"
      style={{ borderWidth: stroke.fine }}
    >
      <Ionicons name="chevron-back" size={24} color={colors['icon/primary']} />
    </Pressable>
  );
}
