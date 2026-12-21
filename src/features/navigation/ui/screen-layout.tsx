import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui';
import { PatternBackground } from '@/features/pet';

/** Lugar libre abajo para el + del menú, que sobresale 20 px de la barra. */
const MENU_OVERLAP = 20;

type ScreenLayoutProps = {
  /** Muestra el botón Volver arriba a la izquierda (pantallas fuera de las pestañas). */
  onBack?: () => void;
  /** Centra el contenido en la pantalla (estados vacíos). */
  centered?: boolean;
  children: ReactNode;
};

/**
 * Fondo de las pantallas de la app: cuadrillé del tema y contenido con scroll que respeta el
 * área segura. Abajo, las pestañas ya dejan lugar para la barra; acá solo se suma lo que
 * sobresale el +.
 */
export function ScreenLayout({ onBack, centered = false, children }: ScreenLayoutProps) {
  const insets = useSafeAreaInsets();
  return (
    <PatternBackground>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          centered && styles.centered,
          {
            paddingTop: insets.top + (onBack ? 72 : 24),
            paddingBottom: onBack ? insets.bottom + 24 : MENU_OVERLAP + 24,
          },
        ]}
      >
        {children}
      </ScrollView>
      {onBack ? (
        <View style={[styles.back, { top: insets.top + 12 }]}>
          <BackButton onPress={onBack} />
        </View>
      ) : null}
    </PatternBackground>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 24 },
  centered: { justifyContent: 'center' },
  back: { position: 'absolute', left: 24 },
});
