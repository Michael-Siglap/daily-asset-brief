import { DEFAULT_WATCHLIST } from "@/lib/defaults";
import { withRateLimit } from "@/lib/rate-limit";
import { parseSymbols } from "@/lib/symbols";
import type { QuoteData } from "@/lib/types";
import { cleanName, yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";
import type { Quote } from "yahoo-finance2/modules/quote";

const CATEGORY_BY_TYPE: Record<string, string> = {
  INDEX: "index",
  CRYPTOCURRENCY: "crypto",
  FUTURE: "commodity",
};

export const GET = withRateLimit(async (req) => {
  const requested = parseSymbols(req.nextUrl.searchParams.get("symbols") ?? "");
  if (!requested) {
    return NextResponse.json({ error: "Invalid symbols" }, { status: 400 });
  }
  const symbols = requested.length > 0 ? requested : DEFAULT_WATCHLIST.map((d) => d.symbol);

  try {
    // One request for all symbols. Yahoo leaves out any it doesn't know. Strict validation
    // is off because one unusual instrument would otherwise fail the whole batch.
    const results: Quote[] = await yf.quote(symbols, {}, { validateResult: false });
    const found = new Map(results.map((q) => [q.symbol.toUpperCase(), q]));

    const quotes: QuoteData[] = symbols.map((symbol) => {
      const q = found.get(symbol);
      const preset = DEFAULT_WATCHLIST.find((d) => d.symbol === symbol);
      return {
        symbol,
        name: preset?.name ?? cleanName(q?.longName ?? q?.shortName) ?? symbol,
        currency: q?.currency ?? "USD",
        price: q?.regularMarketPrice ?? null,
        change: q?.regularMarketChange ?? null,
        changePercent: q?.regularMarketChangePercent ?? null,
        volume: q?.regularMarketVolume ?? null,
        marketCap: q?.marketCap ?? null,
        dayHigh: q?.regularMarketDayHigh ?? null,
        dayLow: q?.regularMarketDayLow ?? null,
        fiftyTwoWeekHigh: q?.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: q?.fiftyTwoWeekLow ?? null,
        category: preset?.category ?? CATEGORY_BY_TYPE[q?.quoteType ?? ""] ?? "stock",
      };
    });

    return NextResponse.json(quotes, {
      headers: { "Cache-Control": "s-maxage=20, stale-while-revalidate=40" },
    });
  } catch (err) {
    console.error("[quotes]", err);
    return NextResponse.json({ error: "Failed to fetch quotes" }, { status: 502 });
  }
});
