import { withRateLimit } from "@/lib/rate-limit";
import { MAX_NEWS_SYMBOLS, parseSymbols } from "@/lib/symbols";
import type { NewsItem } from "@/lib/types";
import { yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";

const MARKET_SYMBOLS = ["SPY", "QQQ", "^GSPC", "BTC-USD", "GC=F", "CL=F"];

// Lower than the other routes, because one request here makes up to 20 requests to Yahoo.
const REQUESTS_PER_MINUTE = 30;

export const GET = withRateLimit(async (req) => {
  const requested = parseSymbols(req.nextUrl.searchParams.get("symbols") ?? "");
  if (!requested) {
    return NextResponse.json({ error: "Invalid symbols" }, { status: 400 });
  }
  const symbols = requested.length > 0 ? requested.slice(0, MAX_NEWS_SYMBOLS) : MARKET_SYMBOLS;

  const results = await Promise.allSettled(
    symbols.map((symbol) => yf.search(symbol, { newsCount: 8, quotesCount: 0 })),
  );
  if (results.every((r) => r.status === "rejected")) {
    console.error("[news]", results[0].reason);
    return NextResponse.json({ error: "Failed to fetch news" }, { status: 502 });
  }

  const byLink = new Map<string, NewsItem>();
  results.forEach((result, i) => {
    if (result.status === "rejected") return;
    for (const item of result.value.news) {
      const existing = byLink.get(item.link);
      if (existing) {
        existing.relatedSymbols.push(symbols[i]);
        continue;
      }
      byLink.set(item.link, {
        title: item.title,
        publisher: item.publisher,
        link: item.link,
        publishedAt: item.providerPublishTime.toISOString(),
        relatedSymbols: [symbols[i]],
        thumbnail: item.thumbnail?.resolutions[0]?.url,
      });
    }
  });

  const news = [...byLink.values()]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 40);

  return NextResponse.json(news, {
    headers: { "Cache-Control": "s-maxage=120, stale-while-revalidate=60" },
  });
}, REQUESTS_PER_MINUTE);
