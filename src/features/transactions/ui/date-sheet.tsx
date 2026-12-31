import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';

import { dayKey, noonOf, previousDay } from '../domain/movement';
import { BottomSheet } from './bottom-sheet';

type DateSheetProps = {
  visible: boolean;
  /** Día elegido, `YYYY-MM-DD`. */
  day: string;
  now: Date;
  onSelect: (day: string) => void;
  onClose: () => void;
};

/**
 * Fecha del movimiento: solo el día, sin horario. Atajos para Hoy y Ayer; para otro día, el
 * calendario de `@expo/ui` (en iOS va dentro de la hoja; en Android es un diálogo propio, que
 * se abre al montarlo, así que primero se cierra la hoja). No se aceptan días futuros.
 */
export function DateSheet({ visible, day, now, onSelect, onClose }: DateSheetProps) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState(false);
  const today = dayKey(now);
  const yesterday = previousDay(today);
  const android = Platform.OS === 'android';

  function choose(next: string) {
    setPicking(false);
    onSelect(next);
    onClose();
  }

  function close() {
    setPicking(false);
    onClose();
  }

  const picker = (
    <DateTimePicker
      value={noonOf(day) ?? now}
      mode="date"
      display="inline"
      presentation="dialog"
      maximumDate={now}
      accentColor={colors['background/accent']}
      locale="es_AR"
      themeVariant="light"
      onValueChange={(_, date) => choose(dayKey(date))}
      onDismiss={close}
    />
  );

  return (
    <>
      <BottomSheet visible={visible && !(android && picking)} title="Fecha" onClose={close}>
        <QuickDay label="Hoy" selected={day === today} onPress={() => choose(today)} />
        <QuickDay label="Ayer" selected={day === yesterday} onPress={() => choose(yesterday)} />
        <QuickDay
          label="Otra fecha"
          selected={day !== today && day !== yesterday}
          onPress={() => setPicking(true)}
        />
        {picking && !android ? <View className="pt-2">{picker}</View> : null}
      </BottomSheet>
      {visible && picking && android ? picker : null}
    </>
  );
}

function QuickDay({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="flex-row items-center gap-2 border-b border-border-disabled py-3"
    >
      <Text variant="body" className="flex-1">
        {label}
      </Text>
      {selected ? (
        <Ionicons
          name="checkmark"
          size={20}
          color={colors['background/accent']}
          accessible={false}
        />
      ) : null}
    </Pressable>
  );
}
