import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { mascotNames, themeNames } from '@/constants/tokens';
import { useSession } from '@/features/auth';

export default function HomeScreen() {
  const { session, signOut } = useSession();
  const { themeName, setThemeName } = useTheme();

  return (
    // Temporal: las pantallas llevan de fondo el patrón de cuadros (pendiente). Mientras tanto,
    // surface; sobre background/primary la sombra sólida no se ve (shadow/primary es el mismo color).
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background-surface">
      {/* Temporal: el selector de tema definitivo va en Perfil (Etapa 1). */}
      <View className="flex-row justify-center gap-2 px-6 pt-4">
        {themeNames.map((name) => (
          <Pressable
            key={name}
            onPress={() => setThemeName(name)}
            accessibilityRole="button"
            accessibilityState={{ selected: name === themeName }}
            className={
              name === themeName
                ? 'rounded-full border border-border-primary bg-background-accent px-4 py-2'
                : 'rounded-full border border-border-primary bg-background-surface px-4 py-2'
            }
          >
            <Text
              variant="buttons"
              className={name === themeName ? 'text-text-inverse' : undefined}
            >
              {mascotNames[name]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="flex-1 items-center justify-center gap-3 p-6">
        {/* Temporal: verifica que Fredoka cargó. */}
        <Text variant="display">Hola, Otto</Text>
        <Text>{session?.user.email}</Text>

        <View className="rounded-large border border-border-primary bg-background-surface p-4 shadow-solid">
          <Text variant="numbers">$ 189.992.939</Text>
        </View>

        <Pressable onPress={signOut} accessibilityRole="button" className="p-2">
          <Text variant="body-links" className="text-text-link">
            Cerrar sesión
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
