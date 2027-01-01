"use client";
import { useNow } from "@/hooks/useClient";
import { isUsMarketOpen } from "@/lib/market";

interface Props {
  showLabel?: boolean;
}

export default function MarketStatus({ showLabel = true }: Props) {
  const now = useNow(60_000);
  const open = now !== null && isUsMarketOpen(new Date(now));

  return (
    <div className="flex items-center gap-2 px-2 py-2" title={open ? "US markets are open" : "US markets are closed"}>
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${open ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"}`}
      />
      {showLabel && (
        <span className={`text-xs font-medium ${open ? "text-emerald-400" : "text-zinc-500"}`}>
          {open ? "Market Open" : "Market Closed"}
        </span>
      )}
    </div>
  );
}
