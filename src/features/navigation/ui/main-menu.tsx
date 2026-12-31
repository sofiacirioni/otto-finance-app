import type { Href } from 'expo-router';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { radius, stroke, type ThemeName } from '@/constants/tokens';

import { menuIcons } from './generated/menu-icons';
import { IconView, type Icon } from './icon';

type TabIcons = { inactive: Icon<'color'>; active: Icon<'color'> };

/**
 * Ícono de la pestaña de la mascota en cada tema. En Figma solo está el de Otto: los demás
 * temas lo usan hasta que existan los suyos.
 */
const petTabIcons: Record<ThemeName, TabIcons> = {
  otto: { inactive: menuIcons['pet-otto/inactive'], active: menuIcons['pet-otto/active'] },
  mike: { inactive: menuIcons['pet-otto/inactive'], active: menuIcons['pet-otto/active'] },
  saku: { inactive: menuIcons['pet-otto/inactive'], active: menuIcons['pet-otto/active'] },
  pepe: { inactive: menuIcons['pet-otto/inactive'], active: menuIcons['pet-otto/active'] },
};

export type MainTabName = 'index' | 'perfil' | 'resumen' | 'mascota';

/** Pestañas de la barra inferior. El nombre es el del archivo de la ruta dentro de `(tabs)`. */
export const mainTabs: { name: MainTabName; href: Href }[] = [
  { name: 'index', href: '/' },
  { name: 'perfil', href: '/perfil' },
  { name: 'resumen', href: '/resumen' },
  { name: 'mascota', href: '/mascota' },
];

/**
 * Ruta que abre el botón +. Es una pestaña más de `(tabs)`, pero sin lugar propio en la barra:
 * así la barra queda visible en Registrar (spec y Figma).
 */
export const registerHref: Href = '/registrar';
export const registerTab: { name: 'registrar'; href: Href } = {
  name: 'registrar',
  href: registerHref,
};

/** Medidas del componente `menu` de Figma. */
const MENU = { height: 68, optionsTop: 4, optionsHeight: 56, sidePadding: 10 };
const TAB = { width: 56, iconSize: 32 };
/** El + mide 84 (el círculo visible, 68) y sobresale por arriba de la barra. */
const ADD_SIZE = 84;

/**
 * Barra inferior (componente `menu` de Figma): Inicio · Perfil · + · Resumen · mascota. Va
 * dentro de `<Tabs>` de `expo-router/ui`; cada pestaña es un `TabTrigger` que sabe si está
 * activa.
 */
export function MainMenu() {
  const insets = useSafeAreaInsets();
  const { themeName, mascotName } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      className="border-border-primary bg-background-surface"
      style={[styles.bar, { paddingBottom: insets.bottom }]}
    >
      <View style={styles.options}>
        <TabTrigger name="index" asChild>
          <MenuTab
            label="Inicio"
            icons={{ inactive: menuIcons['home/inactive'], active: menuIcons['home/active'] }}
          />
        </TabTrigger>
        <TabTrigger name="perfil" asChild>
          <MenuTab
            label="Perfil"
            icons={{
              inactive: menuIcons['profile/inactive'],
              active: menuIcons['profile/active'],
            }}
          />
        </TabTrigger>
        <TabTrigger name={registerTab.name} asChild>
          <AddButton />
        </TabTrigger>
        <TabTrigger name="resumen" asChild>
          <MenuTab
            label="Resumen"
            icons={{
              inactive: menuIcons['summary/inactive'],
              active: menuIcons['summary/active'],
            }}
          />
        </TabTrigger>
        <TabTrigger name="mascota" asChild>
          <MenuTab label={mascotName} icons={petTabIcons[themeName]} />
        </TabTrigger>
      </View>
    </View>
  );
}

/** El + (abre Registrar). Figma no le da estado activo: se ve igual estando en Registrar. */
function AddButton({ isFocused: _isFocused, ...props }: Omit<TabTriggerSlotProps, 'ref'>) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel="Registrar movimiento"
      style={styles.add}
    >
      <IconView
        icon={menuIcons.add}
        size={ADD_SIZE}
        colors={{
          fill: colors['background/accent'],
          plus: colors['background/surface'],
          border: colors['border/primary'],
        }}
      />
    </Pressable>
  );
}

// Sin `ref`: el de `TabTrigger` es de un `View` y `Pressable` no lo acepta tal cual; no se usa.
type MenuTabProps = Omit<TabTriggerSlotProps, 'ref'> & { label: string; icons: TabIcons };

/** Una pestaña: ícono relleno en `background/accent` cuando está activa, de línea si no. */
function MenuTab({ label, icons, isFocused = false, ...props }: MenuTabProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={styles.tab}
    >
      <IconView
        icon={isFocused ? icons.active : icons.inactive}
        size={TAB.iconSize}
        colors={{ color: isFocused ? colors['background/accent'] : colors['icon/primary'] }}
      />
      <Text
        variant="tags"
        numberOfLines={1}
        className={isFocused ? 'text-text-primary' : 'text-text-secondary'}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: stroke.fine,
    borderLeftWidth: stroke.fine,
    borderRightWidth: stroke.fine,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    minHeight: MENU.height,
  },
  options: {
    height: MENU.optionsHeight,
    marginTop: MENU.optionsTop,
    marginBottom: MENU.height - MENU.optionsTop - MENU.optionsHeight - stroke.fine,
    paddingHorizontal: MENU.sidePadding,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  tab: { width: TAB.width, alignItems: 'center', gap: 4 },
  add: { width: ADD_SIZE, height: ADD_SIZE },
});
