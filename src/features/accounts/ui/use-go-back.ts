import { useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';

/**
 * Volver, o ir a `fallback` si no hay historial (se entró a la pantalla por un link).
 */
export function useGoBack(fallback: Href) {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
  }, [router, fallback]);
}
