import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Link, useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { SecondaryButton } from '@/components/ui';
import { stroke } from '@/constants/tokens';
import { useSession } from '@/features/auth';
import { ScreenLayout } from '@/features/navigation';

/**
 * Perfil (Etapa 1, sin diseño en Figma todavía): cuentas, tema y cerrar sesión. Las demás
 * opciones del spec (categorías…) se suman con cada tarea.
 */
export function ProfileScreen() {
  const { session, signOut } = useSession();
  const router = useRouter();

  return (
    <ScreenLayout>
      <View className="gap-6">
        <View className="gap-1">
          <Text variant="title-1" accessibilityRole="header">
            Perfil
          </Text>
          {session?.user.email ? (
            <Text variant="smaller-body" className="text-text-secondary">
              {session.user.email}
            </Text>
          ) : null}
        </View>

        <MenuRow label="Cuentas" onPress={() => router.push('/cuentas')} />

        <View
          className="gap-3 rounded-large border-border-primary bg-background-surface p-4"
          style={{ borderWidth: stroke.fine }}
        >
          <Text variant="subtitle">Tema</Text>
          <ThemeSwitcher />
        </View>

        <SecondaryButton label="Cerrar sesión" onPress={signOut} />

        {__DEV__ ? (
          <Link href="/muestras" asChild>
            <Pressable accessibilityRole="link" className="items-center p-2">
              <Text variant="body-links" className="text-text-link">
                Ver componentes
              </Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
    </ScreenLayout>
  );
}

/** Una opción de Perfil que abre otra pantalla. */
function MenuRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="flex-row items-center justify-between rounded-large border-border-primary px-4 py-4"
      style={({ pressed }) => ({
        borderWidth: stroke.fine,
        backgroundColor: pressed
          ? colors['background/primary-disabled']
          : colors['background/surface'],
      })}
    >
      <Text variant="subtitle">{label}</Text>
      <Ionicons name="chevron-forward" size={24} color={colors['icon/primary']} />
    </Pressable>
  );
}
