import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/components/theme-provider';
import { mascotNames } from '@/constants/tokens';

import {
  accessoryPlacements,
  type AccessoryType,
  type PetExpression,
  type PetName,
} from '../domain/pet';
import { accessoryIllustrations } from './generated/accessory';
import { mikeExpressions } from './generated/pet-mike';
import { ottoExpressions } from './generated/pet-otto';
import { pepeExpressions } from './generated/pet-pepe';
import { sakuExpressions } from './generated/pet-saku';
import { IllustrationView, type Illustration } from './illustration';

export const petIllustrations: Record<PetName, Record<PetExpression, Illustration>> = {
  otto: ottoExpressions,
  mike: mikeExpressions,
  saku: sakuExpressions,
  pepe: pepeExpressions,
};

type PetProps = {
  /** Mascota. Por defecto, la del tema activo. */
  name?: PetName;
  expression?: PetExpression;
  /** Gorro. Sobresale por arriba del marco: dejá lugar arriba de la mascota. */
  accessory?: AccessoryType;
  /** Alto en px. El ancho sale de la proporción de cada mascota. */
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** Por defecto, el nombre de la mascota. */
  accessibilityLabel?: string;
  /** Oculta la ilustración a los lectores de pantalla cuando el texto de al lado ya la explica. */
  decorative?: boolean;
};

/** Mascota (componente `Pet` de Figma, Name × Expresion), con gorro opcional. */
export function Pet({
  name,
  expression = 'default',
  accessory,
  size = 160,
  style,
  accessibilityLabel,
  decorative = false,
}: PetProps) {
  const { themeName } = useTheme();
  const pet = name ?? themeName;
  const illustration = petIllustrations[pet][expression];

  return (
    <View
      accessible={!decorative}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? mascotNames[pet]}
      style={style}
    >
      <IllustrationView illustration={illustration} height={size} />
      {accessory ? (
        <PetAccessory pet={pet} type={accessory} scale={size / illustration.frame.height} />
      ) : null}
    </View>
  );
}

function PetAccessory({ pet, type, scale }: { pet: PetName; type: AccessoryType; scale: number }) {
  const hat = accessoryIllustrations[type];
  const { x, y, rotation } = accessoryPlacements[pet][type];
  return (
    <IllustrationView
      illustration={hat}
      height={hat.frame.height * scale}
      style={{
        position: 'absolute',
        left: x * scale,
        top: y * scale,
        transform: rotation ? [{ rotate: `${rotation}deg` }] : undefined,
      }}
    />
  );
}

type AccessoryProps = {
  type: AccessoryType;
  /** Alto en px. */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/** Gorro suelto (componente `Accessory` de Figma). Para ponérselo a la mascota, usá `Pet`. */
export function Accessory({ type, size = 48, style }: AccessoryProps) {
  return (
    <IllustrationView illustration={accessoryIllustrations[type]} height={size} style={style} />
  );
}
