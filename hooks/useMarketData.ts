"use client";
import type { Rates } from "@/lib/currency";
import { newsUrl, quoteUrls } from "@/lib/symbols";
import type {
  FundamentalsData,
  Mover,
  NewsItem,
  PriceHistory,
  QuoteData,
  SearchResult,
} from "@/lib/types";
import useSWR, { type SWRConfiguration, type SWRResponse } from "swr";

interface Loaded<T> {
  data: T;
  fetchedAt: number;
}

async function fetchJson<T>(url: string): Promise<Loaded<T>> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return { data: await res.json(), fetchedAt: Date.now() };
}

async function fetchQuotes(urls: string[]): Promise<Loaded<QuoteData[]>> {
  const parts = await Promise.all(urls.map((url) => fetchJson<QuoteData[]>(url)));
  return { data: parts.flatMap((part) => part.data), fetchedAt: Date.now() };
}

function toResult<T>({ data, error, isLoading, isValidating, mutate }: SWRResponse<Loaded<T>>) {
  return {
    data: data?.data,
    fetchedAt: data?.fetchedAt ?? null,
    failed: error !== undefined,
    loading: isLoading,
    refreshing: isValidating,
    refetch: () => void mutate(),
  };
}

/** Pass null to skip the request. */
function useApi<T>(
  path: string | null,
  params: Record<string, string> = {},
  config: SWRConfiguration = {},
) {
  const query = new URLSearchParams(params).toString();
  const url = path && (query ? `${path}?${query}` : path);
  return toResult(useSWR(url, fetchJson<T>, { revalidateOnFocus: false, ...config }));
}

const NO_QUOTES: QuoteData[] = [];

export function useQuotes(symbols: string[], refreshInterval = 0) {
  const urls = quoteUrls(symbols);
  const result = toResult(
    useSWR(urls.length > 0 ? urls : null, fetchQuotes, {
      refreshInterval,
      revalidateOnFocus: refreshInterval > 0,
      // Keep prices on screen while a changed symbol list loads.
      keepPreviousData: true,
    }),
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
  return useApi<NewsItem[]>(newsUrl(symbols));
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
