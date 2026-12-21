import type { ComponentType } from 'react';
import Svg from 'react-native-svg';

/** Props del contenido de un ícono: el color de cada rol, resuelto desde los tokens del tema. */
export type IconContentProps<Role extends string> = { colors: Record<Role, string> };

/**
 * Un ícono exportado de Figma (ver scripts/illustrations/generate.mjs). A diferencia de las
 * ilustraciones, no tiene colores fijos: cada color de Figma es un rol (`color`, `fill`…) y
 * quien lo dibuja pasa el token que corresponde, así cambia con el tema y con el estado.
 */
export type Icon<Role extends string> = {
  /** Tamaño del SVG en unidades de Figma. */
  width: number;
  height: number;
  Content: ComponentType<IconContentProps<Role>>;
};

type IconViewProps<Role extends string> = {
  icon: Icon<Role>;
  /** Alto en px. El ancho sale de la proporción del ícono. */
  size: number;
  colors: Record<Role, string>;
};

/** Dibuja un ícono de Figma con los colores dados. Decorativo: la etiqueta va en el botón. */
export function IconView<Role extends string>({ icon, size, colors }: IconViewProps<Role>) {
  const { width, height, Content } = icon;
  return (
    <Svg
      width={(width * size) / height}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Content colors={colors} />
    </Svg>
  );
}
