const { test, expect, chromium } = require('playwright/test');
const path = require('path');

const extensionPath = path.join(__dirname, '..');

const MOCK_RATES = {
  result: 'success',
  rates: { USD: 1, JPY: 150.0, EUR: 0.92, GBP: 0.78, SGD: 1.35 },
};

test.describe('Currency Converter popup', () => {
  let browserContext;
  let extensionId;

  test.beforeAll(async () => {
    browserContext = await chromium.launchPersistentContext('', {
      headless: false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    const backgroundPage = browserContext.serviceWorkers().length
      ? browserContext.serviceWorkers()[0]
      : await browserContext.waitForEvent('serviceworker');
    extensionId = backgroundPage.url().split('/')[2];
  });

  test.beforeEach(async () => {
    const backgroundPage = browserContext.serviceWorkers()[0];
    await backgroundPage.evaluate(async () => {
      await chrome.storage.sync.clear();
      await chrome.storage.sync.set({
        fromCurrency: 'USD',
        toCurrency: 'JPY',
        amount: '1',
      });
      await chrome.storage.local.clear();
    });

    await browserContext.route('https://open.er-api.com/v6/latest/USD', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RATES),
      });
    });
  });

  test.afterAll(async () => {
    await browserContext.close();
  });

  test('converts the entered amount instantly', async () => {
    const popupPage = await browserContext.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popupPage.locator('#fromCodeLabel')).toHaveText('USD');

    await expect(popupPage.locator('#fromCurrency')).toHaveValue('USD');
    await expect(popupPage.locator('#toCurrency')).toHaveValue('JPY');

    await popupPage.locator('#amount').fill('10');
    await expect(popupPage.locator('#resultValue')).toHaveText(/¥1,?500/);
  });

  test('updates the result when the target currency changes', async () => {
    const popupPage = await browserContext.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popupPage.locator('#fromCodeLabel')).toHaveText('USD');

    await popupPage.locator('#amount').fill('10');
    await popupPage.selectOption('#toCurrency', 'EUR');
    await expect(popupPage.locator('#resultValue')).toHaveText(/€9[.,]20/);
  });

  test('quick access chips change the selected currencies', async () => {
    const popupPage = await browserContext.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popupPage.locator('#fromCodeLabel')).toHaveText('USD');

    await popupPage.locator('#amount').fill('10');
    await popupPage.locator('#fromQuickCurrencies .quick-currency[data-currency="GBP"]').click();
    await popupPage.locator('#toQuickCurrencies .quick-currency[data-currency="SGD"]').click();

    await expect(popupPage.locator('#fromCurrency')).toHaveValue('GBP');
    await expect(popupPage.locator('#toCurrency')).toHaveValue('SGD');
    await expect(popupPage.locator('#fromQuickCurrencies .quick-currency[data-currency="GBP"]')).toHaveClass(/active/);
    await expect(popupPage.locator('#toQuickCurrencies .quick-currency[data-currency="SGD"]')).toHaveClass(/active/);
    await expect(popupPage.locator('#fromQuickCurrencies .quick-currency')).toHaveCount(6);
    await expect(popupPage.locator('#toQuickCurrencies .quick-currency')).toHaveCount(6);
    await expect(popupPage.locator('#resultValue')).toHaveText(/S\$/);
  });

  test('swaps currencies', async () => {
    const popupPage = await browserContext.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popupPage.locator('#fromCodeLabel')).toHaveText('USD');

    await popupPage.locator('#amount').fill('10');
    await popupPage.locator('#swapCurrencies').click();

    await expect(popupPage.locator('#fromCurrency')).toHaveValue('JPY');
    await expect(popupPage.locator('#toCurrency')).toHaveValue('USD');
    await expect(popupPage.locator('#amount')).toHaveValue('1500');
    await expect(popupPage.locator('#resultValue')).toContainText('$');
  });
});
