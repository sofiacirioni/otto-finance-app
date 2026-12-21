import { useState, type ComponentProps } from 'react';

import { TextArea } from '@/components/ui';

import { OTP_CODE_LENGTH } from '../domain/credentials';

type FieldProps = Omit<ComponentProps<typeof TextArea>, 'icon' | 'onIconPress'>;

export function EmailField(props: FieldProps) {
  return (
    <TextArea
      placeholder="Email"
      accessibilityLabel="Email"
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="emailAddress"
      {...props}
    />
  );
}

/** Contraseña con el ojo para mostrarla u ocultarla. */
export function PasswordField({
  isNew = false,
  placeholder = 'Contraseña',
  ...props
}: FieldProps & { isNew?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <TextArea
      placeholder={placeholder}
      accessibilityLabel={placeholder}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      textContentType={isNew ? 'newPassword' : 'password'}
      icon={visible ? 'eye-off-outline' : 'eye-outline'}
      iconAccessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      onIconPress={() => setVisible((v) => !v)}
      {...props}
    />
  );
}

export function CodeField(props: FieldProps) {
  return (
    <TextArea
      placeholder={`Código de ${OTP_CODE_LENGTH} dígitos`}
      accessibilityLabel="Código"
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={OTP_CODE_LENGTH}
      {...props}
    />
  );
}
