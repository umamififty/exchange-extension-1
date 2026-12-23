const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'IDR']);

function parseAmount(value) {
  if (value == null) return NaN;
  const cleaned = String(value).trim().replace(/,/g, '');
  if (cleaned === '' || cleaned === '.' || cleaned === '-' || cleaned === '-.') return NaN;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : NaN;
}

function getFractionDigits(currencyCode) {
  return ZERO_DECIMAL_CURRENCIES.has(currencyCode) ? 0 : 2;
}

function convertAmount(amount, fromCode, toCode, rates) {
  if (!Number.isFinite(amount) || !rates) return null;
  const fromRate = rates[fromCode];
  const toRate = rates[toCode];
  if (!fromRate || !toRate) return null;
  return (amount / fromRate) * toRate;
}

function formatAmount(amount, currencyCode) {
  if (!Number.isFinite(amount)) return '';
  const digits = getFractionDigits(currencyCode);
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function toInputAmount(amount, currencyCode) {
  if (!Number.isFinite(amount)) return '';
  return amount.toFixed(getFractionDigits(currencyCode));
}

function formatRate(fromCode, toCode, rates) {
  const converted = convertAmount(1, fromCode, toCode, rates);
  if (converted == null) return '';
  const digits = converted >= 100 ? 2 : converted >= 1 ? 4 : 6;
  return `1 ${fromCode} = ${converted.toLocaleString(undefined, {
    maximumFractionDigits: digits,
  })} ${toCode}`;
}

function buildCurrencyCatalog(symbols) {
  const catalog = {};
  for (const [symbol, code] of Object.entries(symbols || {})) {
    if (!catalog[code]) {
      catalog[code] = String(symbol).trim();
    }
  }
  catalog.JPY = '¥';
  return catalog;
}

const converterApi = {
  parseAmount,
  getFractionDigits,
  convertAmount,
  formatAmount,
  toInputAmount,
  formatRate,
  buildCurrencyCatalog,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = converterApi;
}

if (typeof window !== 'undefined') {
  window.CurrencyConverter = converterApi;
}
