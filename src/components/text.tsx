import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { typography, type TextVariant } from '@/constants/tokens';

/**
 * Clases de cada estilo de texto de Figma. Tienen que ser literales para que Tailwind las
 * encuentre; un test verifica que coincidan con `typography` de tokens.ts.
 */
export const textVariantClassNames: Record<TextVariant, string> = {
  display: 'font-fredoka-bold text-display',
  'title-1': 'font-fredoka-bold text-title-1',
  'title-2': 'font-fredoka-semibold text-title-2',
  subtitle: 'font-rubik-semibold text-subtitle',
  body: 'font-rubik-regular text-body',
  'smaller-body': 'font-rubik-regular text-smaller-body',
  tags: 'font-rubik-medium text-tags',
  buttons: 'font-rubik-medium text-buttons',
  // Números tabulares por `style`: la clase `tabular-nums` no genera `fontVariant` en nativo.
  numbers: 'font-rubik-medium text-numbers',
  'body-links': 'font-rubik-regular text-body-links underline',
  legales: 'font-rubik-light text-legales',
};

type TextProps = NativeTextProps & {
  variant?: TextVariant;
  className?: string;
};

const tabularNumbers = { fontVariant: ['tabular-nums'] } as const;

/** Clase de color de texto con un token del tema: `text-text-link`, `text-status-negative`… */
const textColorClass = /(^|\s)text-(text|status|icon|tag|background|border|shadow)-/;

/**
 * Clases finales del texto. El color por defecto (`text/primary`) solo se agrega si
 * `className` no trae otro: si estuvieran las dos, gana la que Tailwind escribe última en el
 * CSS, no la que se pasó.
 */
export function textClassNames(variant: TextVariant, className?: string): string {
  const color = className && textColorClass.test(className) ? undefined : 'text-text-primary';
  return [color, textVariantClassNames[variant], className].filter(Boolean).join(' ');
}

/** Texto con los estilos de Figma. Color por defecto: `text/primary`. */
export function Text({ variant = 'body', className, style, ...props }: TextProps) {
  const classes = textClassNames(variant, className);
  const usesTabularNumbers = 'tabularNumbers' in typography[variant];
  return (
    <NativeText
      className={classes}
      style={usesTabularNumbers ? [tabularNumbers, style] : style}
      {...props}
    />
  );
}
