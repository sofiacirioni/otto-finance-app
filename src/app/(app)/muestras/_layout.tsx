import { Redirect, Stack } from 'expo-router';

import { useTheme } from '@/components/theme-provider';
import { fontFamilies } from '@/constants/tokens';

/** Pantallas de muestra de los componentes. Solo existen en desarrollo. */
export default function SamplesLayout() {
  const { colors } = useTheme();

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackButtonDisplayMode: 'minimal',
        headerTintColor: colors['text/primary'],
        headerStyle: { backgroundColor: colors['background/primary'] },
        headerTitleStyle: { fontFamily: fontFamilies['fredoka-semibold'] },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Componentes' }} />
      <Stack.Screen name="primary-button" options={{ title: 'primary-button' }} />
      <Stack.Screen name="secondary-button" options={{ title: 'secondary-button' }} />
      <Stack.Screen name="text-area" options={{ title: 'textArea' }} />
      <Stack.Screen name="form-card" options={{ title: 'form-card' }} />
      <Stack.Screen name="pet" options={{ title: 'Pet' }} />
      <Stack.Screen name="state-view" options={{ title: 'StateView' }} />
    </Stack>
  );
}
