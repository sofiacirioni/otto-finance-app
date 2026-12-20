import { Redirect, useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { OTP_CODE_LENGTH, verifyCodeSchema } from '../domain/credentials';
import { CodeField } from './auth-fields';
import { useAuthFlow } from './auth-flow-provider';
import { AuthLink, AuthPrompt, FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useAuthForm } from './use-auth-form';

/** 1.2.3. Verificar código: confirma la cuenta; la sesión nueva lleva al home. */
export function VerifyCodeScreen() {
  const router = useRouter();
  const { email } = useAuthFlow();
  const form = useAuthForm(verifyCodeSchema, { code: '' });

  // Sin mail (por ejemplo, la ruta abierta directo) no hay qué verificar.
  if (!email) return <Redirect href="/sign-in" />;

  const onSubmit = () => form.submit(({ code }) => auth.verifySignupCode(email, code));
  const onResend = () =>
    form.run(() => auth.resendSignupCode(email), {
      onSuccess: () => form.showMessage(`Te enviamos un código nuevo a ${email}.`, 'info'),
    });

  return (
    <AuthScreen layout="form" blocking={form.blocking} onDismissBlocking={form.dismissBlocking}>
      <FormCard
        title="Revisá tu mail"
        subtitle={`Te enviamos un código de ${OTP_CODE_LENGTH} dígitos. Escribilo acá para confirmar tu cuenta`}
        actionLabel="Confirmar"
        onAction={onSubmit}
        actionDisabled={form.pending}
        footer={
          <>
            <AuthPrompt question="¿No te llegó?">
              <AuthLink label="Reenviar código" onPress={onResend} />
            </AuthPrompt>
            {/* El registro no dice si el mail ya tenía cuenta (ADR 0007): la salida está acá. */}
            <AuthPrompt question="¿Ya tenías cuenta?">
              <AuthLink
                label="Iniciá sesión"
                tone="subtle"
                onPress={() => router.dismissTo('/sign-in')}
              />
            </AuthPrompt>
          </>
        }
      >
        <CodeField
          value={form.values.code}
          onChangeText={(text) => form.setValue('code', text)}
          error={form.errors.code}
          onSubmitEditing={onSubmit}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
      </FormCard>
    </AuthScreen>
  );
}
