import { PressableButton, type ButtonProps } from './button-frame';

/** `secondary-button` de Figma: sin fondo salvo al presionarlo. */
export function SecondaryButton(props: ButtonProps) {
  return <PressableButton variant="secondary" {...props} />;
}
