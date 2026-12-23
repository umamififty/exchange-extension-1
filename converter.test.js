const {
  parseAmount,
  convertAmount,
  formatAmount,
  toInputAmount,
  formatRate,
  buildCurrencyCatalog,
} = require('./converter');

const mockRates = { USD: 1, JPY: 150, EUR: 0.9, GBP: 0.8 };

describe('parseAmount', () => {
  test('parses a simple integer', () => {
    expect(parseAmount('123')).toBe(123);
  });

  test('parses a decimal', () => {
    expect(parseAmount('45.67')).toBe(45.67);
  });

  test('parses thousands separators', () => {
    expect(parseAmount('1,234')).toBe(1234);
    expect(parseAmount('1,000,000')).toBe(1000000);
  });

  test('returns NaN for empty or invalid input', () => {
    expect(parseAmount('')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
  });
});

describe('convertAmount', () => {
  test('converts USD to JPY', () => {
    expect(convertAmount(10, 'USD', 'JPY', mockRates)).toBe(1500);
  });

  test('converts between non-USD currencies', () => {
    expect(convertAmount(1000, 'GBP', 'USD', mockRates)).toBe(1250);
  });

  test('returns null when a rate is missing', () => {
    expect(convertAmount(10, 'USD', 'CAD', mockRates)).toBeNull();
  });
});

describe('formatAmount', () => {
  test('uses two decimals for most currencies', () => {
    expect(formatAmount(9.2, 'EUR')).toBe((9.2).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }));
  });

  test('uses zero decimals for yen', () => {
    expect(formatAmount(1500, 'JPY')).toBe((1500).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }));
  });
});

describe('toInputAmount', () => {
  test('keeps two decimals for euro amounts', () => {
    expect(toInputAmount(23.826384, 'EUR')).toBe('23.83');
  });

  test('drops decimals for yen amounts', () => {
    expect(toInputAmount(4121.82, 'JPY')).toBe('4122');
  });
});

describe('formatRate', () => {
  test('describes the unit rate', () => {
    expect(formatRate('USD', 'JPY', mockRates)).toContain('1 USD =');
    expect(formatRate('USD', 'JPY', mockRates)).toContain('JPY');
  });
});

describe('buildCurrencyCatalog', () => {
  test('keeps the existing currency list and adds JPY', () => {
    const catalog = buildCurrencyCatalog({
      $: 'USD',
      '¥': 'CNY',
      kr: 'NOK',
      'kr ': 'SEK',
    });

    expect(catalog.USD).toBe('$');
    expect(catalog.CNY).toBe('¥');
    expect(catalog.JPY).toBe('¥');
    expect(catalog.NOK).toBe('kr');
    expect(catalog.SEK).toBe('kr');
  });
});
