import { View } from 'react-native';

import { Text } from '@/components/text';
import { PrimaryButton } from '@/components/ui';

import { stateViewIllustrations, type PetName, type StateViewType } from '../domain/pet';
import { EmptyIllustration } from './empty-illustration';
import { Pet } from './pet';

type StateViewProps = {
  type: StateViewType;
  title: string;
  message?: string;
  /** Acción opcional, por ejemplo "Reintentar". */
  action?: { label: string; onPress: () => void };
  /** Mascota. Por defecto, la del tema activo. */
  name?: PetName;
  /** Alto de la ilustración en px. */
  illustrationSize?: number;
};

/**
 * Estado de una pantalla sin contenido: vacío, sin resultados (Not found), error (Error) o sin
 * conexión (Offline). Ilustración, título, mensaje y una acción opcional. El vacío usa Greeting
 * por ahora: va a tener su propia ilustración.
 */
export function StateView({
  type,
  title,
  message,
  action,
  name,
  illustrationSize = 160,
}: StateViewProps) {
  const illustration = stateViewIllustrations[type];

  return (
    <View className="items-center gap-4 p-6">
      {illustration.kind === 'pet' ? (
        <Pet name={name} expression={illustration.expression} size={illustrationSize} decorative />
      ) : (
        <EmptyIllustration
          type={illustration.type}
          name={name}
          size={illustrationSize}
          decorative
        />
      )}
      <View className="items-center gap-2">
        <Text variant="title-2" className="text-center" accessibilityRole="header">
          {title}
        </Text>
        {message ? (
          <Text variant="body" className="text-center text-text-secondary">
            {message}
          </Text>
        ) : null}
      </View>
      {action ? (
        <View className="self-stretch">
          <PrimaryButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}
