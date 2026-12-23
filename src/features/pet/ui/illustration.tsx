import type { ComponentType } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg from 'react-native-svg';

/**
 * Una ilustración exportada de Figma (ver scripts/illustrations/generate.mjs).
 *
 * El SVG exportado incluye todo lo que sobresale del componente (el "?" de Confused, las ✕
 * de Error), así que su tamaño cambia de una variante a otra. `frame` es el marco del
 * componente dentro del SVG: la ilustración ocupa ese marco en el layout y lo que sobresale
 * no suma lugar, para que la mascota no salte de lugar al cambiar de expresión.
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

/**
 * Estilo de la vista de una ilustración: ocupa todo el SVG exportado, pero con márgenes
 * negativos su caja de layout es el marco del componente. Así lo que sobresale (las ✕ de Error,
 * el "?" de Confused) queda dentro de la vista y no depende de `overflow: visible`, que en el
 * teléfono recortaba el costado. Los giros se hacen alrededor del centro del marco, como antes.
 */
export function illustrationBoxStyle(
  illustration: Illustration,
  height: number,
): ViewStyle & { width: number; height: number } {
  const { frame } = illustration;
  const scale = height / frame.height;
  const width = illustration.width * scale;
  const fullHeight = illustration.height * scale;
  const left = frame.x * scale;
  const top = frame.y * scale;
  const frameWidth = frame.width * scale;
  return {
    width,
    height: fullHeight,
    marginLeft: -left,
    marginTop: -top,
    marginRight: -(width - left - frameWidth),
    marginBottom: -(fullHeight - top - height),
    transformOrigin: `${left + frameWidth / 2}px ${top + height / 2}px`,
  };
}

/** Dibuja una ilustración con el marco del componente de Figma como caja de layout. */
export function IllustrationView({ illustration, height, style }: IllustrationViewProps) {
  const { Content } = illustration;
  const box = illustrationBoxStyle(illustration, height);
  return (
    <View pointerEvents="none" style={[box, style]}>
      <Svg
        width={box.width}
        height={box.height}
        viewBox={`0 0 ${illustration.width} ${illustration.height}`}
      >
        <Content />
      </Svg>
    </View>
  );
}
