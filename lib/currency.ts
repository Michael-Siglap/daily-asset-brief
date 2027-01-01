/** Units of each currency per 1 USD. */
export type Rates = Record<string, number>;

// Yahoo quotes some exchanges in hundredths of the main currency (e.g. London in pence).
const MINOR_UNITS: Record<string, string> = {
  GBp: "GBP",
  GBX: "GBP",
  ZAc: "ZAR",
  ILA: "ILS",
};

/** Rewrites an amount in a minor unit (pence) as its main currency (pounds). */
export function toMajorUnit(amount: number, currency: string) {
  const major = MINOR_UNITS[currency];
  return major
    ? { amount: amount / 100, currency: major }
    : { amount, currency };
}

/** Returns null when a rate is missing, so callers never show an amount under the wrong currency. */
export function convert(
  amount: number,
  from: string,
  to: string,
  rates: Rates | undefined,
): number | null {
  const source = toMajorUnit(amount, from);
  if (source.currency === to) return source.amount;
  const fromRate = source.currency === "USD" ? 1 : rates?.[source.currency];
  const toRate = to === "USD" ? 1 : rates?.[to];
  if (!fromRate || !toRate) return null;
  return (source.amount / fromRate) * toRate;
}
