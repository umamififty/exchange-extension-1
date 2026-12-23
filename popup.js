document.addEventListener('DOMContentLoaded', () => {
    const amountInput = document.getElementById('amount');
    const fromCurrencySelect = document.getElementById('fromCurrency');
    const toCurrencySelect = document.getElementById('toCurrency');
    const swapButton = document.getElementById('swapCurrencies');
    const resultValue = document.getElementById('resultValue');
    const tickerBase = document.getElementById('tickerBase');
    const tickerConverted = document.getElementById('tickerConverted');
    const fromCodeLabel = document.getElementById('fromCodeLabel');
    const toCodeLabel = document.getElementById('toCodeLabel');
    const statusLine = document.getElementById('statusLine');
    const fromQuickCurrencies = document.getElementById('fromQuickCurrencies');
    const toQuickCurrencies = document.getElementById('toQuickCurrencies');

    const {
        parseAmount,
        convertAmount,
        formatAmount,
        toInputAmount,
        buildCurrencyCatalog,
    } = window.CurrencyConverter;

    let currencyCatalog = {};
    let exchangeRates = {};

    const QUICK_CURRENCIES = ['USD', 'GBP', 'JPY', 'CNY', 'SGD', 'IDR'];

    const FLAG_FILES = {
        USD: 'usd', EUR: 'eur', GBP: 'gbp', CNY: 'cny', JPY: 'jpy', KRW: 'krw',
        CAD: 'cad', AUD: 'aud', HKD: 'hkd', INR: 'inr', SGD: 'sgd', MYR: 'myr',
        THB: 'thb', IDR: 'idr', VND: 'vnd', PHP: 'php', TWD: 'ntd', CHF: 'chf',
        NZD: 'nzd', BRL: 'brl', RUB: 'rub', TRY: 'try', ZAR: 'zar', NOK: 'nok',
        SEK: 'sek',
    };

    function getFlagEmoji(countryCode) {
        const currencyToCountryCode = {
            USD: 'us', EUR: 'eu', GBP: 'gb', CNY: 'cn', KRW: 'kr', CAD: 'ca',
            AUD: 'au', HKD: 'hk', INR: 'in', SGD: 'sg', MYR: 'my', THB: 'th',
            IDR: 'id', VND: 'vn', PHP: 'ph', TWD: 'tw', CHF: 'ch', NZD: 'nz',
            BRL: 'br', RUB: 'ru', TRY: 'tr', ZAR: 'za', JPY: 'jp',
            NOK: 'no', SEK: 'se',
        };
        const cc = currencyToCountryCode[countryCode];
        if (!cc) return '';
        const codePoints = cc.toUpperCase().split('').map((char) => 127397 + char.charCodeAt());
        return String.fromCodePoint(...codePoints);
    }

    function setStatus(message, isError) {
        statusLine.textContent = message || '';
        statusLine.className = isError ? 'error' : '';
    }

    function renderQuickCurrencies(container, selectElement) {
        container.innerHTML = '';
        for (const code of QUICK_CURRENCIES) {
            if (!currencyCatalog[code]) continue;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'quick-currency';
            button.dataset.currency = code;
            button.textContent = `${getFlagEmoji(code)} ${code}`.trim();
            button.addEventListener('click', () => {
                selectElement.value = code;
                updateQuickCurrencyState();
                updateConversion();
                saveSettings();
            });
            container.appendChild(button);
        }
    }

    function updateQuickCurrencyState() {
        const pairs = [
            [fromQuickCurrencies, fromCurrencySelect.value],
            [toQuickCurrencies, toCurrencySelect.value],
        ];
        for (const [container, selected] of pairs) {
            container.querySelectorAll('.quick-currency').forEach((button) => {
                button.classList.toggle('active', button.dataset.currency === selected);
            });
        }
    }

    function populateSelect(selectElement) {
        selectElement.innerHTML = '';
        const codes = Object.keys(currencyCatalog).sort();
        for (const code of codes) {
            const option = document.createElement('option');
            option.value = code;
            const flag = getFlagEmoji(code);
            option.textContent = `${code} (${currencyCatalog[code]}) ${flag}`.trim();
            selectElement.appendChild(option);
        }
    }

    function flagBackground(code, direction) {
        const file = FLAG_FILES[code];
        if (!file) {
            return 'none';
        }
        const flagUrl = chrome.runtime.getURL(`flags/${file}.svg`);
        const fade = direction === 'left'
            ? 'linear-gradient(to left, var(--surface-color) 0%, transparent 80%)'
            : 'linear-gradient(to right, var(--surface-color) 0%, transparent 80%)';
        return `${fade}, url('${flagUrl}')`;
    }

    function updateTicker() {
        const fromCode = fromCurrencySelect.value;
        const toCode = toCurrencySelect.value;
        tickerBase.style.backgroundImage = flagBackground(fromCode, 'left');
        tickerConverted.style.backgroundImage = flagBackground(toCode, 'right');
        fromCodeLabel.textContent = fromCode;
        toCodeLabel.textContent = toCode;
    }

    function updateConversion() {
        const amount = parseAmount(amountInput.value);
        const fromCode = fromCurrencySelect.value;
        const toCode = toCurrencySelect.value;
        const symbol = currencyCatalog[toCode] || toCode;

        updateTicker();
        updateQuickCurrencyState();

        if (!Number.isFinite(amount)) {
            resultValue.textContent = '—';
            fitTickerText();
            return;
        }

        const converted = convertAmount(amount, fromCode, toCode, exchangeRates);
        if (converted == null) {
            resultValue.textContent = '—';
            fitTickerText();
            setStatus('Exchange rates are unavailable for this pair.', true);
            return;
        }

        resultValue.textContent = `${symbol}${formatAmount(converted, toCode)}`;
        fitTickerText();
        if (statusLine.classList.contains('error')) {
            setStatus('');
        }
    }

    function fitTickerText() {
        const resultLength = resultValue.textContent.length;
        resultValue.style.fontSize = resultLength > 12 ? '14px' : resultLength > 9 ? '17px' : '22px';
        const amountLength = amountInput.value.length;
        amountInput.style.fontSize = amountLength > 10 ? '16px' : amountLength > 7 ? '18px' : '22px';
    }

    function saveSettings() {
        chrome.storage.sync.set({
            fromCurrency: fromCurrencySelect.value,
            toCurrency: toCurrencySelect.value,
            amount: amountInput.value,
        });
    }

    async function loadRates() {
        try {
            const response = await fetch('https://open.er-api.com/v6/latest/USD');
            const data = await response.json();
            if (!data || !data.rates) {
                throw new Error('Invalid rate payload');
            }
            exchangeRates = data.rates;
            await chrome.storage.local.set({
                exchangeRates,
                rateTimestamp: Date.now(),
            });
            setStatus('');
        } catch (error) {
            console.error('Error fetching exchange rates:', error);
            const cached = await chrome.storage.local.get(['exchangeRates', 'rateTimestamp']);
            if (cached.exchangeRates) {
                exchangeRates = cached.exchangeRates;
                const when = cached.rateTimestamp
                    ? new Date(cached.rateTimestamp).toLocaleString()
                    : 'an earlier session';
                setStatus(`Using cached rates from ${when}.`);
            } else {
                setStatus('Could not load exchange rates.', true);
            }
        }
    }

    async function init() {
        try {
            const response = await fetch(chrome.runtime.getURL('currencySymbols.json'));
            const symbols = await response.json();
            currencyCatalog = buildCurrencyCatalog(symbols);
        } catch (error) {
            console.error('Error loading currency symbols:', error);
            setStatus('Could not load the currency list.', true);
            return;
        }

        populateSelect(fromCurrencySelect);
        populateSelect(toCurrencySelect);
        renderQuickCurrencies(fromQuickCurrencies, fromCurrencySelect);
        renderQuickCurrencies(toQuickCurrencies, toCurrencySelect);

        const saved = await chrome.storage.sync.get(['fromCurrency', 'toCurrency', 'amount']);
        fromCurrencySelect.value = saved.fromCurrency && currencyCatalog[saved.fromCurrency]
            ? saved.fromCurrency
            : 'USD';
        toCurrencySelect.value = saved.toCurrency && currencyCatalog[saved.toCurrency]
            ? saved.toCurrency
            : 'JPY';
        amountInput.value = saved.amount != null && saved.amount !== '' ? saved.amount : '1';

        await loadRates();
        updateConversion();
        amountInput.focus();
        amountInput.select();
    }

    amountInput.addEventListener('input', () => {
        updateConversion();
        saveSettings();
    });

    fromCurrencySelect.addEventListener('change', () => {
        updateConversion();
        saveSettings();
    });

    toCurrencySelect.addEventListener('change', () => {
        updateConversion();
        saveSettings();
    });

    swapButton.addEventListener('click', () => {
        const previousFrom = fromCurrencySelect.value;
        fromCurrencySelect.value = toCurrencySelect.value;
        toCurrencySelect.value = previousFrom;

        const converted = convertAmount(
            parseAmount(amountInput.value),
            toCurrencySelect.value,
            fromCurrencySelect.value,
            exchangeRates
        );
        if (converted != null) {
            amountInput.value = toInputAmount(converted, fromCurrencySelect.value);
        }

        updateConversion();
        saveSettings();
    });

    init();
});
