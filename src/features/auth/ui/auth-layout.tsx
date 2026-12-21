import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/components/theme-provider';
import { stroke } from '@/constants/tokens';
import { Deco, PatternBackground, Pet } from '@/features/pet';

/** Una decoración, ubicada respecto de la esquina superior de la tarjeta (medidas de Figma). */
type DecoPlacement = {
  size: number;
  /** Grados. */
  rotation: number;
  top: number;
} & ({ left: number } | { right: number });

/**
 * Disposición de cada pantalla de Figma (390 × 844). Las decos se miden desde la tarjeta para
 * acompañarla en cualquier alto de pantalla.
 */
export const authLayouts = {
  /** 1. Login. */
  signIn: {
    decos: [
      { size: 82, rotation: 5.8, top: -38, left: 13 },
      { size: 59, rotation: -5.9, top: -179, right: 47 },
    ],
    pet: 'peek',
  },
  /** Registro, verificar código, recuperar y recuperar-confirmación. */
  form: {
    decos: [
      { size: 82, rotation: -9.1, top: -54, left: 21 },
      { size: 59, rotation: 20.8, top: -131, right: 53 },
    ],
    pet: 'peek',
  },
  /** Términos y Política de privacidad. */
  legal: {
    decos: [{ size: 62, rotation: -15, top: -38, left: 12 }],
    pet: 'corner',
  },
} satisfies Record<string, { decos: DecoPlacement[]; pet: 'peek' | 'corner' }>;

export type AuthLayoutName = keyof typeof authLayouts;

/** Pet que asoma desde abajo: 408 de alto, se ven los 181 de arriba (la cabeza). */
const PEEK = { size: 408, visible: 181 };
/** Pet chica en la esquina inferior derecha (Términos). */
const CORNER_SIZE = 139;
/** Lugar libre arriba y abajo de la tarjeta para las decos y la cabeza de la mascota. */
const PEEK_ROOM = 184;

type AuthLayoutProps = {
  layout: AuthLayoutName;
  /** Muestra el botón Volver arriba a la izquierda. */
  onBack?: () => void;
  children: ReactNode;
};

/** Fondo de las pantallas de acceso: cuadrillé, decos del tema, mascota y la tarjeta al centro. */
export function AuthLayout({ layout, onBack, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const { decos, pet } = authLayouts[layout];
  const peek = pet === 'peek';

  return (
    <PatternBackground>
      {peek ? (
        <View pointerEvents="none" style={styles.peek}>
          <Pet expression="default" size={PEEK.size} decorative />
        </View>
      ) : null}
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            peek
              ? { paddingTop: insets.top + PEEK_ROOM, paddingBottom: insets.bottom + PEEK_ROOM }
              : { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={styles.card}>
            {children}
            {decos.map((deco, index) => (
              <Deco
                key={index}
                size={deco.size}
                style={[
                  styles.deco,
                  'left' in deco ? { left: deco.left } : { right: deco.right },
                  { top: deco.top, transform: [{ rotate: `${deco.rotation}deg` }] },
                ]}
              />
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {peek ? null : (
        <View pointerEvents="none" style={[styles.corner, { bottom: insets.bottom }]}>
          <Pet expression="default" size={CORNER_SIZE} decorative />
        </View>
      )}
      {onBack ? (
        <View style={[styles.back, { top: insets.top + 12 }]}>
          <BackButton onPress={onBack} />
        </View>
      ) : null}
    </PatternBackground>
  );
}

/**
 * Volver: no está en Figma. Círculo con el borde y el fondo de la tarjeta, para que se lea
 * sobre el cuadrillé.
 */
function BackButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      onPress={onPress}
      hitSlop={8}
      className="rounded-full border-border-primary bg-background-surface p-2"
      style={{ borderWidth: stroke.fine }}
    >
      <Ionicons name="chevron-back" size={24} color={colors['icon/primary']} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  deco: { position: 'absolute' },
  peek: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: PEEK.visible - PEEK.size,
    alignItems: 'center',
  },
  corner: { position: 'absolute', right: 0 },
  back: { position: 'absolute', left: 24 },
});
