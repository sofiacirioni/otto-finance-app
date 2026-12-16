const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

// Variables CSS que cambian según el tema: Metro no las inlinea para que ThemeProvider pueda
// reemplazarlas en tiempo de ejecución. Tienen que coincidir con `themeDependentColorNames`
// de src/constants/tokens.ts (lo verifica src/constants/__tests__/global-css.test.ts).
const themeVariables = [
  '--color-background-primary',
  '--color-background-primary-pressed',
  '--color-background-primary-disabled',
  '--color-background-accent',
  '--color-text-disabled',
  '--color-text-link',
  '--color-text-link-subtle',
  '--color-border-disabled',
  '--color-border-textarea-active',
  '--color-shadow-primary',
];

module.exports = withNativewind(getDefaultConfig(__dirname), {
  inlineVariables: { exclude: themeVariables },
});
