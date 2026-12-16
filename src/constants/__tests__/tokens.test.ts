import {
  cssColorVar,
  themeCssVariables,
  themeDependentColorNames,
  themeNames,
  themes,
} from '../tokens';

describe('tokens', () => {
  it('los cuatro temas tienen exactamente los mismos tokens', () => {
    const ottoKeys = Object.keys(themes.otto).sort();
    for (const name of themeNames) {
      expect(Object.keys(themes[name]).sort()).toEqual(ottoKeys);
    }
  });

  it('todos los colores son hex de 6 u 8 dígitos', () => {
    for (const name of themeNames) {
      for (const value of Object.values(themes[name])) {
        expect(value).toMatch(/^#([0-9a-f]{6}|[0-9a-f]{8})$/);
      }
    }
  });

  it('shadow/primary sigue a background/primary, como el alias de Figma', () => {
    for (const name of themeNames) {
      expect(themes[name]['shadow/primary']).toBe(themes[name]['background/primary']);
    }
  });

  it('status y tag no dependen del tema', () => {
    const fixed = Object.keys(themes.otto).filter(
      (key) => key.startsWith('status/') || key.startsWith('tag/'),
    );
    expect(fixed.length).toBeGreaterThan(0);
    for (const key of fixed) expect(themeDependentColorNames).not.toContain(key);
  });

  it('detecta los 10 colores que cambian según el tema', () => {
    expect([...themeDependentColorNames].sort()).toEqual(
      [
        'background/accent',
        'background/primary',
        'background/primary-disabled',
        'background/primary-pressed',
        'border/disabled',
        'border/textarea-active',
        'shadow/primary',
        'text/disabled',
        'text/link',
        'text/link-subtle',
      ].sort(),
    );
  });

  it('arma las variables CSS con el nombre de Figma', () => {
    expect(cssColorVar('text/primary')).toBe('--color-text-primary');
    expect(themeCssVariables('pepe')['--color-background-primary']).toBe('#bbe8ea');
  });
});
