import type { Rates } from "@/lib/currency";
import { withRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

/** Exchange rates as units per 1 USD (European Central Bank, updated each working day). */
export const GET = withRateLimit(async () => {
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD", {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`Frankfurter responded ${res.status}`);
    const data: { rates: Rates } = await res.json();

    return NextResponse.json({ ...data.rates, USD: 1 } satisfies Rates, {
      headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (err) {
    console.error("[currency]", err);
    return NextResponse.json({ error: "Failed to fetch exchange rates" }, { status: 502 });
  }
});
