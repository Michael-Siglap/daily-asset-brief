import YahooFinance from "yahoo-finance2";

// One shared client, so every route reuses the same Yahoo cookie and crumb.
export const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export function cleanName(name: string | undefined): string | undefined {
  return name?.replace(/\s+/g, " ").replace(/^"|"$/g, "").trim() || undefined;
}
