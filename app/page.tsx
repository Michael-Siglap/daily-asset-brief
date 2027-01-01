"use client";
import AssetCard from "@/components/AssetCard";
import ErrorNotice from "@/components/ErrorNotice";
import MarketStatus from "@/components/MarketStatus";
import { SkeletonCard, SkeletonNews, SkeletonRow } from "@/components/LoadingSkeleton";
import NewsCard from "@/components/NewsCard";
import { usePortfolio } from "@/context/PortfolioContext";
import { useSettings } from "@/context/SettingsContext";
import { useUI } from "@/context/UIContext";
import { useNow } from "@/hooks/useClient";
import { useNews, useQuotes } from "@/hooks/useMarketData";
import { useMoney } from "@/hooks/useMoney";
import { DEFAULT_WATCHLIST } from "@/lib/defaults";
import { summarizeHoldings, valueHoldings } from "@/lib/portfolio";
import { colorForChange, formatPercent } from "@/lib/utils";
import { RefreshCw, Search, Settings } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

const DEFAULT_SYMBOLS = DEFAULT_WATCHLIST.map((d) => d.symbol);

function updatedLabel(now: number, fetchedAt: number): string {
  const minutes = Math.floor((now - fetchedAt) / 60_000);
  return minutes < 1 ? "Updated just now" : `Updated ${minutes}m ago`;
}

