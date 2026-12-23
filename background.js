chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.set({
    fromCurrency: 'USD',
    toCurrency: 'JPY',
    amount: '1',
  });

  fetchExchangeRates();
});

async function fetchExchangeRates() {
  try {
    const response = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await response.json();
    if (!data || !data.rates) {
      throw new Error('Invalid rate payload');
    }

    await chrome.storage.local.set({
      exchangeRates: data.rates,
      rateTimestamp: Date.now(),
    });
  } catch (error) {
    console.error('Error fetching exchange rates:', error);
  }
}
