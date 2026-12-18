import type { ComponentType } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg from 'react-native-svg';

/**
 * Una ilustración exportada de Figma (ver scripts/illustrations/generate.mjs).
 *
 * El SVG exportado incluye todo lo que sobresale del componente (el "?" de Confused, las ✕
 * de Error), así que su tamaño cambia de una variante a otra. `frame` es el marco del
 * componente dentro del SVG: la ilustración ocupa ese marco en el layout y lo que sobresale
 * se dibuja por fuera, para que la mascota no salte de lugar al cambiar de expresión.
 */
export type Illustration = {
  /** Tamaño del SVG exportado, en unidades de Figma. */
  width: number;
  height: number;
  /** Marco del componente dentro del SVG exportado. */
  frame: { x: number; y: number; width: number; height: number };
  Content: ComponentType;
};

type IllustrationViewProps = {
  illustration: Illustration;
  /** Alto del marco en px. El ancho sale de la proporción del marco. */
  height: number;
  style?: StyleProp<ViewStyle>;
};

/** Ancho en px del marco de una ilustración dibujada con alto `height`. */
export function illustrationWidth(illustration: Illustration, height: number): number {
  return (illustration.frame.width * height) / illustration.frame.height;
}

/** Dibuja una ilustración con el marco del componente de Figma como caja de layout. */
export function IllustrationView({ illustration, height, style }: IllustrationViewProps) {
  const { frame, Content } = illustration;
  const scale = height / frame.height;
  return (
    <View
      pointerEvents="none"
      style={[{ width: frame.width * scale, height, overflow: 'visible' }, style]}
    >
      <Svg
        width={illustration.width * scale}
        height={illustration.height * scale}
        viewBox={`0 0 ${illustration.width} ${illustration.height}`}
        style={{ position: 'absolute', left: -frame.x * scale, top: -frame.y * scale }}
      >
        <Content />
      </Svg>
    </View>
  );
}
