import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Text } from '@/components/text';
import { ThemeSwitcher } from '@/components/theme-switcher';

/** Solo para las pantallas de muestra (`/muestras`): no usar en la app. */
export function SampleScreen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      className="flex-1 bg-background-surface"
      contentContainerClassName="gap-8 p-6"
      contentInsetAdjustmentBehavior="automatic"
    >
      <ThemeSwitcher />
      {children}
    </ScrollView>
  );
}

export function SampleSection({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text variant="subtitle">{title}</Text>
        {note ? (
          <Text variant="smaller-body" className="text-text-secondary">
            {note}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
