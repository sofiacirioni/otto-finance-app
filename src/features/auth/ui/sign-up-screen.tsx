import { useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { signUpSchema } from '../domain/credentials';
import { EmailField, PasswordField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { AuthLink, AuthPrompt, FormMessage, LegalNotice } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useAuthForm } from './use-auth-form';

/** 1.2.1. Registro: crea la cuenta y pasa a verificar el código que llega por mail. */
export function SignUpScreen() {
  const router = useRouter();
  const { startCodeFlow } = useAuthFlow();
  const form = useAuthForm(signUpSchema, { email: '', password: '' });

  const onSubmit = () =>
    form.submit(async (value) => {
      const result = await auth.signUp(value);
      if (result.ok) {
        startCodeFlow('signup', value.email);
        router.push('/verify');
      }
      return result;
    });

  const goToSignIn = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

  return (
    <AuthScreen
      layout="form"
      blocking={form.blocking}
      onDismissBlocking={form.dismissBlocking}
      onBack={goToSignIn}
    >
      <FormCard
        title="Crear cuenta"
        subtitle="Ingresá tu email y una contraseña. Te enviaremos un código para confirmar tu cuenta"
        actionLabel="Crear"
        onAction={onSubmit}
        actionDisabled={form.pending}
        footer={
          <>
            <AuthPrompt question="¿Ya tenés una cuenta?">
              <AuthLink label="Acceder" tone="subtle" onPress={goToSignIn} />
            </AuthPrompt>
            <LegalNotice
              onTermsPress={() => router.push('/legal/terms')}
              onPrivacyPress={() => router.push('/legal/privacy')}
            />
          </>
        }
      >
        <EmailField
          value={form.values.email}
          onChangeText={(text) => form.setValue('email', text)}
          error={form.errors.email}
        />
        <PasswordField
          isNew
          value={form.values.password}
          onChangeText={(text) => form.setValue('password', text)}
          error={form.errors.password}
          onSubmitEditing={onSubmit}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
      </FormCard>
    </AuthScreen>
  );
}
