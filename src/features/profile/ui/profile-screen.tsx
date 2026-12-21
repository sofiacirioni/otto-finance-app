import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { SecondaryButton } from '@/components/ui';
import { stroke } from '@/constants/tokens';
import { useSession } from '@/features/auth';
import { ScreenLayout } from '@/features/navigation';

/**
 * Perfil (Etapa 1, sin diseño en Figma todavía): tema y cerrar sesión. Las demás opciones del
 * spec (cuentas, categorías…) se suman con cada tarea.
 */
export function ProfileScreen() {
  const { session, signOut } = useSession();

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
