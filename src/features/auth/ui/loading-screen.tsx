import { StyleSheet, View } from 'react-native';

import { Deco, PatternBackground, Pet } from '@/features/pet';

/** 0. Loading screen: la deco del tema con la mascota saludando, al centro. Sin textos. */
export function LoadingScreen() {
  return (
    <PatternBackground>
      <View
        style={styles.center}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Cargando"
      >
        <Deco size={201} />
        <View style={styles.overlay}>
          <Pet expression="greeting" size={139} decorative />
        </View>
      </View>
    </PatternBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
