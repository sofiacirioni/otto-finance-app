import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';

export default function HomeScreen() {
  return (
    <ScreenLayout centered>
      <StateView
        type="empty"
        title="Todavía no hay movimientos"
        message="Tocá el + para registrar el primero."
      />
    </ScreenLayout>
  );
}
