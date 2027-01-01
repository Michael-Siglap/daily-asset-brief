import { toMajorUnit } from "@/lib/currency";
import { withRateLimit } from "@/lib/rate-limit";
import { parseSymbol } from "@/lib/symbols";
import type { FundamentalsData } from "@/lib/types";
import { yf } from "@/lib/yahoo";
import { NextResponse } from "next/server";

const toPercent = (ratio: number | undefined) => (ratio != null ? ratio * 100 : null);

export const GET = withRateLimit(async (req) => {
  const symbol = parseSymbol(req.nextUrl.searchParams.get("symbol"));
  if (!symbol) {
    return NextResponse.json({ error: "A valid symbol is required" }, { status: 400 });
  }

  try {
    const result = await yf.quoteSummary(symbol, {
      modules: ["summaryDetail", "financialData", "defaultKeyStatistics", "assetProfile"],
    });

    const sd = result.summaryDetail;
    const fd = result.financialData;
    const ks = result.defaultKeyStatistics;
    const ap = result.assetProfile;
    // Yahoo reports per-share figures in pounds even where the price is in pence, and divides
    // that price by a book value in pounds, which makes price/book 100 times too high.
    const quoteCurrency = sd?.currency ?? "USD";
    const { currency } = toMajorUnit(0, quoteCurrency);

    const data: FundamentalsData = {
      symbol,
      currency,
      financialCurrency: fd?.financialCurrency ?? currency,
      dividendRate: sd?.dividendRate ?? null,
      dividendYield: toPercent(sd?.dividendYield),
      exDividendDate: sd?.exDividendDate?.toISOString().split("T")[0] ?? null,
      payoutRatio: toPercent(sd?.payoutRatio),
      peRatio: sd?.trailingPE ?? null,
      pbRatio: ks?.priceToBook != null ? toMajorUnit(ks.priceToBook, quoteCurrency).amount : null,
      currentRatio: fd?.currentRatio ?? null,
      debtToEquity: fd?.debtToEquity ?? null,
      epsTrailing: ks?.trailingEps ?? null,
      revenueGrowth: toPercent(fd?.revenueGrowth),
      profitMargins: toPercent(fd?.profitMargins),
      totalCash: fd?.totalCash ?? null,
      totalDebt: fd?.totalDebt ?? null,
      freeCashflow: fd?.freeCashflow ?? null,
      returnOnEquity: toPercent(fd?.returnOnEquity),
      sector: ap?.sector ?? null,
      industry: ap?.industry ?? null,
      description: ap?.longBusinessSummary ?? ap?.description ?? null,
    };

    return NextResponse.json(data, {
      headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=60" },
    });
  } catch (err) {
    console.error(`[fundamentals] ${symbol}:`, err);
    return NextResponse.json({ error: "Failed to fetch fundamentals" }, { status: 502 });
  }
});
