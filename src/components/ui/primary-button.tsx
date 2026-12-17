import { PressableButton, type ButtonProps } from './button-frame';

/** `primary-button` de Figma: estados default, pressed y disabled. */
export function PrimaryButton(props: ButtonProps) {
  return <PressableButton variant="primary" {...props} />;
}
