export const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'GHS', 'KES', 'ZAR'];

export const DEFAULT_RATES_FROM_USD = {
  USD: 1,
  NGN: 1600,
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.38,
  GHS: 15.8,
  KES: 129,
  ZAR: 18.1,
};

let cachedRates = { ...DEFAULT_RATES_FROM_USD };
let lastFetchedAt = 0;
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

export async function getExchangeRates() {
  const now = Date.now();
  if (now - lastFetchedAt < SIX_HOURS_MS) {
    return { rates: cachedRates, source: lastFetchedAt === 0 ? 'baseline' : 'live' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      if (json?.rates) {
        const next = { ...DEFAULT_RATES_FROM_USD };
        for (const code of SUPPORTED_CURRENCIES) {
          if (typeof json.rates[code] === 'number' && json.rates[code] > 0) {
            next[code] = json.rates[code];
          }
        }
        cachedRates = next;
        lastFetchedAt = now;
        return { rates: cachedRates, source: 'live' };
      }
    }
  } catch {
    // Offline or restricted outbound network: use reliable baseline rates
  }

  lastFetchedAt = now;
  return { rates: cachedRates, source: 'baseline' };
}
