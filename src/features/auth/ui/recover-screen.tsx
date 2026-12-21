import { useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { recoverSchema } from '../domain/credentials';
import { EmailField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useAuthForm } from './use-auth-form';

/** 1.1.1. Restablecer: manda el código y pasa a Verificar código (flujo de recuperación). */
export function RecoverScreen() {
  const router = useRouter();
  const { startCodeFlow } = useAuthFlow();
  const form = useAuthForm(recoverSchema, { email: '' });

  // Volver: a la pantalla anterior, o al login si se abrió directo.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

  const onSubmit = () =>
    form.submit(async ({ email }) => {
      const result = await auth.sendRecoveryCode(email);
      if (result.ok) {
        startCodeFlow('recovery', email);
        router.push('/verify');
      }
      return result;
    });

  return (
    <AuthScreen
      layout="form"
      blocking={form.blocking}
      onDismissBlocking={form.dismissBlocking}
      onBack={goBack}
    >
      <FormCard
        title="Restablecer"
        subtitle="Ingresá tu email y te enviaremos un código para restablecer tu contraseña"
        actionLabel="Enviar código"
        onAction={onSubmit}
        actionDisabled={form.pending}
      >
        <EmailField
          value={form.values.email}
          onChangeText={(text) => form.setValue('email', text)}
          error={form.errors.email}
          onSubmitEditing={onSubmit}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
      </FormCard>
    </AuthScreen>
  );
}
