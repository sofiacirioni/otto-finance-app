import { useState } from 'react';

import { SampleScreen, SampleSection } from '@/components/samples/sample-screen';
import { Text } from '@/components/text';
import { ButtonFrame, PrimaryButton } from '@/components/ui';

export default function PrimaryButtonSample() {
  const [presses, setPresses] = useState(0);

  return (
    <SampleScreen>
      <SampleSection title="default" note="Presionalo para ver el estado pressed.">
        <PrimaryButton label="Ingresar" onPress={() => setPresses((n) => n + 1)} />
        <Text variant="smaller-body" className="text-text-secondary">
          Presiones: {presses}
        </Text>
      </SampleSection>

      <SampleSection title="pressed" note="Estado fijo, sin interacción.">
        <ButtonFrame variant="primary" state="pressed" label="Ingresar" />
      </SampleSection>

      <SampleSection title="disabled">
        <PrimaryButton label="Ingresar" disabled onPress={() => setPresses((n) => n + 1)} />
      </SampleSection>

      <SampleSection title="Texto largo">
        <PrimaryButton label="Guardar movimiento y registrar otro" onPress={() => {}} />
      </SampleSection>
    </SampleScreen>
  );
}
