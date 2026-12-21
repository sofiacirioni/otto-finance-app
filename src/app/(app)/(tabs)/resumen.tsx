import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';

export default function SummaryScreen() {
  return (
    <ScreenLayout centered>
      <StateView
        type="empty"
        title="Todavía no hay nada para resumir"
        message="Cuando registres movimientos, acá vas a ver en qué se va tu plata."
      />
    </ScreenLayout>
  );
}