export default function DashboardPage() {
  const { holdings, watchlist } = usePortfolio();
  const { settings } = useSettings();
  const { openSearch, openFundamentals } = useUI();
  const { money, rates } = useMoney();
  const now = useNow(10_000);

  const portfolioSymbols = holdings.map((h) => h.symbol);
  const watchlistSymbols = new Set(watchlist.map((w) => w.symbol));
  const {
    data: quotes,
    loading: quotesLoading,
    failed: quotesFailed,
    refreshing,
    fetchedAt,
    refetch,
  } = useQuotes(
    [...new Set([...DEFAULT_SYMBOLS, ...portfolioSymbols, ...watchlistSymbols])],
    settings.autoRefreshInterval,
  );
  const {
    data: news,
    loading: newsLoading,
    refetch: refetchNews,
  } = useNews(portfolioSymbols);

  const portfolioSummary = useMemo(() => {
    if (holdings.length === 0) return null;
    const items = valueHoldings(holdings, quotes, rates);
    return { items, ...summarizeHoldings(items) };
  }, [holdings, quotes, rates]);

  // Rendered in the browser only: the page is prerendered, so the server's date would be the build date.
  const today = now && new Date(now).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const watched = quotes.filter((q) => watchlistSymbols.has(q.symbol));
  const others = quotes.filter((q) => !watchlistSymbols.has(q.symbol));
  const indices = others.filter((q) => q.category === "index");
  const stocks = others.filter((q) => q.category === "stock");
  const crypto = others.filter((q) => q.category === "crypto");
  const commodities = others.filter((q) => q.category === "commodity");

  return (
    <div className="px-4 md:px-6 lg:px-8 pt-8 pb-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-zinc-500 text-xs min-h-4">{today}</p>
            <span className="md:hidden">
              <MarketStatus showLabel={false} />
            </span>
          </div>
          <h1 className="text-white text-2xl font-bold">Morning Brief</h1>
          {now && fetchedAt && (
            <button
              onClick={refetch}
              title="Refresh prices"
              className="text-zinc-500 hover:text-zinc-300 text-xs mt-0.5 py-1 flex items-center gap-1 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
              {updatedLabel(now, fetchedAt)}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={openSearch}
            className="p-2 rounded-xl bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
            title="Search assets (⌘K)"
            aria-label="Search assets"
          >
            <Search className="w-5 h-5" />
          </button>
          <Link
            href="/settings"
            className="md:hidden p-2 rounded-xl bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left / main column */}
        <div className="lg:col-span-2 space-y-6">
          {quotesFailed && (
            <ErrorNotice
              message={
                portfolioSummary && quotes.length === 0
                  ? "Couldn't load the latest prices. Your holdings are shown at cost."
                  : "Couldn't load the latest prices."
              }
              onRetry={refetch}
            />
          )}

          {/* Portfolio Summary */}
          {portfolioSummary && (
            <div className="rounded-2xl bg-gradient-to-br from-blue-600/20 to-indigo-900/10 border border-blue-500/20 p-5">
              <p className="text-zinc-400 text-xs mb-1">Portfolio Value</p>
              <p className="text-white text-3xl font-bold font-mono">
                {money(portfolioSummary.totalValue)}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-sm font-semibold ${colorForChange(portfolioSummary.totalPnl)}`}>
                  {portfolioSummary.totalPnl >= 0 ? "+" : ""}
                  {money(portfolioSummary.totalPnl)}
                </span>
                <span className={`text-sm ${colorForChange(portfolioSummary.totalPnlPct)}`}>
                  ({formatPercent(portfolioSummary.totalPnlPct)})
                </span>
                <span className="text-zinc-500 text-xs">all time</span>
              </div>
              <p className="text-sm mt-0.5">
                <span className={`font-semibold ${colorForChange(portfolioSummary.dayChange)}`}>
                  {portfolioSummary.dayChange >= 0 ? "+" : ""}
                  {money(portfolioSummary.dayChange)} ({formatPercent(portfolioSummary.dayChangePct)})
                </span>{" "}
                <span className="text-zinc-500 text-xs">latest session</span>
              </p>
              <p className="text-zinc-600 text-xs mt-0.5">
                Cost basis {money(portfolioSummary.totalCost)}
              </p>
              <div className="mt-4 space-y-2">
                {portfolioSummary.items.slice(0, 4).map((h) => (
                  <button
                    key={h.symbol}
                    onClick={() => openFundamentals(h.symbol)}
                    className="w-[calc(100%+1rem)] flex justify-between items-center hover:bg-white/5 rounded-lg px-2 py-1 -mx-2 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-semibold">{h.symbol}</span>
                      <span className="text-zinc-500 text-xs">{h.quantity}×</span>
                    </div>
                    <div className="text-right">
                      <span className="text-white text-sm font-mono">
                        {money(h.currentValue ?? h.costBasis)}
                      </span>
                      {h.pnlPercent != null && (
                        <span className={`text-xs font-mono ml-2 ${colorForChange(h.pnlPercent)}`}>
                          {formatPercent(h.pnlPercent)}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
                {portfolioSummary.items.length > 4 && (
                  <p className="text-zinc-600 text-xs text-center pt-1">
                    +{portfolioSummary.items.length - 4} more in Portfolio tab
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Watchlist */}
          {watched.length > 0 && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Your Watchlist</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {watched.map((q) => (
                  <AssetCard key={q.symbol} quote={q} compact onClick={() => openFundamentals(q.symbol)} />
                ))}
              </div>
            </section>
          )}

          {/* Indices */}
          {!quotesLoading && indices.length > 0 && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Indices</h2>
              <div className="space-y-2">
                {indices.map((q) => (
                  <AssetCard key={q.symbol} quote={q} compact onClick={() => openFundamentals(q.symbol)} />
                ))}
              </div>
            </section>
          )}
          {quotesLoading && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Indices</h2>
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
              </div>
            </section>
          )}

          {/* Stocks */}
          {quotesLoading ? (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Stocks</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            </section>
          ) : stocks.length > 0 && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Stocks</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {stocks.map((q) => (
                  <AssetCard key={q.symbol} quote={q} onClick={() => openFundamentals(q.symbol)} />
                ))}
              </div>
            </section>
          )}

          {/* Crypto */}
          {!quotesLoading && crypto.length > 0 && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Crypto</h2>
              <div className="space-y-2">
                {crypto.map((q) => (
                  <AssetCard key={q.symbol} quote={q} compact onClick={() => openFundamentals(q.symbol)} />
                ))}
              </div>
            </section>
          )}

          {/* Commodities */}
          {!quotesLoading && commodities.length > 0 && (
            <section>
              <h2 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">Commodities</h2>
              <div className="space-y-2">
                {commodities.map((q) => (
                  <AssetCard key={q.symbol} quote={q} compact onClick={() => openFundamentals(q.symbol)} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right column — news feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-zinc-400 text-xs uppercase tracking-wider">
              {holdings.length > 0 ? "Portfolio News" : "Top News"}
            </h2>
          </div>
          {newsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => <SkeletonNews key={i} />)}
            </div>
          ) : news ? (
            <div className="space-y-2">
              {news.slice(0, 8).map((item) => (
                <NewsCard key={item.link} item={item} />
              ))}
            </div>
          ) : (
            <ErrorNotice message="Couldn't load news." onRetry={refetchNews} />
          )}
        </div>
      </div>
    </div>
  );
}
