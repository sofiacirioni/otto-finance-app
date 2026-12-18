import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/components/theme-provider';

import type { EmptyIllustrationType, PetName } from '../domain/pet';
import { notFoundIllustrations } from './generated/not-found';
import { IllustrationView } from './illustration';

const illustrations = { 'not-found': notFoundIllustrations };

type EmptyIllustrationProps = {
  type: EmptyIllustrationType;
  /** Mascota. Por defecto, la del tema activo. */
  name?: PetName;
  /** Alto en px. */
  size?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Oculta la ilustración a los lectores de pantalla cuando el texto de al lado ya la explica. */
  decorative?: boolean;
};

/** Ilustración de estado vacío: "Not found" es la mascota buscando con una lupa. */
export function EmptyIllustration({
  type,
  name,
  size = 160,
  style,
  accessibilityLabel = 'Sin resultados',
  decorative = false,
}: EmptyIllustrationProps) {
  const { themeName } = useTheme();
  return (
    <View
      accessible={!decorative}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      <IllustrationView illustration={illustrations[type][name ?? themeName]} height={size} />
    </View>
  );
}
