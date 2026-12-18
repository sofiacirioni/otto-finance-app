import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/text';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { PatternBackground, StateView, stateViewTypes, type StateViewType } from '@/features/pet';

const examples: Record<StateViewType, { title: string; message: string; actionLabel?: string }> = {
  empty: {
    title: 'Todavía no hay movimientos',
    message: 'Tocá el + para registrar el primero.',
  },
  'not-found': {
    title: 'No encontré nada',
    message: 'Probá con otra búsqueda.',
  },
  error: {
    title: 'Algo salió mal',
    message: 'No pudimos cargar tus datos.',
    actionLabel: 'Reintentar',
  },
  offline: {
    title: 'Sin conexión',
    message: 'Revisá tu conexión a internet.',
    actionLabel: 'Reintentar',
  },
};

/** Fondo con el cuadrillé del tema y un StateView encima. */
export default function StateViewSample() {
  const [type, setType] = useState<StateViewType>('empty');
  const [retries, setRetries] = useState(0);
  const example = examples[type];

  return (
    <PatternBackground>
      <ScrollView contentContainerClassName="gap-6 p-6" contentInsetAdjustmentBehavior="automatic">
        <ThemeSwitcher />
        <View className="flex-row flex-wrap justify-center gap-2">
          {stateViewTypes.map((option) => (
            <Pressable
              key={option}
              onPress={() => setType(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: option === type }}
              className={
                option === type
                  ? 'rounded-full border border-border-primary bg-background-primary px-4 py-2'
                  : 'rounded-full border border-border-primary bg-background-surface px-4 py-2'
              }
            >
              <Text variant="tags">{option}</Text>
            </Pressable>
          ))}
        </View>
        <View className="rounded-large border border-border-primary bg-background-surface">
          <StateView
            type={type}
            title={example.title}
            message={example.message}
            action={
              example.actionLabel
                ? { label: example.actionLabel, onPress: () => setRetries((n) => n + 1) }
                : undefined
            }
          />
        </View>
        {retries > 0 ? (
          <Text variant="smaller-body" className="text-center text-text-secondary">
            Reintentos: {retries}
          </Text>
        ) : null}
      </ScrollView>
    </PatternBackground>
  );
}
