import { useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { recoverSchema } from '../domain/credentials';
import { EmailField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useAuthForm } from './use-auth-form';

/** 1.1.1. Recuperar: manda el código para restablecer la contraseña. */
export function RecoverScreen() {
  const router = useRouter();
  const { setEmail } = useAuthFlow();
  const form = useAuthForm(recoverSchema, { email: '' });

  const onSubmit = () =>
    form.submit(async ({ email }) => {
      const result = await auth.sendRecoveryCode(email);
      if (result.ok) {
        setEmail(email);
        router.push('/reset-password');
      }
      return result;
    });

  return (
    <AuthScreen layout="form" blocking={form.blocking} onDismissBlocking={form.dismissBlocking}>
      <FormCard
        title="Restablecer"
        subtitle="Ingresá tu email y te enviaremos un código para restablecer tu contraseña"
        actionLabel="Enviar"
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
