import { useRouter } from 'expo-router';

import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';

/** Destino del +. La tarjeta de Registrar llega en una tarea propia de la Etapa 1. */
export default function RegisterScreen() {
  const router = useRouter();
  return (
    <ScreenLayout centered onBack={() => router.back()}>
      <StateView
        type="empty"
        title="Próximamente"
        message="Acá vas a registrar gastos, ingresos y transferencias."
      />
    </ScreenLayout>
  );
}
