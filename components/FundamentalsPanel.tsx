"use client";
import PriceChart from "@/components/PriceChart";
import { usePortfolio } from "@/context/PortfolioContext";
import { useToast } from "@/context/ToastContext";
import { useEscape } from "@/hooks/useClient";
import { useFundamentals, useQuotes } from "@/hooks/useMarketData";
import { useMoney } from "@/hooks/useMoney";
import { toMajorUnit } from "@/lib/currency";
import { colorForChange, formatNumber, formatPercent } from "@/lib/utils";
import { Star, X } from "lucide-react";

interface Props {
  symbol: string;
  onClose: () => void;
}

/** A titled list that leaves out missing values, and itself when nothing is left. */
function Stats({ title, rows }: { title: string; rows: [label: string, value: string | null][] }) {
  const known = rows.filter(([, value]) => value !== null);
  if (known.length === 0) return null;
  return (
    <section>
      <h3 className="text-zinc-500 text-xs uppercase tracking-wider mb-2">{title}</h3>
      {known.map(([label, value]) => (
        <div key={label} className="flex justify-between py-2 border-b border-zinc-800/60 last:border-0">
          <span className="text-zinc-400 text-sm">{label}</span>
          <span className="text-white text-sm font-mono font-medium">{value}</span>
        </div>
      ))}
    </section>
  );
}

const number = (value: number | null) => (value != null ? formatNumber(value) : null);
const percent = (value: number | null) => (value != null ? `${formatNumber(value)}%` : null);

export default function FundamentalsPanel({ symbol, onClose }: Props) {
  const { data, loading } = useFundamentals(symbol);
  const { data: quotes } = useQuotes([symbol]);
  const { watchlist, addToWatchlist, removeFromWatchlist } = usePortfolio();
  const { toast } = useToast();
  const { money, price } = useMoney();
  useEscape(onClose);

  const quote = quotes[0];
  const inWatchlist = watchlist.some((w) => w.symbol === symbol);

  function toggleWatchlist() {
    if (inWatchlist) {
      removeFromWatchlist(symbol);
      toast(`${symbol} removed from watchlist`, "info");
    } else {
      addToWatchlist({
        symbol,
        name: quote?.name ?? symbol,
        category: quote?.category ?? "stock",
        addedAt: new Date().toISOString(),
      });
      toast(`${symbol} added to watchlist`, "success");
    }
  }

  const perShare = (value: number | null | undefined) =>
    data && value != null ? money(value, data.currency) : null;
  const total = (value: number | null | undefined) =>
    data && value != null ? money(value, data.financialCurrency, true) : null;
  const range = (low: number | null, high: number | null) =>
    quote && low != null && high != null ? `${price(low, quote)} – ${price(high, quote)}` : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${quote?.name ?? symbol} details`}
        className="w-full md:max-w-2xl bg-zinc-950 border border-zinc-800/60 rounded-t-2xl md:rounded-2xl max-h-[92vh] md:max-h-[85vh] overflow-y-auto shadow-2xl animate-slide-up md:animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-800/60 px-5 py-4 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <h2 className="text-white font-bold text-lg leading-tight truncate">{quote?.name ?? symbol}</h2>
            <p className="text-zinc-400 text-xs mt-0.5 truncate">
              {[symbol, data?.sector, data?.industry].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {quote && (
              <div className="text-right mr-1">
                <p className="text-white font-bold font-mono leading-tight">{price(quote.price, quote)}</p>
                <p className={`text-xs font-mono font-semibold ${colorForChange(quote.changePercent)}`}>
                  {formatPercent(quote.changePercent)}
                </p>
              </div>
            )}
            <button
              onClick={toggleWatchlist}
              title={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
              aria-label={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
              className={`p-2 rounded-lg transition-colors ${
                inWatchlist
                  ? "text-yellow-400 bg-yellow-400/10"
                  : "text-zinc-500 hover:text-yellow-400 hover:bg-yellow-400/10"
              }`}
            >
              <Star className="w-5 h-5" fill={inWatchlist ? "currentColor" : "none"} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-5">
          <section>
            <h3 className="text-zinc-500 text-xs uppercase tracking-wider mb-3">Chart</h3>
            <PriceChart symbol={symbol} />
          </section>

          {quote && (
            <Stats
              title="Trading"
              rows={[
                ["Day Range", range(quote.dayLow, quote.dayHigh)],
                ["52-Week Range", range(quote.fiftyTwoWeekLow, quote.fiftyTwoWeekHigh)],
                ["Volume", quote.volume ? quote.volume.toLocaleString("en-US") : null],
                ["Market Cap", quote.marketCap ? money(quote.marketCap, toMajorUnit(0, quote.currency).currency, true) : null],
              ]}
            />
          )}

          {loading && (
            <div className="py-6 text-center">
              <div className="w-6 h-6 border-2 border-zinc-700 border-t-blue-500 rounded-full animate-spin mx-auto" />
              <p className="text-zinc-500 text-sm mt-3">Loading fundamentals…</p>
            </div>
          )}

          {!loading && !data && (
            <p className="py-4 text-center text-zinc-500 text-sm">No fundamental data available for {symbol}</p>
          )}

          {data && (
            <>
              <Stats
                title="Dividends"
                rows={[
                  ["Annual Dividend", perShare(data.dividendRate)],
                  ["Dividend Yield", percent(data.dividendYield)],
                  ["Ex-Dividend Date", data.exDividendDate],
                  ["Payout Ratio", data.dividendRate ? percent(data.payoutRatio) : null],
                ]}
              />
              <Stats
                title="Valuation"
                rows={[
                  ["P/E Ratio", number(data.peRatio)],
                  ["Price / Book", number(data.pbRatio)],
                  ["EPS (TTM)", perShare(data.epsTrailing)],
                ]}
              />
              <Stats
                title="Balance Sheet"
                rows={[
                  ["Current Ratio", number(data.currentRatio)],
                  ["Debt / Equity", percent(data.debtToEquity)],
                  ["Total Cash", total(data.totalCash)],
                  ["Total Debt", total(data.totalDebt)],
                  ["Free Cash Flow", total(data.freeCashflow)],
                ]}
              />
              <Stats
                title="Performance"
                rows={[
                  ["Profit Margin", data.profitMargins ? percent(data.profitMargins) : null],
                  ["Revenue Growth", data.revenueGrowth != null ? formatPercent(data.revenueGrowth) : null],
                  ["Return on Equity", percent(data.returnOnEquity)],
                ]}
              />
              {data.description && (
                <section className="pb-2">
                  <h3 className="text-zinc-500 text-xs uppercase tracking-wider mb-2">About</h3>
                  <p className="text-zinc-400 text-xs leading-relaxed line-clamp-6">{data.description}</p>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
