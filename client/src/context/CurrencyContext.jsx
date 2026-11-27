import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export const CURRENCIES = [
  { code: 'NGN', symbol: '₦', pdfSymbol: 'NGN ', name: 'Nigerian Naira', locale: 'en-NG' },
  { code: 'USD', symbol: '$', pdfSymbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'GBP', symbol: '£', pdfSymbol: 'GBP ', name: 'British Pound', locale: 'en-GB' },
  { code: 'EUR', symbol: '€', pdfSymbol: 'EUR ', name: 'Euro', locale: 'en-IE' },
  { code: 'CAD', symbol: 'CA$', pdfSymbol: 'CA$', name: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'GHS', symbol: '₵', pdfSymbol: 'GHS ', name: 'Ghanaian Cedi', locale: 'en-GH' },
  { code: 'KES', symbol: 'KSh ', pdfSymbol: 'KES ', name: 'Kenyan Shilling', locale: 'en-KE' },
  { code: 'ZAR', symbol: 'R', pdfSymbol: 'ZAR ', name: 'South African Rand', locale: 'en-ZA' },
];

const CURRENCY_MAP = new Map(CURRENCIES.map((c) => [c.code, c]));

const DEFAULT_RATES = {
  USD: 1,
  NGN: 1600,
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.38,
  GHS: 15.8,
  KES: 129,
  ZAR: 18.1,
};

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const { business, setBusiness } = useAuth();
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [ratesSource, setRatesSource] = useState('baseline');
  const [displayCurrency, setDisplayCurrency] = useState('NGN');

  useEffect(() => {
    api
      .get('/rates')
      .then((res) => {
        if (res.data?.rates) {
          setRates({ ...DEFAULT_RATES, ...res.data.rates });
          setRatesSource(res.data.source || 'baseline');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (business?.currency && CURRENCY_MAP.has(business.currency)) {
      setDisplayCurrency(business.currency);
    }
  }, [business?.id, business?.currency]);

  const baseCurrency = business?.currency && CURRENCY_MAP.has(business.currency)
    ? business.currency
    : 'USD';

  const currencyMeta = useMemo(
    () => CURRENCY_MAP.get(displayCurrency) || CURRENCIES[0],
    [displayCurrency]
  );

  const baseMeta = useMemo(
    () => CURRENCY_MAP.get(baseCurrency) || CURRENCIES[1],
    [baseCurrency]
  );

  const convertAmount = useCallback(
    (amount, fromCode = baseCurrency, toCode = displayCurrency) => {
      const numeric = Number(amount || 0);
      if (!Number.isFinite(numeric)) return 0;
      if (fromCode === toCode) return numeric;
      const fromRate = rates[fromCode] || 1;
      const toRate = rates[toCode] || 1;
      return (numeric / fromRate) * toRate;
    },
    [rates, baseCurrency, displayCurrency]
  );

  const formatMoney = useCallback(
    (amount, { fromCode = baseCurrency, toCode = displayCurrency, decimals = 2 } = {}) => {
      const converted = convertAmount(amount, fromCode, toCode);
      const meta = CURRENCY_MAP.get(toCode) || CURRENCIES[0];
      const absFormatted = Math.abs(converted).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
      return `${converted < 0 ? '-' : ''}${meta.symbol}${absFormatted}`;
    },
    [convertAmount, baseCurrency, displayCurrency]
  );

  const formatAxisTick = useCallback(
    (amount, fromCode = baseCurrency) => {
      const converted = convertAmount(amount, fromCode, displayCurrency);
      const meta = CURRENCY_MAP.get(displayCurrency) || CURRENCIES[0];
      const abs = Math.abs(converted);
      if (abs >= 1_000_000) return `${meta.symbol}${(converted / 1_000_000).toFixed(1)}M`;
      if (abs >= 1_000) return `${meta.symbol}${(converted / 1_000).toFixed(0)}k`;
      return `${meta.symbol}${Math.round(converted)}`;
    },
    [convertAmount, baseCurrency, displayCurrency]
  );

  const saveWorkspaceCurrency = useCallback(
    async (code) => {
      const res = await api.patch('/business/currency', { currency: code });
      if (res.data?.business) {
        setBusiness(res.data.business);
      }
      setDisplayCurrency(code);
      return res.data;
    },
    [setBusiness]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currencies: CURRENCIES,
        currencyMap: CURRENCY_MAP,
        rates,
        ratesSource,
        baseCurrency,
        baseMeta,
        displayCurrency,
        setDisplayCurrency,
        currencyMeta,
        convertAmount,
        formatMoney,
        formatAxisTick,
        saveWorkspaceCurrency,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
}
