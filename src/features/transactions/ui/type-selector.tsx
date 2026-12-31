import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { stroke } from '@/constants/tokens';

import { movementTypeLabels, movementTypes, type MovementType } from '../domain/movement';

type TypeSelectorProps = {
  selected: MovementType;
  onSelect: (type: MovementType) => void;
  disabled?: boolean;
};

/**
 * `type-selector` de Figma: Gasto · Ingreso · Transferencia. Define el signo y el color del
 * monto, así no se escribe el "−".
 */
export function TypeSelector({ selected, onSelect, disabled = false }: TypeSelectorProps) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Tipo de movimiento"
      className="flex-row items-center justify-between gap-1 rounded-full border-border-primary bg-background-primary-disabled p-1"
      style={{ borderWidth: stroke.fine }}
    >
      {movementTypes.map((type) => {
        const isSelected = type === selected;
        return (
          <Pressable
            key={type}
            accessibilityRole="radio"
            accessibilityLabel={movementTypeLabels[type]}
            accessibilityState={{ checked: isSelected, disabled }}
            disabled={disabled}
            onPress={() => onSelect(type)}
            // El segmento sin elegir lleva un borde transparente del mismo ancho: así elegir otro
            // no mueve el texto.
            className={
              isSelected
                ? 'items-center justify-center rounded-full border-border-primary bg-background-primary px-3 py-2'
                : 'items-center justify-center rounded-full border-transparent px-3 py-2'
            }
            style={{ borderWidth: stroke.fine }}
          >
            <Text
              variant={isSelected ? 'buttons' : 'smaller-body'}
              className={isSelected ? undefined : 'text-text-secondary'}
            >
              {movementTypeLabels[type]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
