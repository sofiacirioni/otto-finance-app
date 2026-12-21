import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '@/components/theme-provider';
import { StateView } from '@/features/pet';

import type { AccountFailure } from '../domain/account';

/** Cargando: un indicador centrado con el accent del tema. */
export function LoadingView() {
  const { colors } = useTheme();
  return (
    <View className="flex-1 items-center justify-center p-6">
      <ActivityIndicator
        size="large"
        color={colors['background/accent']}
        accessibilityLabel="Cargando"
      />
    </View>
  );
}

/** Falla al cargar: Offline o Error, con Reintentar. */
export function LoadFailureView({
  failure,
  onRetry,
}: {
  failure: AccountFailure;
  onRetry: () => void;
}) {
  if (failure.kind === 'network') {
    return (
      <StateView
        type="offline"
        title="Sin conexión"
        message="Revisá tu conexión y probá de nuevo."
        action={{ label: 'Reintentar', onPress: onRetry }}
      />
    );
  }
  return (
    <StateView
      type="error"
      title="Algo salió mal"
      message={failure.kind === 'form' ? failure.message : 'No pudimos cargar tus cuentas.'}
      action={{ label: 'Reintentar', onPress: onRetry }}
    />
  );
}
