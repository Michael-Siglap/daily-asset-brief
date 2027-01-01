"use client";
import { useSettings } from "@/context/SettingsContext";
import { useRates } from "@/hooks/useMarketData";
import { convert } from "@/lib/currency";
import { formatMoney, formatNumber } from "@/lib/utils";

/** Formats amounts in the display currency chosen in Settings. */
export function useMoney() {
  const { settings } = useSettings();
  const { data: rates } = useRates();

  function money(value: number | null | undefined, from = "USD", compact = false): string {
    if (value == null) return "—";
    const converted = convert(value, from, settings.currency, rates);
    // Without a rate, show the original currency rather than a wrong number.
    return converted == null
      ? formatMoney(value, from, compact)
      : formatMoney(converted, settings.currency, compact);
  }

  /** Index levels are points, not money. */
  function price(value: number | null | undefined, asset: { symbol: string; currency: string }) {
    return asset.symbol.startsWith("^") ? formatNumber(value) : money(value, asset.currency);
  }

  return { money, price, rates };
}
