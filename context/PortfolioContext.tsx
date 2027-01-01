"use client";
import { mergeHolding, parseHoldings, parseWatchlist, type Backup } from "@/lib/portfolio";
import { createPersistentStore } from "@/lib/storage";
import type { PortfolioHolding, WatchlistItem } from "@/lib/types";
import React, { createContext, useContext } from "react";

interface PortfolioContextValue {
  holdings: PortfolioHolding[];
  /** Adds to the existing position if the symbol is already held. */
  addHolding: (h: PortfolioHolding) => void;
  removeHolding: (symbol: string) => void;
  updateHolding: (symbol: string, updates: Partial<PortfolioHolding>) => void;
  clearHoldings: () => void;
  watchlist: WatchlistItem[];
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (symbol: string) => void;
  clearWatchlist: () => void;
  restoreBackup: (backup: Backup) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const holdingsStore = createPersistentStore<PortfolioHolding[]>("dab_portfolio", [], parseHoldings);
const watchlistStore = createPersistentStore<WatchlistItem[]>("dab_watchlist", [], parseWatchlist);

const actions = {
  addHolding(h: PortfolioHolding) {
    holdingsStore.set((prev) =>
      prev.some((x) => x.symbol === h.symbol)
        ? prev.map((x) => (x.symbol === h.symbol ? mergeHolding(x, h) : x))
        : [...prev, h],
    );
  },
  removeHolding(symbol: string) {
    holdingsStore.set((prev) => prev.filter((h) => h.symbol !== symbol));
  },
  updateHolding(symbol: string, updates: Partial<PortfolioHolding>) {
    holdingsStore.set((prev) =>
      prev.map((h) => (h.symbol === symbol ? { ...h, ...updates } : h)),
    );
  },
  clearHoldings() {
    holdingsStore.set(() => []);
  },
  addToWatchlist(item: WatchlistItem) {
    watchlistStore.set((prev) =>
      prev.some((w) => w.symbol === item.symbol) ? prev : [...prev, item],
    );
  },
  removeFromWatchlist(symbol: string) {
    watchlistStore.set((prev) => prev.filter((w) => w.symbol !== symbol));
  },
  clearWatchlist() {
    watchlistStore.set(() => []);
  },
  restoreBackup(backup: Backup) {
    holdingsStore.set(() => backup.holdings);
    watchlistStore.set(() => backup.watchlist);
  },
};

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const holdings = holdingsStore.use();
  const watchlist = watchlistStore.use();

  return (
    <PortfolioContext.Provider value={{ holdings, watchlist, ...actions }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx)
    throw new Error("usePortfolio must be used within PortfolioProvider");
  return ctx;
}
