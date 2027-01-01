import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { NextRequest } from "next/server";
import { convert } from "./currency";
import { isUsMarketOpen, nyseHolidays } from "./market";
import {
  mergeHolding,
  parseBackup,
  parseHoldings,
  serializeBackup,
  summarizeHoldings,
  valueHoldings,
} from "./portfolio";
import { withRateLimit } from "./rate-limit";
import { MAX_NEWS_SYMBOLS, MAX_SYMBOLS, newsUrl, parseSymbols, quoteUrls } from "./symbols";
import type { PortfolioHolding, QuoteData } from "./types";
import { formatMoney } from "./utils";

const rates = { EUR: 0.8, GBP: 0.5, JPY: 150 };

const holding = (over: Partial<PortfolioHolding> = {}): PortfolioHolding => ({
  symbol: "AAPL", name: "Apple", quantity: 10, purchasePrice: 100, category: "stock", ...over,
});
const quote = (over: Partial<QuoteData> = {}): QuoteData => ({
  symbol: "AAPL", name: "Apple", currency: "USD", price: 150, change: 5, changePercent: 3.45,
  volume: null, marketCap: null, dayHigh: null, dayLow: null,
  fiftyTwoWeekHigh: null, fiftyTwoWeekLow: null, category: "stock", ...over,
});

describe("convert", () => {
  test("converts through USD", () => {
    expect(convert(10, "USD", "EUR", rates)).toBeCloseTo(8);
    expect(convert(8, "EUR", "GBP", rates)).toBeCloseTo(5);
  });
  test("treats GBp as pence", () => {
    expect(convert(150, "GBp", "GBP", undefined)).toBe(1.5);
    expect(convert(150, "GBp", "USD", rates)).toBeCloseTo(3);
  });
  test("returns null without a rate, except when none is needed", () => {
    expect(convert(1, "USD", "EUR", undefined)).toBeNull();
    expect(convert(1, "TWD", "USD", rates)).toBeNull();
    expect(convert(1, "USD", "USD", undefined)).toBe(1);
  });
});

describe("formatMoney", () => {
  test("uses each currency's own decimals", () => {
    expect(formatMoney(1234.5)).toBe("$1,234.50");
    expect(formatMoney(1234.5, "JPY")).toBe("¥1,235");
    expect(formatMoney(-65.83008)).toBe("-$65.83");
    expect(formatMoney(0.012345)).toBe("$0.012345");
    expect(formatMoney(4_902_140_510_208, "USD", true)).toBe("$4.9T");
  });
});

describe("portfolio", () => {
  test("values holdings in USD whatever the quote currency", () => {
    const [h] = valueHoldings(
      [holding({ symbol: "VOD.L" })],
      [quote({ symbol: "VOD.L", currency: "GBp", price: 6000, change: 100 })],
      rates,
    );
    expect(h.currentPrice).toBeCloseTo(120);
    expect(h.pnl).toBeCloseTo(200);
    expect(h.pnlPercent).toBeCloseTo(20);
    expect(h.dayChange).toBeCloseTo(20);
  });
  test("has no percentage for a zero cost basis", () => {
    const [h] = valueHoldings([holding({ purchasePrice: 0 })], [quote()], rates);
    expect(h.pnl).toBe(1500);
    expect(h.pnlPercent).toBeNull();
  });
  test("counts unpriced holdings at cost", () => {
    const total = summarizeHoldings(
      valueHoldings([holding(), holding({ symbol: "GONE" })], [quote()], rates),
    );
    expect(total.totalValue).toBe(2500);
    expect(total.totalPnl).toBe(500);
    expect(total.dayChange).toBe(50);
  });
  test("averages the cost when adding to a position", () => {
    const merged = mergeHolding(holding(), holding({ quantity: 30, purchasePrice: 200 }));
    expect(merged.quantity).toBe(40);
    expect(merged.purchasePrice).toBe(175);
  });
});

