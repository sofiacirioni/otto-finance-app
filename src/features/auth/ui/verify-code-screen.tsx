import { Redirect, useRouter } from 'expo-router';

import { FormCard } from '@/components/ui';

import * as auth from '../data/auth-repository';
import { isCompleteCode, OTP_CODE_LENGTH, verifyCodeSchema } from '../domain/credentials';
import { CodeField } from './auth-fields';
import { useAuthFlow, type CodeFlow } from './auth-flow-provider';
import { AuthLink, AuthPrompt, FormMessage } from './auth-links';
import { AuthScreen } from './auth-screen';
import { useSession } from './session-provider';
import { useAuthForm } from './use-auth-form';
import { useResendCooldown } from './use-resend-cooldown';

const PURPOSE: Record<CodeFlow, string> = {
  signup: 'confirmar tu cuenta',
  recovery: 'restablecer tu contraseña',
};

/**
 * 1.2.3. Verificar código, para el registro y para restablecer la contraseña: la misma pantalla
 * con el texto del flujo. Con los 6 dígitos verifica sola.
 * - Registro: la sesión nueva lleva al home.
 * - Recuperación: pasa a Nueva contraseña (la sesión queda retenida, ADR 0007).
 */
export function VerifyCodeScreen() {
  const router = useRouter();
  const { email, flow } = useAuthFlow();
  const { verifyRecoveryCode } = useSession();
  const form = useAuthForm(verifyCodeSchema, { code: '' });
  const cooldown = useResendCooldown();

  // Volver: a la pantalla anterior, con el mail como estaba para corregirlo, o al login si se abrió directo.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

  // Sin mail (por ejemplo, la ruta abierta directo) no hay qué verificar.
  if (!email) return <Redirect href="/sign-in" />;

  const verify = (code?: string) =>
    form.submit(
      ({ code: clean }) =>
        flow === 'signup' ? auth.verifySignupCode(email, clean) : verifyRecoveryCode(email, clean),
      // replace: el código ya se usó, volver atrás no tiene que mostrarlo de nuevo.
      flow === 'recovery' ? { onSuccess: () => router.replace('/new-password') } : undefined,
      code === undefined ? undefined : { code },
    );

  const onChangeCode = (text: string) => {
    form.setValue('code', text);
    if (isCompleteCode(text)) verify(text);
  };

  const onResend = () => {
    // La espera también se respeta acá, no solo en cómo se dibuja el link.
    if (!cooldown.canResend) return;
    void form.run(
      () => (flow === 'signup' ? auth.resendSignupCode(email) : auth.sendRecoveryCode(email)),
      {
        onSuccess: () => {
          cooldown.restart();
          form.showMessage(`Te enviamos un código nuevo a ${email}.`, 'info');
        },
      },
    );
  };

  return (
    <AuthScreen
      layout="form"
      blocking={form.blocking}
      onDismissBlocking={form.dismissBlocking}
      onBack={goBack}
    >
      <FormCard
        title="Revisá tu mail"
        subtitle={`Te enviamos un código de ${OTP_CODE_LENGTH} dígitos a ${email}. Escribilo acá para ${PURPOSE[flow]}`}
        actionLabel="Confirmar"
        onAction={() => verify()}
        actionDisabled={form.pending}
        footer={
          <>
            <AuthPrompt question="¿No te llegó?">
              <AuthLink
                label={
                  cooldown.canResend
                    ? 'Reenviar código'
                    : `Reenviar código en ${cooldown.remaining} s`
                }
                disabled={!cooldown.canResend || form.pending}
                onPress={onResend}
              />
            </AuthPrompt>
            {/* El registro no dice si el mail ya tenía cuenta (ADR 0007): la salida está acá. */}
            {flow === 'signup' ? (
              <AuthPrompt question="¿Ya tenías cuenta?">
                <AuthLink
                  label="Iniciá sesión"
                  tone="subtle"
                  onPress={() => router.dismissTo('/sign-in')}
                />
              </AuthPrompt>
            ) : null}
          </>
        }
      >
        <CodeField
          value={form.values.code}
          onChangeText={onChangeCode}
          error={form.errors.code}
          onSubmitEditing={() => verify()}
        />
        {form.message ? <FormMessage message={form.message.text} tone={form.message.tone} /> : null}
      </FormCard>
    </AuthScreen>
  );
}
