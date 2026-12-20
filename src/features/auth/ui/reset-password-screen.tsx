import { Redirect } from 'expo-router';
import { useEffect } from 'react';

import { FormCard } from '@/components/ui';

import { resetPasswordSchema } from '../domain/credentials';
import { CodeField, PasswordField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useSession } from './session-provider';
import { useAuthForm } from './use-auth-form';

/**
 * 1.1.2. Recuperar-confirmación: código y contraseña nueva. El campo del código no está en
 * Figma; hace falta porque la recuperación usa códigos (ADR 0007).
 */
export function ResetPasswordScreen() {
  const { email } = useAuthFlow();
  const { resetPassword, endPasswordRecovery } = useSession();
  const form = useAuthForm(resetPasswordSchema, { code: '', password: '', confirmPassword: '' });

  // Si la persona sale con la recuperación a medias, las rutas vuelven a seguir a la sesión.
  useEffect(() => endPasswordRecovery, [endPasswordRecovery]);

  if (!email) return <Redirect href="/sign-in" />;

  const onSubmit = () => form.submit((value) => resetPassword(email, value));

  return (
    <AuthScreen layout="form" blocking={form.blocking} onDismissBlocking={form.dismissBlocking}>
      <FormCard
        title="Restablecer"
        subtitle="Ingresá el código que te enviamos y tu nueva contraseña"
        actionLabel="Confirmar"
        onAction={onSubmit}
        actionDisabled={form.pending}
      >
        <CodeField
          value={form.values.code}
          onChangeText={(text) => form.setValue('code', text)}
          error={form.errors.code}
        />
        <PasswordField
          isNew
          value={form.values.password}
          onChangeText={(text) => form.setValue('password', text)}
          error={form.errors.password}
        />
        <PasswordField
          isNew
          placeholder="Confirmar contraseña"
          value={form.values.confirmPassword}
          onChangeText={(text) => form.setValue('confirmPassword', text)}
          error={form.errors.confirmPassword}
          onSubmitEditing={onSubmit}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
      </FormCard>
    </AuthScreen>
  );
}
