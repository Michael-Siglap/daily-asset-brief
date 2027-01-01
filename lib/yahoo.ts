import YahooFinance from "yahoo-finance2";

// One shared client, so every route reuses the same Yahoo cookie and crumb.
export const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

const SYMBOL_PATTERN = /^[A-Z0-9.^=&_-]{1,25}$/;
const MAX_SYMBOLS = 200;

export function parseSymbol(raw: string | null): string | null {
  const symbol = raw?.trim().toUpperCase() ?? "";
  return SYMBOL_PATTERN.test(symbol) ? symbol : null;
}

/** Parses a comma-separated list. Returns null if any symbol is malformed or there are too many. */
export function parseSymbols(raw: string): string[] | null {
  const parts = raw.split(",").filter((s) => s.trim());
  const symbols = parts.map(parseSymbol);
  if (symbols.length > MAX_SYMBOLS || symbols.includes(null)) return null;
  return [...new Set(symbols as string[])];
}

export function cleanName(name: string | undefined): string | undefined {
  return name?.replace(/\s+/g, " ").replace(/^"|"$/g, "").trim() || undefined;
}
