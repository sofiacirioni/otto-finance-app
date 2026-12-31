import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { solidShadow, stroke } from '@/constants/tokens';

/**
 * Cola del globo (nodo `tail` de `speech-bubble/izquierda`), con las medidas del SVG que
 * exporta Figma. Es un solo trazo de tres puntos; se dibuja acá, y no con
 * scripts/illustrations/generate.mjs, porque su sombra es un filtro que el generador no
 * convierte: la sombra se dibuja como una copia del trazo corrida igual que `shadow-solid`.
 */
const TAIL = {
  width: 21.75,
  height: 19.7502,
  left: -4.75,
  top: 18,
  path: 'M20.75 2L7.75 7L20.75 12',
} as const;
const TAIL_SHADOW_PATH = `M${20.75 + solidShadow.offsetX} ${2 + solidShadow.offsetY}L${
  7.75 + solidShadow.offsetX
} ${7 + solidShadow.offsetY}L${20.75 + solidShadow.offsetX} ${12 + solidShadow.offsetY}`;

type SpeechBubbleProps = {
  text: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * `speech-bubble/izquierda` de Figma: lo que dice la mascota, con la cola hacia la izquierda.
 * El texto se anuncia cuando cambia (por ejemplo, al festejar un registro).
 */
export function SpeechBubble({ text, style }: SpeechBubbleProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.root, style]}>
      <View
        className="rounded-medium border-border-primary bg-background-surface px-6 py-4 shadow-solid"
        style={{ borderWidth: stroke.fine }}
      >
        <Text variant="body" className="text-center" accessibilityLiveRegion="polite">
          {text}
        </Text>
      </View>
      <Svg
        width={TAIL.width}
        height={TAIL.height}
        viewBox={`0 0 ${TAIL.width} ${TAIL.height}`}
        style={styles.tail}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
      >
        <Path
          d={TAIL_SHADOW_PATH}
          fill={colors['shadow/primary']}
          stroke={colors['shadow/primary']}
          strokeWidth={stroke.fine}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={TAIL.path}
          fill={colors['background/surface']}
          stroke={colors['border/primary']}
          strokeWidth={stroke.fine}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingLeft: 14 },
  // El cuerpo empieza en x = 14; la cola se monta sobre su borde izquierdo.
  tail: { position: 'absolute', left: TAIL.left, top: TAIL.top },
});
