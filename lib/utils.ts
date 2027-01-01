import { toMajorUnit } from "@/lib/currency";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(
  value: number | null | undefined,
  currency = "USD",
  compact = false,
): string {
  if (value == null) return "—";
  const { amount, currency: code } = toMajorUnit(value, currency);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      ...(compact
        ? { notation: "compact", maximumFractionDigits: 2 }
        : Math.abs(amount) < 1 && amount !== 0
          ? { maximumFractionDigits: 6 }
          : {}),
    }).format(amount);
  } catch {
    // Not an ISO currency code
    return `${formatNumber(amount)} ${code}`;
  }
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function colorForChange(value: number | null | undefined): string {
  if (value == null) return "text-zinc-400";
  if (value > 0) return "text-emerald-400";
  if (value < 0) return "text-red-400";
  return "text-zinc-400";
}

export function bgColorForChange(value: number | null | undefined): string {
  if (value == null) return "bg-zinc-800 border-zinc-700";
  if (value > 0) return "bg-emerald-500/10 border-emerald-500/20";
  if (value < 0) return "bg-red-500/10 border-red-500/20";
  return "bg-zinc-800 border-zinc-700";
}
