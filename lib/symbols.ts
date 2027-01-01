/** The most symbols /api/quotes and /api/news accept in one request. */
export const MAX_SYMBOLS = 200;

/** News costs one Yahoo request per symbol, so only the first few are used. */
export const MAX_NEWS_SYMBOLS = 20;

const SYMBOL_PATTERN = /^[A-Z0-9.^=&_-]{1,25}$/;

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

// Saved holdings can contain anything a user once typed as a ticker. The API rejects a
// request with a malformed symbol, so leave those out rather than lose every other price.
const wellFormed = (symbols: string[]) => symbols.filter((s) => parseSymbol(s) !== null);

const withSymbols = (path: string, symbols: string[]) =>
  `${path}?${new URLSearchParams({ symbols: symbols.join(",") })}`;

/** Splits the symbols over as many requests as the API's limit needs. */
export function quoteUrls(symbols: string[]): string[] {
  const valid = wellFormed(symbols);
  const urls: string[] = [];
  for (let i = 0; i < valid.length; i += MAX_SYMBOLS) {
    urls.push(withSymbols("/api/quotes", valid.slice(i, i + MAX_SYMBOLS)));
  }
  return urls;
}

/** Without symbols, the API returns broad market news. */
export function newsUrl(symbols: string[]): string {
  const valid = wellFormed(symbols).slice(0, MAX_NEWS_SYMBOLS);
  return valid.length > 0 ? withSymbols("/api/news", valid) : "/api/news";
}
