import type { StyleProp, ViewStyle } from 'react-native';

import { useTheme } from '@/components/theme-provider';

import type { PetName } from '../domain/pet';
import { decoIllustrations } from './generated/deco';
import { IllustrationView } from './illustration';

type DecoProps = {
  /** Tema. Por defecto, el activo: estrella (Otto), hoja (Mike), sakura (Saku) o nube (Pepe). */
  name?: PetName;
  /** Alto en px. */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/** Decoración del tema (componente `Deco` de Figma). Es decorativa: no se anuncia. */
export function Deco({ name, size = 48, style }: DecoProps) {
  const { themeName } = useTheme();
  return (
    <IllustrationView
      illustration={decoIllustrations[name ?? themeName]}
      height={size}
      style={style}
    />
  );
}
