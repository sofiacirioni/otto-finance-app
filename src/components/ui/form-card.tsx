import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { stroke } from '@/constants/tokens';

import { PrimaryButton } from './primary-button';

type FormCardProps = {
  title: string;
  /** Propiedad `Subtítulo`; sin subtítulo si falta. */
  subtitle?: string;
  /** Espacio `Contenido` (campos del formulario). */
  children?: ReactNode;
  /** Espacio `Pie`, debajo del botón. */
  footer?: ReactNode;
  /** Texto del botón principal. */
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
};

/** `form-card` de Figma: título, contenido, botón principal y pie opcional. */
export function FormCard({
  title,
  subtitle,
  children,
  footer,
  actionLabel,
  onAction,
  actionDisabled = false,
}: FormCardProps) {
  return (
    <View className="rounded-large bg-background-primary p-2">
      <View
        className="gap-4 rounded-medium border-border-primary bg-background-surface px-4 py-8"
        style={{ borderWidth: stroke.fine }}
      >
        <View className="gap-1">
          <Text variant="title-1" className="text-center" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="smaller-body" className="text-center">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {children}
        <PrimaryButton label={actionLabel} onPress={onAction} disabled={actionDisabled} />
        {footer}
      </View>
    </View>
  );
}
