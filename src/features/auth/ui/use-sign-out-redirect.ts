import { useRouter } from 'expo-router';
import { useLayoutEffect, useRef } from 'react';

/**
 * Al cerrar sesión, deja el login como única pantalla.
 *
 * `Stack.Protected` no saca del historial las pantallas que esconde: solo las filtra al dibujar.
 * Las del flujo con el que se entró (por ejemplo Crear cuenta → Revisá tu mail) quedan debajo
 * del home y, al cerrar sesión, vuelven a mostrarse. `dismissTo` las descarta hasta el login, o
 * lo pone en lugar de la pantalla actual si no estaba en el historial (la app abrió con sesión).
 * Corre en un layout effect para que no se llegue a ver la pantalla vieja.
 */
export function useSignOutRedirect(signedIn: boolean) {
  const router = useRouter();
  const wasSignedIn = useRef(signedIn);

  useLayoutEffect(() => {
    if (wasSignedIn.current && !signedIn) router.dismissTo('/sign-in');
    wasSignedIn.current = signedIn;
  }, [signedIn, router]);
}
