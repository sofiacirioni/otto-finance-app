import { useState } from 'react';
import { View } from 'react-native';

import { SampleScreen, SampleSection } from '@/components/samples/sample-screen';
import { Text } from '@/components/text';
import { FormCard, TextArea } from '@/components/ui';

export default function FormCardSample() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sent, setSent] = useState(0);

  return (
    <SampleScreen>
      <SampleSection
        title="Completo"
        note="Con subtítulo, contenido y pie (parecido a form/login)."
      >
        <FormCard
          title="¡Que bueno verte!"
          subtitle="Ingresá tus credenciales"
          actionLabel="Ingresar"
          onAction={() => setSent((n) => n + 1)}
          actionDisabled={!email || !password}
          footer={
            <Text variant="smaller-body" className="text-center">
              ¿No tenés una cuenta?{' '}
              <Text variant="body-links" className="text-text-link">
                Registrate
              </Text>
            </Text>
          }
        >
          <View className="gap-4">
            <TextArea
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextArea
              placeholder="Contraseña"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              onIconPress={() => setShowPassword((v) => !v)}
              iconAccessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            />
            <Text variant="body-links" className="text-center text-text-link">
              ¿Olvidaste tu contraseña? Recuperar
            </Text>
          </View>
        </FormCard>
        <Text variant="smaller-body" className="text-text-secondary">
          El botón se habilita con email y contraseña. Envíos: {sent}
        </Text>
      </SampleSection>

      <SampleSection title="Sin subtítulo ni pie">
        <FormCard title="Recuperar contraseña" actionLabel="Enviar código" onAction={() => {}}>
          <TextArea placeholder="Email" keyboardType="email-address" autoCapitalize="none" />
        </FormCard>
      </SampleSection>

      <SampleSection title="Solo título y botón">
        <FormCard title="¡Listo!" actionLabel="Continuar" onAction={() => {}} />
      </SampleSection>
    </SampleScreen>
  );
}
