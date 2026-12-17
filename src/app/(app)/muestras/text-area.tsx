import { useState } from 'react';

import { SampleScreen, SampleSection } from '@/components/samples/sample-screen';
import { TextArea } from '@/components/ui';

export default function TextAreaSample() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState('');
  const [badEmail, setBadEmail] = useState('ana.mail.com');
  const [touched, setTouched] = useState(true);

  return (
    <SampleScreen>
      <SampleSection
        title="Default · Active"
        note="Tocá el campo: con foco el borde pasa de marrón a oscuro y el ícono se oscurece."
      >
        <TextArea
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
      </SampleSection>

      <SampleSection title="Con ícono que actúa" note="El ojo muestra u oculta la contraseña.">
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
      </SampleSection>

      <SampleSection
        title="Con error"
        note="Escribí algo sin @ y salí del campo: el borde pasa a salmón y aparece la leyenda."
      >
        <TextArea
          placeholder="Email"
          value={badEmail}
          onChangeText={setBadEmail}
          onBlur={() => setTouched(true)}
          keyboardType="email-address"
          autoCapitalize="none"
          error={touched && !badEmail.includes('@') ? 'Ingresá un email válido' : undefined}
        />
        <TextArea defaultValue="1500,5,3" error="Usá un solo separador decimal" />
      </SampleSection>

      <SampleSection title="Con valor">
        <TextArea defaultValue="verdulería" />
      </SampleSection>

      <SampleSection title="elevated" note="Con la sombra sólida, como en Registrar.">
        <TextArea
          placeholder="Gasté 5000 en la verdulería…"
          value={note}
          onChangeText={setNote}
          icon="mic-outline"
          elevated
        />
      </SampleSection>
    </SampleScreen>
  );
}
