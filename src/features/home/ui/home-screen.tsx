import { useRouter } from 'expo-router';

import { listAccounts, splitByArchived, useLoadOnFocus } from '@/features/accounts';
import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';

/**
 * Inicio. Mientras no hay dashboard (tarea propia de la Etapa 1): sin cuentas, invita a crear
 * la primera; con cuentas, lleva al + o al listado.
 */
export function HomeScreen() {
  const router = useRouter();
  const { state } = useLoadOnFocus(listAccounts);
  const noAccounts = state.status === 'ready' && splitByArchived(state.value).active.length === 0;

  return (
    <ScreenLayout centered>
      {noAccounts ? (
        <StateView
          type="empty"
          title="Empecemos por tus cuentas"
          message="Agregá tu banco, billetera o efectivo con el saldo que tiene hoy."
          action={{ label: 'Agregar cuenta', onPress: () => router.push('/cuentas/nueva') }}
        />
      ) : (
        <StateView
          type="empty"
          title="Todavía no hay movimientos"
          message="Tocá el + para registrar el primero."
          action={
            state.status === 'ready'
              ? { label: 'Ver mis cuentas', onPress: () => router.push('/cuentas') }
              : undefined
          }
        />
      )}
    </ScreenLayout>
  );
}
