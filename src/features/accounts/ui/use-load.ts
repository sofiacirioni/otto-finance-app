import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { AccountFailure } from '../domain/account';
import type { Result } from '../data/accounts-repository';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T }
  | { status: 'failed'; failure: AccountFailure };

/**
 * Carga datos cada vez que la pantalla gana el foco (al entrar y al volver de otra), así una
 * cuenta recién creada o editada aparece sin recargar a mano. Mientras recarga, deja lo que
 * ya había para que la pantalla no parpadee.
 */
export function useLoadOnFocus<T>(load: () => Promise<Result<T>>) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' });
  const requestRef = useRef(0);

  const reload = useCallback(() => {
    const request = ++requestRef.current;
    setState((current) => (current.status === 'ready' ? current : { status: 'loading' }));
    void load().then((result) => {
      // Si salió otro pedido después, este ya no corresponde.
      if (request !== requestRef.current) return;
      setState(
        result.ok
          ? { status: 'ready', value: result.value }
          : { status: 'failed', failure: result.failure },
      );
    });
  }, [load]);

  useFocusEffect(reload);

  return { state, reload };
}