describe("symbol requests", () => {
  const many = (count: number) => Array.from({ length: count }, (_, i) => `SYM${i}`);
  // What the API would see: null means it rejects the request.
  const received = (url: string) =>
    parseSymbols(new URL(url, "http://localhost").searchParams.get("symbols") ?? "");

  test("splits quotes into requests the API accepts, losing none", () => {
    expect(quoteUrls([])).toEqual([]);
    expect(quoteUrls(many(MAX_SYMBOLS))).toHaveLength(1);
    const urls = quoteUrls(many(2 * MAX_SYMBOLS + 1));
    expect(urls).toHaveLength(3);
    expect(urls.flatMap((url) => received(url) ?? [])).toEqual(many(2 * MAX_SYMBOLS + 1));
  });
  test("leaves out malformed tickers instead of failing the rest", () => {
    const symbols = ["AAPL", "APPLE INC", "A,B", "", "M&M.NS", "^GSPC", "GC=F"];
    expect(quoteUrls(symbols).map(received)).toEqual([["AAPL", "M&M.NS", "^GSPC", "GC=F"]]);
    expect(quoteUrls(["APPLE INC"])).toEqual([]);
  });
  test("keeps news within its limit", () => {
    expect(received(newsUrl(["APPLE INC", ...many(300)]))).toEqual(many(MAX_NEWS_SYMBOLS));
    expect(newsUrl(["APPLE INC"])).toBe("/api/news");
  });
});

describe("rate limit", () => {
  const limited = () => withRateLimit(async () => new Response("ok"), 2);
  const from = (ip?: string) =>
    new NextRequest("http://localhost/api", { headers: ip ? { "x-forwarded-for": ip } : {} });
  const statuses = async (get: ReturnType<typeof limited>, ...ips: (string | undefined)[]) => {
    const result: number[] = [];
    for (const ip of ips) result.push((await get(from(ip))).status);
    return result;
  };
  afterEach(() => void setSystemTime());

  test("counts each visitor separately, and each route separately", async () => {
    const get = limited();
    expect(await statuses(get, "1.1.1.1", "1.1.1.1", "1.1.1.1", "2.2.2.2")).toEqual([200, 200, 429, 200]);
    expect(await statuses(limited(), "1.1.1.1")).toEqual([200]);
  });
  test("says when to come back, and lets the visitor in again then", async () => {
    setSystemTime(new Date("2027-01-04T12:00:00Z"));
    const get = limited();
    await statuses(get, "1.1.1.1", "1.1.1.1");
    setSystemTime(new Date("2027-01-04T12:00:45Z"));
    const refused = await get(from("1.1.1.1"));
    expect(refused.status).toBe(429);
    expect(refused.headers.get("Retry-After")).toBe("15");
    expect(refused.headers.get("Cache-Control")).toBe("no-store");
    setSystemTime(new Date("2027-01-04T12:00:59Z"));
    expect(await statuses(get, "1.1.1.1")).toEqual([429]);
    setSystemTime(new Date("2027-01-04T12:01:00Z"));
    expect(await statuses(get, "1.1.1.1")).toEqual([200]);
  });
  test("doesn't limit requests without an address", async () => {
    expect(await statuses(limited(), undefined, undefined, undefined)).toEqual([200, 200, 200]);
  });
});

describe("stored data", () => {
  test("keeps valid holdings, including ones saved by older versions at price 0", () => {
    expect(parseHoldings([holding({ purchasePrice: 0 }), { symbol: "X" }, null])).toHaveLength(1);
    expect(parseHoldings("nonsense")).toEqual([]);
  });
  test("round-trips a backup and rejects damaged ones", () => {
    const backup = { holdings: [holding({ purchaseDate: "2026-01-02" })], watchlist: [] };
    expect(parseBackup(serializeBackup(backup))).toEqual(backup);
    expect(parseBackup("{")).toBeNull();
    expect(parseBackup('{"holdings":[{"symbol":"X"}],"watchlist":[]}')).toBeNull();
  });
});

describe("market hours", () => {
  const iso = (year: number) => nyseHolidays(year).map((d) => d.toISOString().slice(0, 10));
  test("matches the published NYSE calendar", () => {
    expect(iso(2026)).toEqual([
      "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25",
      "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25",
    ]);
    expect(iso(2027)).toEqual([
      "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31",
      "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24",
    ]);
    expect(iso(2028)).not.toContain("2027-12-31"); // Jan 1, 2028 is a Saturday
  });
  test.each([
    ["2027-01-04T14:30:00Z", true], // Monday 9:30 EST
    ["2027-01-04T14:29:00Z", false],
    ["2027-01-04T21:00:00Z", false], // 16:00 EST
    ["2027-01-01T16:00:00Z", false], // New Year's Day
    ["2027-01-02T16:00:00Z", false], // Saturday
    ["2026-03-06T13:45:00Z", false], // 8:45 EST, before the March clock change
    ["2026-03-09T13:45:00Z", true], // 9:45 EDT, after it
    ["2026-11-27T17:59:00Z", true], // 12:59, early close
    ["2026-11-27T18:00:00Z", false],
  ])("%s → %p", (time, open) => {
    expect(isUsMarketOpen(new Date(time))).toBe(open);
  });
});
