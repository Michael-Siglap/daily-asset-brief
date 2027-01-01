import { withRateLimit } from "@/lib/rate-limit";
import type { SearchResult } from "@/lib/types";
import { cleanName, yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";

export const GET = withRateLimit(async (req) => {
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
  if (!q) return NextResponse.json([]);

  try {
    const { quotes } = await yf.search(q, { newsCount: 0, quotesCount: 15 });

    const results: SearchResult[] = quotes
      .flatMap((item) =>
        // Entries outside Yahoo Finance (e.g. private companies) have no quote page.
        item.isYahooFinance && item.quoteType !== "MUTUALFUND"
          ? [{
              symbol: item.symbol,
              name: cleanName(item.longname ?? item.shortname) ?? item.symbol,
              exchange: item.exchDisp ?? item.exchange,
              quoteType: item.quoteType,
            }]
          : [],
      )
      .slice(0, 10);

    return NextResponse.json(results, {
      headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (err) {
    console.error("[search]", err);
    return NextResponse.json({ error: "Search failed" }, { status: 502 });
  }
});
