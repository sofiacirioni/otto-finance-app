import { useState } from 'react';

import { SampleScreen, SampleSection } from '@/components/samples/sample-screen';
import { Text } from '@/components/text';
import { ButtonFrame, PrimaryButton, SecondaryButton } from '@/components/ui';

export default function SecondaryButtonSample() {
  const [presses, setPresses] = useState(0);

  return (
    <SampleScreen>
      <SampleSection title="default" note="Presionalo para ver el estado pressed.">
        <SecondaryButton label="Cancelar" onPress={() => setPresses((n) => n + 1)} />
        <Text variant="smaller-body" className="text-text-secondary">
          Presiones: {presses}
        </Text>
      </SampleSection>

      <SampleSection title="pressed" note="Estado fijo, sin interacción.">
        <ButtonFrame variant="secondary" state="pressed" label="Cancelar" />
      </SampleSection>

      <SampleSection title="disabled">
        <SecondaryButton label="Cancelar" disabled onPress={() => setPresses((n) => n + 1)} />
      </SampleSection>

      <SampleSection title="Junto al primario">
        <PrimaryButton label="Guardar" onPress={() => {}} />
        <SecondaryButton label="Cancelar" onPress={() => {}} />
      </SampleSection>
    </SampleScreen>
  );
}
