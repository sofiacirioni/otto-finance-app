import '@/global.css';

import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  Rubik_300Light,
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_600SemiBold,
} from '@expo-google-fonts/rubik';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';

import { ThemeProvider } from '@/components/theme-provider';
import {
  AuthFlowProvider,
  LoadingScreen,
  SessionProvider,
  useSession,
  useSignOutRedirect,
} from '@/features/auth';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <SessionProvider>
        <AuthFlowProvider>
          <RootNavigator />
        </AuthFlowProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { session, isLoading, isRecoveringPassword } = useSession();
  // Las claves tienen que coincidir con `fontFamilies` de tokens.ts.
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Rubik_300Light,
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
  });
  // Si las fuentes fallan, seguir con las del sistema antes que dejar la app trabada.
  const isReady = !isLoading && (fontsLoaded || !!fontError);
  // Mientras se restablece la contraseña hay sesión, pero no hay que dejar el formulario
  // hasta guardar la contraseña nueva (ADR 0007).
  const signedIn = !!session && !isRecoveringPassword;
  // Al cerrar sesión, al login: no a la última pantalla de acceso que quedó en el historial.
  useSignOutRedirect(signedIn);

  // El splash nativo da paso a la pantalla de carga de Figma, que no tiene textos: no
  // depende de las fuentes.
  useEffect(() => {
    SplashScreen.hide();
  }, []);

  // Hasta saber si hay sesión guardada y tener las fuentes: así no aparece el login de más
  // ni un salto de tipografía.
  if (!isReady) return <LoadingScreen />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="verify" />
        <Stack.Screen name="recover" />
        <Stack.Screen name="new-password" />
      </Stack.Protected>
      {/* Términos y Privacidad: se abren desde el registro y, más adelante, desde la app. */}
      <Stack.Screen name="legal/[doc]" />
    </Stack>
  );
}
