import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { mascotNames, themeNames } from '@/constants/tokens';

/** Temporal: selector de tema para probar. El definitivo va en Perfil (Etapa 1). */
export function ThemeSwitcher() {
  const { themeName, setThemeName } = useTheme();

  return (
    <View className="flex-row flex-wrap justify-center gap-2">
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
          <Text variant="buttons" className={name === themeName ? 'text-text-inverse' : undefined}>
            {mascotNames[name]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
