import { withRateLimit } from "@/lib/rate-limit";
import type { Mover } from "@/lib/types";
import { cleanName, yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";

async function screen(scrIds: "day_gainers" | "day_losers"): Promise<Mover[]> {
  const { quotes } = await yf.screener({ scrIds, count: 20 });
  return quotes.map((q) => ({
    symbol: q.symbol,
    name: cleanName(q.longName ?? q.shortName) ?? q.symbol,
    currency: q.currency ?? "USD",
    price: q.regularMarketPrice ?? null,
    changePercent: q.regularMarketChangePercent ?? null,
  }));
}

/** Yahoo's market-wide screeners for the day's biggest moves in US stocks. */
export const GET = withRateLimit(async () => {
  try {
    const [gainers, losers] = await Promise.all([screen("day_gainers"), screen("day_losers")]);
    return NextResponse.json(
      { gainers, losers },
      { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=30" } },
    );
  } catch (err) {
    console.error("[movers]", err);
    return NextResponse.json({ error: "Failed to fetch movers" }, { status: 502 });
  }
});
