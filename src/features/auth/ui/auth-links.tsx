import type { ReactNode } from 'react';

import { Text } from '@/components/text';

type AuthLinkProps = {
  label: string;
  onPress: () => void;
  /** `subtle` (text/link-subtle) para volver o recuperar; `default` (text/link) para el resto. */
  tone?: 'default' | 'subtle';
  /** Deshabilitado: texto en text/secondary, sin subrayado ni toque (por ejemplo, en espera). */
  disabled?: boolean;
};

/** Link en línea (estilo `body links` de Figma), dentro de un `AuthPrompt` o `LegalNotice`. */
export function AuthLink({ label, onPress, tone = 'default', disabled = false }: AuthLinkProps) {
  if (disabled) {
    return (
      <Text
        variant="smaller-body"
        className="text-text-secondary"
        accessibilityRole="link"
        accessibilityState={{ disabled: true }}
      >
        {label}
      </Text>
    );
  }
  return (
    <Text
      variant="body-links"
      className={tone === 'subtle' ? 'text-text-link-subtle' : 'text-text-link'}
      accessibilityRole="link"
      suppressHighlighting
      onPress={onPress}
    >
      {label}
    </Text>
  );
}

/** Pregunta y link de los pies: "¿No tenés una cuenta? Registrate". */
export function AuthPrompt({ question, children }: { question: string; children: ReactNode }) {
  return (
    <Text variant="smaller-body" className="text-center">
      {question} {children}
    </Text>
  );
}

/** Aviso legal del registro, con links a Términos y a Política de privacidad. */
export function LegalNotice({
  onTermsPress,
  onPrivacyPress,
}: {
  onTermsPress: () => void;
  onPrivacyPress: () => void;
}) {
  return (
    <Text variant="legales" className="text-center">
      {'Al crear una cuenta, aceptás nuestros\n'}
      <AuthLink label="Términos de uso" onPress={onTermsPress} />
      {' y la '}
      <AuthLink label="Política de privacidad" onPress={onPrivacyPress} />
    </Text>
  );
}

/** Mensaje de error del formulario (no de un campo), por ejemplo un límite de intentos. */
export function FormMessage({ message, tone }: { message: string; tone: 'error' | 'info' }) {
  return (
    <Text
      variant="smaller-body"
      className={tone === 'error' ? 'text-center text-status-negative' : 'text-center'}
      accessibilityLiveRegion="polite"
    >
      {message}
    </Text>
  );
}
