import { Text } from '@/components/text';
import { FormCard } from '@/components/ui';

import { AuthLayout } from './auth-layout';

type LegalScreenProps = {
  title: string;
  body: string;
  /** Muestra que el texto es provisorio. */
  pending?: boolean;
  onAccept: () => void;
};

/** 1.2.2. Términos (y Política de privacidad): un texto legal con el botón Aceptar. */
export function LegalScreen({ title, body, pending = false, onAccept }: LegalScreenProps) {
  return (
    <AuthLayout layout="legal">
      <FormCard title={title} actionLabel="Aceptar" onAction={onAccept}>
        {pending ? (
          <Text variant="legales" className="text-center text-text-secondary">
            Texto provisorio, pendiente de redacción final.
          </Text>
        ) : null}
        <Text variant="smaller-body">{body}</Text>
      </FormCard>
    </AuthLayout>
  );
}
