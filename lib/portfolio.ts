import { convert, type Rates } from "@/lib/currency";
import type {
  HoldingWithValue,
  PortfolioHolding,
  QuoteData,
  WatchlistItem,
} from "@/lib/types";

/** Prices each holding in USD, the currency purchase prices are entered in. */
export function valueHoldings(
  holdings: PortfolioHolding[],
  quotes: QuoteData[],
  rates: Rates | undefined,
): HoldingWithValue[] {
  const bySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  return holdings.map((h) => {
    const quote = bySymbol.get(h.symbol);
    const toUsd = (amount: number | null | undefined) =>
      amount == null
        ? null
        : convert(amount, quote?.currency ?? "USD", "USD", rates);

    const currentPrice = toUsd(quote?.price);
    const change = toUsd(quote?.change);
    const costBasis = h.purchasePrice * h.quantity;
    const currentValue = currentPrice != null ? currentPrice * h.quantity : null;
    const pnl = currentValue != null ? currentValue - costBasis : null;
    return {
      ...h,
      currentPrice,
      currentValue,
      costBasis,
      pnl,
      pnlPercent: pnl != null && costBasis > 0 ? (pnl / costBasis) * 100 : null,
      dayChange: change != null ? change * h.quantity : null,
      changePercent: quote?.changePercent ?? null,
    };
  });
}

/** Holdings without a price count at cost, so a missing quote doesn't look like a loss. */
export function summarizeHoldings(items: HoldingWithValue[]) {
  const totalValue = items.reduce((s, h) => s + (h.currentValue ?? h.costBasis), 0);
  const totalCost = items.reduce((s, h) => s + h.costBasis, 0);
  const totalPnl = totalValue - totalCost;
  const dayChange = items.reduce((s, h) => s + (h.dayChange ?? 0), 0);
  const previousValue = totalValue - dayChange;
  return {
    totalValue,
    totalCost,
    totalPnl,
    totalPnlPct: totalCost > 0 ? (totalPnl / totalCost) * 100 : null,
    dayChange,
    dayChangePct: previousValue > 0 ? (dayChange / previousValue) * 100 : null,
  };
}

/** Adds to an existing position at the weighted average cost. */
export function mergeHolding(
  existing: PortfolioHolding,
  added: PortfolioHolding,
): PortfolioHolding {
  const quantity = existing.quantity + added.quantity;
  const cost =
    existing.quantity * existing.purchasePrice +
    added.quantity * added.purchasePrice;
  return {
    ...existing,
    quantity,
    purchasePrice: cost / quantity,
    purchaseDate: existing.purchaseDate ?? added.purchaseDate,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isAmount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export function parseHoldings(raw: unknown): PortfolioHolding[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((h) =>
    isRecord(h) && isText(h.symbol) && isAmount(h.quantity) && h.quantity > 0 && isAmount(h.purchasePrice)
      ? [{
          symbol: h.symbol,
          name: isText(h.name) ? h.name : h.symbol,
          quantity: h.quantity,
          purchasePrice: h.purchasePrice,
          purchaseDate: isText(h.purchaseDate) ? h.purchaseDate : undefined,
          category: isText(h.category) ? h.category : "stock",
        }]
      : [],
  );
}

export function parseWatchlist(raw: unknown): WatchlistItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((w) =>
    isRecord(w) && isText(w.symbol)
      ? [{
          symbol: w.symbol,
          name: isText(w.name) ? w.name : w.symbol,
          category: isText(w.category) ? w.category : "stock",
          addedAt: isText(w.addedAt) ? w.addedAt : new Date(0).toISOString(),
        }]
      : [],
  );
}

export interface Backup {
  holdings: PortfolioHolding[];
  watchlist: WatchlistItem[];
}

export function serializeBackup({ holdings, watchlist }: Backup): string {
  return JSON.stringify(
    { app: "daily-asset-brief", version: 1, exportedAt: new Date().toISOString(), holdings, watchlist },
    null,
    2,
  );
}

/** Returns null unless every entry is valid, so a damaged file can't silently drop holdings. */
export function parseBackup(text: string): Backup | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw) || !Array.isArray(raw.holdings) || !Array.isArray(raw.watchlist)) return null;
    const holdings = parseHoldings(raw.holdings);
    const watchlist = parseWatchlist(raw.watchlist);
    const complete =
      holdings.length === raw.holdings.length && watchlist.length === raw.watchlist.length;
    return complete ? { holdings, watchlist } : null;
  } catch {
    return null;
  }
}
