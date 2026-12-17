import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { useSession } from '@/features/auth';

export default function HomeScreen() {
  const { session, signOut } = useSession();

  return (
    // Temporal: las pantallas llevan de fondo el patrón de cuadros (pendiente). Mientras tanto,
    // surface; sobre background/primary la sombra sólida no se ve (shadow/primary es el mismo color).
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background-surface">
      <View className="px-6 pt-4">
        <ThemeSwitcher />
      </View>

      <View className="flex-1 items-center justify-center gap-3 p-6">
        {/* Temporal: verifica que Fredoka cargó. */}
        <Text variant="display">Hola, Otto</Text>
        <Text>{session?.user.email}</Text>

        <View className="rounded-large border border-border-primary bg-background-surface p-4 shadow-solid">
          <Text variant="numbers">$ 189.992.939</Text>
        </View>

        {__DEV__ ? (
          <Link href="/muestras" asChild>
            <Pressable accessibilityRole="link" className="p-2">
              <Text variant="body-links" className="text-text-link">
                Ver componentes
              </Text>
            </Pressable>
          </Link>
        ) : null}

        <Pressable onPress={signOut} accessibilityRole="button" className="p-2">
          <Text variant="body-links" className="text-text-link">
            Cerrar sesión
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
