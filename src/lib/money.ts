/**
 * Plata en enteros (regla 1 de CLAUDE.md): los montos se guardan y viajan en la unidad mínima
 * (centavos para ARS, cents para USD). Este módulo solo pasa de texto a centavos y de centavos
 * a texto, sin `float` en el medio.
 */

export const currencies = ['ARS', 'USD'] as const;
export type Currency = (typeof currencies)[number];

const currencySymbols: Record<Currency, string> = { ARS: '$', USD: 'US$' };

/** Mayor monto aceptado: entra en un `number` sin perder precisión. */
const MAX_CENTS = Number.MAX_SAFE_INTEGER;

/**
 * Lee un monto escrito a la argentina y lo devuelve en centavos: "1.234,56" → 123456.
 * Acepta puntos de miles (bien ubicados), coma decimal con hasta 2 decimales, espacios y el
 * símbolo `$`. Solo positivos: el signo lo pone quien llama. Devuelve `null` si no es un monto.
 */
export function parseAmount(input: string): number | null {
  const text = input.replace(/\s/g, '').replace(/^(US)?\$/i, '');
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(text);
  if (!match) return null;

  const [, integerPart = '', decimals = ''] = match;
  const digits = `${integerPart.replace(/\./g, '')}${decimals.padEnd(2, '0')}`.replace(
    /^0+(?=\d)/,
    '',
  );
  const cents = Number(digits);
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}

/** "1234567" → "1.234.567" */
function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Centavos sin símbolo, para un campo: 123456 → "1.234,56"; 100000 → "1.000". Usa el valor
 * absoluto: el signo lo muestra quien llama.
 */
export function formatAmount(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new Error(`Monto inválido: ${cents}`);
  const abs = Math.abs(cents);
  const units = groupThousands(String(Math.trunc(abs / 100)));
  const rest = abs % 100;
  return rest === 0 ? units : `${units},${String(rest).padStart(2, '0')}`;
}

/** Centavos con moneda y signo, para mostrar: −123456 ARS → "-$ 1.234,56". */
export function formatMoney(cents: number, currency: Currency): string {
  const sign = cents < 0 ? '-' : '';
  return `${sign}${currencySymbols[currency]} ${formatAmount(cents)}`;
}
