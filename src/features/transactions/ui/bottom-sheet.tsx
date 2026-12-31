import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { stroke } from '@/constants/tokens';

type BottomSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Hoja que sube desde abajo (spec: "categoría y cuenta se eligen en listas que se abren desde
 * abajo"). Figma no la diseña: usa los colores, bordes y radios del sistema. Tocar afuera o
 * el botón atrás de Android la cierra.
 */
export function BottomSheet({ visible, title, onClose, children }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.container}>
        {/* El fondo cubre toda la pantalla, también detrás de la hoja: si solo ocupara el lugar
            de arriba, en las esquinas redondeadas se vería la pantalla sin oscurecer. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          onPress={onClose}
          className="bg-background-overlay"
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          className="rounded-t-large border-border-primary bg-background-surface px-6 pt-6"
          style={[styles.panel, { paddingBottom: insets.bottom + 24 }]}
        >
          <Text variant="title-2" accessibilityRole="header" className="mb-2">
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

export type SheetOption = { value: string; label: string; detail?: string };

type OptionSheetProps = {
  visible: boolean;
  title: string;
  options: SheetOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  onClose: () => void;
  /** Qué decir si no hay opciones. */
  emptyMessage?: string;
};

/** Lista de opciones excluyentes en una hoja; elegir una la cierra. */
export function OptionSheet({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
  emptyMessage = 'No hay opciones para elegir.',
}: OptionSheetProps) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {options.length === 0 ? (
        <Text variant="smaller-body" className="py-3 text-text-secondary">
          {emptyMessage}
        </Text>
      ) : (
        <ScrollView style={styles.list} accessibilityRole="radiogroup">
          {options.map((option) => {
            const isSelected = option.value === selected;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityLabel={
                  option.detail ? `${option.label}, ${option.detail}` : option.label
                }
                accessibilityState={{ checked: isSelected }}
                onPress={() => {
                  onSelect(option.value);
                  onClose();
                }}
                className="flex-row items-center gap-2 border-b border-border-disabled py-3"
              >
                <Text variant="body" className="flex-1" numberOfLines={1}>
                  {option.label}
                </Text>
                {option.detail ? (
                  <Text variant="smaller-body" className="text-text-secondary">
                    {option.detail}
                  </Text>
                ) : null}
                {isSelected ? (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color={colors['background/accent']}
                    accessible={false}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  panel: { borderWidth: stroke.fine, borderBottomWidth: 0, maxHeight: '75%' },
  list: { flexGrow: 0 },
});
