import type { NextRequest } from "next/server";

const WINDOW_MS = 60_000;

type Handler = (req: NextRequest) => Promise<Response>;

/**
 * Limits how many requests per minute each visitor can make to a route. Responses that the
 * CDN serves from its cache never get here, so they don't count.
 *
 * The counts are kept in memory: every server instance has its own, and they reset when it
 * restarts. That is enough to stop one client flooding the API, and needs no database. For a
 * strict limit across instances, add a rate limit rule in the Vercel Firewall.
 */
export function withRateLimit(handler: Handler, limit = 120): Handler {
  const counts = new Map<string, number>();
  let windowStart = 0;

  return async (req) => {
    // Vercel sets this header itself, so visitors can't fake it there. Without an address,
    // everyone would share one count and lock each other out, so don't limit at all.
    const ip = req.headers.get("x-forwarded-for");
    if (!ip) return handler(req);

    const now = Date.now();
    if (now - windowStart >= WINDOW_MS) {
      counts.clear();
      windowStart = now;
    }

    const count = counts.get(ip) ?? 0;
    if (count >= limit) {
      const secondsLeft = Math.ceil((windowStart + WINDOW_MS - now) / 1000);
      return Response.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": `${secondsLeft}`, "Cache-Control": "no-store" } },
      );
    }
    counts.set(ip, count + 1);
    return handler(req);
  };
}
