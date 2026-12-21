import { useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { signInSchema } from '../domain/credentials';
import { EmailField, PasswordField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { AuthLink, AuthPrompt, FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useAuthForm } from './use-auth-form';

/** 1. Login. Al entrar, la sesión nueva cambia de pantalla sola (guard de `_layout`). */
export function SignInScreen() {
  const router = useRouter();
  const { startCodeFlow } = useAuthFlow();
  const form = useAuthForm(signInSchema, { email: '', password: '' });

  const onSubmit = () =>
    form.submit(async (value) => {
      const result = await auth.signIn(value);
      if (result.ok || result.failure.kind !== 'unconfirmed') return result;
      // La cuenta no se confirmó: mandar otro código y seguir en la pantalla de verificación.
      const resent = await auth.resendSignupCode(value.email);
      if (resent.ok) {
        startCodeFlow('signup', value.email);
        router.push('/verify');
      }
      return resent;
    });

  return (
    <AuthScreen layout="signIn" blocking={form.blocking} onDismissBlocking={form.dismissBlocking}>
      <FormCard
        title="¡Qué bueno verte!"
        subtitle="Ingresá tus credenciales"
        actionLabel="Ingresar"
        onAction={onSubmit}
        actionDisabled={form.pending}
        footer={
          <AuthPrompt question="¿No tenés una cuenta?">
            <AuthLink label="Registrate" onPress={() => router.push('/sign-up')} />
          </AuthPrompt>
        }
      >
        <EmailField
          value={form.values.email}
          onChangeText={(text) => form.setValue('email', text)}
          error={form.errors.email}
        />
        <PasswordField
          value={form.values.password}
          onChangeText={(text) => form.setValue('password', text)}
          error={form.errors.password}
          onSubmitEditing={onSubmit}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
        <AuthPrompt question="¿Olvidaste tu contraseña?">
          <AuthLink label="Recuperar" tone="subtle" onPress={() => router.push('/recover')} />
        </AuthPrompt>
      </FormCard>
    </AuthScreen>
  );
}
