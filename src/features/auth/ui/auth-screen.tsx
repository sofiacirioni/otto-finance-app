import type { ReactNode } from 'react';
import { View } from 'react-native';

import { stroke } from '@/constants/tokens';
import { StateView } from '@/features/pet';

import { AuthLayout, type AuthLayoutName } from './auth-layout';
import { AuthLink } from './auth-links';
import type { BlockingFailure } from './use-auth-form';

const BLOCKING_COPY = {
  network: {
    type: 'offline',
    title: 'Sin conexión',
    message: 'Revisá tu conexión a internet y probá de nuevo.',
  },
  unexpected: {
    type: 'error',
    title: 'Algo salió mal',
    message: 'No pudimos completar el pedido. Probá de nuevo en unos minutos.',
  },
} as const;

type AuthScreenProps = {
  layout: AuthLayoutName;
  blocking?: BlockingFailure | null;
  onDismissBlocking?: () => void;
  /** Botón Volver arriba a la izquierda. */
  onBack?: () => void;
  /** La tarjeta del formulario. */
  children: ReactNode;
};

/**
 * Pantalla de acceso: el formulario sobre el fondo de Figma o, si falló la conexión, un
 * `StateView` con Reintentar en el mismo marco que la tarjeta.
 */
export function AuthScreen({
  layout,
  blocking,
  onDismissBlocking,
  onBack,
  children,
}: AuthScreenProps) {
  if (!blocking) {
    return (
      <AuthLayout layout={layout} onBack={onBack}>
        {children}
      </AuthLayout>
    );
  }

  const copy = BLOCKING_COPY[blocking.kind];
  return (
    <AuthLayout layout={layout} onBack={onBack}>
      <View className="rounded-large bg-background-primary p-2">
        <View
          className="items-center gap-2 rounded-medium border-border-primary bg-background-surface pb-6"
          style={{ borderWidth: stroke.fine }}
        >
          <StateView
            type={copy.type}
            title={copy.title}
            message={copy.message}
            action={{ label: 'Reintentar', onPress: blocking.retry }}
            illustrationSize={120}
          />
          {onDismissBlocking ? (
            <AuthLink label="Volver" tone="subtle" onPress={onDismissBlocking} />
          ) : null}
        </View>
      </View>
    </AuthLayout>
  );
}
