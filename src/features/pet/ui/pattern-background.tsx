import { useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '@/components/theme-provider';
import { themes } from '@/constants/tokens';

import { patternTile, type PetName } from '../domain/pet';

type PatternBackgroundProps = {
  /** Tema del cuadrillé. Por defecto, el activo. */
  name?: PetName;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Fondo de pantalla con el cuadrillé del tema (componente `Pattern` de Figma). Ocupa todo el
 * espacio disponible (`flex: 1`) y dibuja a los hijos encima.
 */
export function PatternBackground({ name, children, style }: PatternBackgroundProps) {
  const { themeName } = useTheme();
  const colors = themes[name ?? themeName];
  // El id del patrón va en un `url(#…)`: sin los `:` que trae useId.
  const patternId = `pattern-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View style={[styles.root, { backgroundColor: colors[patternTile.background] }, style]}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <Pattern
            id={patternId}
            patternUnits="userSpaceOnUse"
            width={patternTile.size}
            height={patternTile.size}
          >
            {patternTile.squares.map(({ x, y, color }) => (
              <Rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={patternTile.squareSize}
                height={patternTile.squareSize}
                fill={colors[color]}
              />
            ))}
          </Pattern>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          fill={`url(#${patternId})`}
          opacity={patternTile.opacity}
        />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
