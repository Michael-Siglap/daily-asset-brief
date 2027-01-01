"use client";
import type { Rates } from "@/lib/currency";
import type {
  FundamentalsData,
  Mover,
  NewsItem,
  PriceHistory,
  QuoteData,
  SearchResult,
} from "@/lib/types";
import useSWR, { type SWRConfiguration } from "swr";

async function fetchJson<T>(url: string): Promise<{ data: T; fetchedAt: number }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return { data: await res.json(), fetchedAt: Date.now() };
}

/** Pass null to skip the request. */
function useApi<T>(
  path: string | null,
  params: Record<string, string> = {},
  config: SWRConfiguration = {},
) {
  const query = new URLSearchParams(params).toString();
  const url = path && (query ? `${path}?${query}` : path);
  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetchJson<T>, {
    revalidateOnFocus: false,
    ...config,
  });
  return {
    data: data?.data,
    fetchedAt: data?.fetchedAt ?? null,
    failed: error !== undefined,
    loading: isLoading,
    refreshing: isValidating,
    refetch: () => void mutate(),
  };
}

const NO_QUOTES: QuoteData[] = [];

export function useQuotes(symbols: string[], refreshInterval = 0) {
  const result = useApi<QuoteData[]>(
    symbols.length > 0 ? "/api/quotes" : null,
    { symbols: symbols.join(",") },
    {
      refreshInterval,
      revalidateOnFocus: refreshInterval > 0,
      // Keep prices on screen while a changed symbol list loads.
      keepPreviousData: true,
    },
  );
  return { ...result, data: result.data ?? NO_QUOTES };
}

export function useFundamentals(symbol: string) {
  return useApi<FundamentalsData>("/api/fundamentals", { symbol });
}

export function useHistory(symbol: string, range: string) {
  return useApi<PriceHistory>("/api/history", { symbol, range });
}

/** News for the given symbols, or broad market news when the list is empty. */
export function useNews(symbols: string[]) {
  return useApi<NewsItem[]>("/api/news", symbols.length > 0 ? { symbols: symbols.join(",") } : {});
}

export function useMovers() {
  return useApi<{ gainers: Mover[]; losers: Mover[] }>("/api/movers");
}

export function useSearch(query: string) {
  return useApi<SearchResult[]>(query ? "/api/search" : null, { q: query }, { keepPreviousData: true });
}

export function useRates() {
  return useApi<Rates>("/api/currency", {}, { dedupingInterval: 600_000 });
}
