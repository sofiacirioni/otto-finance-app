import { Redirect } from 'expo-router';
import { useEffect } from 'react';

import { FormCard } from '@/components/ui';

import { resetPasswordSchema } from '../domain/credentials';
import { PasswordField } from './auth-fields';
import { FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useSession } from './session-provider';
import { useAuthForm } from './use-auth-form';

/**
 * Nueva contraseña: el último paso de la recuperación, después de verificar el código. Al
 * guardar termina la recuperación y la sesión lleva al home.
 */
export function NewPasswordScreen() {
  const { session, isRecoveringPassword, updatePassword, endPasswordRecovery } = useSession();
  const form = useAuthForm(resetPasswordSchema, { password: '', confirmPassword: '' });

  // Si la persona sale sin guardar (vuelve atrás), la recuperación termina al desmontar y la
  // sesión del código sigue: ya demostró que el mail es suyo (ADR 0007).
  useEffect(() => endPasswordRecovery, [endPasswordRecovery]);

  // Solo tiene sentido con un código de recuperación verificado. Recién guardada la contraseña
  // hay sesión y el guard de `_layout` ya lleva al home: no redirigir al login.
  if (!isRecoveringPassword) return session ? null : <Redirect href="/sign-in" />;

  const onSubmit = () => form.submit(updatePassword);

  return (
    <AuthScreen layout="form" blocking={form.blocking} onDismissBlocking={form.dismissBlocking}>
      <FormCard
        title="Nueva contraseña"
        subtitle="Elegí una contraseña nueva para tu cuenta"
        actionLabel="Guardar"
        onAction={onSubmit}
        actionDisabled={form.pending}
      >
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
