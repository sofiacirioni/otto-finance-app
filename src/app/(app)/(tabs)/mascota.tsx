import { useTheme } from '@/components/theme-provider';
import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';

export default function MascotScreen() {
  const { mascotName } = useTheme();
  return (
    <ScreenLayout centered>
      <StateView
        type="empty"
        title={`Hola, soy ${mascotName}`}
        message="Pronto vas a poder preguntarme por tus cuentas y leer las noticias del día."
      />
    </ScreenLayout>
  );
}
