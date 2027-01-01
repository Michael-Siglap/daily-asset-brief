export interface QuoteData {
  symbol: string;
  name: string;
  currency: string; // as quoted by Yahoo, e.g. "USD" or "GBp" (pence)
  price: number | null;
  change: number | null;
  changePercent: number | null;
  volume: number | null;
  marketCap: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  category: string;
}

export interface Mover {
  symbol: string;
  name: string;
  currency: string;
  price: number | null;
  changePercent: number | null;
}

export interface FundamentalsData {
  symbol: string;
  currency: string; // per-share figures
  financialCurrency: string; // balance sheet totals
  dividendRate: number | null;
  dividendYield: number | null;
  exDividendDate: string | null;
  payoutRatio: number | null;
  peRatio: number | null;
  pbRatio: number | null;
  currentRatio: number | null; // current assets / current liabilities
  debtToEquity: number | null; // percent
  epsTrailing: number | null;
  revenueGrowth: number | null;
  profitMargins: number | null;
  totalCash: number | null;
  totalDebt: number | null;
  freeCashflow: number | null;
  returnOnEquity: number | null;
  sector: string | null;
  industry: string | null;
  description: string | null;
}

export interface NewsItem {
  title: string;
  publisher: string;
  link: string;
  publishedAt: string;
  relatedSymbols: string[];
  thumbnail?: string;
}

export interface PortfolioHolding {
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number; // USD
  purchaseDate?: string;
  category: string;
}

/** All amounts are in USD. */
export interface HoldingWithValue extends PortfolioHolding {
  currentPrice: number | null;
  currentValue: number | null;
  costBasis: number;
  pnl: number | null;
  pnlPercent: number | null;
  dayChange: number | null;
  changePercent: number | null;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  category: string;
  addedAt: string;
}

export interface AppSettings {
  theme: "dark" | "light" | "system";
  autoRefreshInterval: 0 | 30000 | 60000 | 300000;
  currency: "USD" | "EUR" | "GBP" | "JPY";
}

export interface HistoricalBar {
  time: number; // seconds, shifted to exchange-local time for the chart axis
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PriceHistory {
  currency: string;
  bars: HistoricalBar[];
}

export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string;
  quoteType: string;
}
