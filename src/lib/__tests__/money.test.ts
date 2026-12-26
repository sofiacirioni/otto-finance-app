import { formatAmount, formatMoney, parseAmount } from '../money';

describe('parseAmount', () => {
  it.each([
    ['1234', 123400],
    ['1.234', 123400],
    ['1.234,56', 123456],
    ['1234,5', 123450],
    ['0,01', 1],
    ['0', 0],
    ['$ 1.000.000', 100000000],
    ['US$ 50', 5000],
    [' 12 ', 1200],
  ])('lee "%s" como %i centavos', (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(['', 'abc', '-100', '1,234', '1.23', '12.34,5', '1234.56', '1,2,3', '1e5'])(
    'rechaza "%s"',
    (input) => {
      expect(parseAmount(input)).toBeNull();
    },
  );

  it('rechaza montos que no entran en un entero seguro', () => {
    expect(parseAmount('999999999999999999')).toBeNull();
  });
});

describe('formatAmount', () => {
  it.each([
    [123456, '1.234,56'],
    [100000, '1.000'],
    [5, '0,05'],
    [0, '0'],
    [-123456, '1.234,56'],
  ])('%i → "%s"', (cents, text) => {
    expect(formatAmount(cents)).toBe(text);
  });

  it('lo que formatea se vuelve a leer igual', () => {
    for (const cents of [1, 99, 100, 123456, 18999293900]) {
      expect(parseAmount(formatAmount(cents))).toBe(cents);
    }
  });
});

describe('formatMoney', () => {
  it('pone símbolo y signo', () => {
    expect(formatMoney(123456, 'ARS')).toBe('$ 1.234,56');
    expect(formatMoney(-3000000, 'ARS')).toBe('-$ 30.000');
    expect(formatMoney(5000, 'USD')).toBe('US$ 50');
  });
});
