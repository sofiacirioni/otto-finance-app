import { View } from 'react-native';

import { SampleScreen, SampleSection } from '@/components/samples/sample-screen';
import { Text } from '@/components/text';
import {
  Accessory,
  accessoryTypes,
  Deco,
  EmptyIllustration,
  Pet,
  petExpressions,
  petNames,
} from '@/features/pet';

const cell = 72;

export default function PetSample() {
  return (
    <SampleScreen>
      <SampleSection
        title="Expresiones"
        note="Las 11 expresiones de los 4 personajes. Debajo, la mascota del tema activo."
      >
        <View className="gap-4">
          {petExpressions.map((expression) => (
            <View key={expression} className="gap-2">
              <Text variant="tags" className="text-text-secondary">
                {expression}
              </Text>
              <View className="flex-row items-end justify-between">
                {petNames.map((name) => (
                  <Pet key={name} name={name} expression={expression} size={cell} />
                ))}
              </View>
            </View>
          ))}
        </View>
      </SampleSection>

      <SampleSection title="Pet del tema activo" note="Sin `name`: toma la mascota del tema.">
        <View className="flex-row justify-center gap-6">
          <Pet expression="default" size={120} />
          <Pet expression="cheers" size={120} />
        </View>
      </SampleSection>

      <SampleSection title="Accesorios" note="Sueltos y puestos sobre cada mascota (Default).">
        <View className="flex-row justify-center gap-6">
          {accessoryTypes.map((type) => (
            <Accessory key={type} type={type} size={48} />
          ))}
        </View>
        {accessoryTypes.map((type) => (
          <View key={type} className="flex-row items-end justify-between pt-6">
            {petNames.map((name) => (
              <Pet key={name} name={name} accessory={type} size={cell} />
            ))}
          </View>
        ))}
      </SampleSection>

      <SampleSection title="EmptyIllustration" note='type="not-found", de cada mascota.'>
        <View className="flex-row justify-between">
          {petNames.map((name) => (
            <EmptyIllustration key={name} type="not-found" name={name} size={cell} />
          ))}
        </View>
      </SampleSection>

      <SampleSection title="Deco" note="Estrella, hoja, sakura y nube. Debajo, la del tema activo.">
        <View className="flex-row items-center justify-between">
          {petNames.map((name) => (
            <Deco key={name} name={name} size={48} />
          ))}
        </View>
        <View className="items-center">
          <Deco size={64} />
        </View>
      </SampleSection>
    </SampleScreen>
  );
}
