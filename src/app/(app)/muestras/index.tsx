import { Link, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';

import { SampleScreen } from '@/components/samples/sample-screen';
import { Text } from '@/components/text';

const samples: { href: Href; name: string; description: string }[] = [
  {
    href: '/muestras/primary-button',
    name: 'primary-button',
    description: 'default · pressed · disabled',
  },
  {
    href: '/muestras/secondary-button',
    name: 'secondary-button',
    description: 'default · pressed · disabled',
  },
  { href: '/muestras/text-area', name: 'textArea', description: 'Default · Active · con ícono' },
  { href: '/muestras/form-card', name: 'form-card', description: 'subtítulo, contenido y pie' },
  {
    href: '/muestras/pet',
    name: 'Pet',
    description: '11 expresiones × 4 mascotas · gorros · Not found · Deco',
  },
  {
    href: '/muestras/state-view',
    name: 'StateView',
    description: 'empty · not-found · error · offline, sobre PatternBackground',
  },
];

export default function SamplesIndex() {
  return (
    <SampleScreen>
      <View className="gap-3">
        {samples.map((sample) => (
          <Link key={sample.name} href={sample.href} asChild>
            <Pressable
              accessibilityRole="link"
              className="gap-1 rounded-medium border border-border-primary p-4"
            >
              <Text variant="buttons">{sample.name}</Text>
              <Text variant="smaller-body" className="text-text-secondary">
                {sample.description}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </SampleScreen>
  );
}
