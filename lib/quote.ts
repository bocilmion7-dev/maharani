import {roomPrice} from './pricing';

export type QuoteResult = {
  total: number;
  dpPercent: number;
  dpAmount: number;
  fullAmount: number;
};

export function buildQuote(start: Date, minutes: number, rate: number, weekendRate: number | null, dpPercent: number, promoPercent: number | null): QuoteResult {
  let total = roomPrice(start, minutes, rate, weekendRate);
  if (promoPercent !== null) {
    if (!Number.isInteger(promoPercent) || promoPercent < 1 || promoPercent > 100) throw Error('Promo tidak valid');
    total = Math.max(1, Math.ceil(total * (100 - promoPercent) / 100));
  }
  const dp = Math.min(100, Math.max(1, Math.round(dpPercent)));
  const dpAmount = Math.ceil(total * dp / 100);
  return {total, dpPercent: dp, dpAmount, fullAmount: total};
}
