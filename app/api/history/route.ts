import { withRateLimit } from "@/lib/rate-limit";
import { parseSymbol } from "@/lib/symbols";
import type { HistoricalBar, PriceHistory } from "@/lib/types";
import { yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";

// "1d" and "5d" look back further, then keep the latest sessions, to allow for weekends and holidays.
const RANGES = {
  "1d": { days: 12, interval: "5m" },
  "5d": { days: 12, interval: "15m" },
  "1mo": { days: 31, interval: "1d" },
  "3mo": { days: 92, interval: "1d" },
  "6mo": { days: 183, interval: "1d" },
  "1y": { days: 366, interval: "1wk" },
} as const;

const DAY = 86_400;

function lastSessions(bars: HistoricalBar[], count: number): HistoricalBar[] {
  const dayOf = (bar: HistoricalBar) => Math.floor(bar.time / DAY);
  const days = new Set([...new Set(bars.map(dayOf))].slice(-count));
  return bars.filter((bar) => days.has(dayOf(bar)));
}

export const GET = withRateLimit(async (req) => {
  const symbol = parseSymbol(req.nextUrl.searchParams.get("symbol"));
  const range = req.nextUrl.searchParams.get("range") ?? "1mo";

  if (!symbol) {
    return NextResponse.json({ error: "A valid symbol is required" }, { status: 400 });
  }
  if (!Object.hasOwn(RANGES, range)) {
    return NextResponse.json({ error: "Unsupported range" }, { status: 400 });
  }

  const { days, interval } = RANGES[range as keyof typeof RANGES];

  try {
    const { meta, quotes } = await yf.chart(symbol, {
      period1: new Date(Date.now() - days * DAY * 1000),
      interval,
      includePrePost: false,
    });

    let bars: HistoricalBar[] = quotes.flatMap((q) =>
      q.open != null && q.high != null && q.low != null && q.close != null
        ? [{
            time: Math.floor(q.date.getTime() / 1000) + meta.gmtoffset,
            open: q.open,
            high: q.high,
            low: q.low,
            close: q.close,
            volume: q.volume ?? 0,
          }]
        : [],
    );

    if (range === "1d" && meta.instrumentType === "CRYPTOCURRENCY") {
      // Crypto has no sessions: show the last 24 hours.
      const cutoff = (bars.at(-1)?.time ?? 0) - DAY;
      bars = bars.filter((bar) => bar.time > cutoff);
    } else if (range === "1d") {
      bars = lastSessions(bars, 1);
    } else if (range === "5d") {
      bars = lastSessions(bars, 5);
    }

    return NextResponse.json({ currency: meta.currency, bars } satisfies PriceHistory, {
      headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=30" },
    });
  } catch (err) {
    console.error(`[history] ${symbol}:`, err);
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 502 });
  }
});
