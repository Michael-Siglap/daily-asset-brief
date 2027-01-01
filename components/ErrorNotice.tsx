"use client";
import { RefreshCw } from "lucide-react";

export default function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3"
    >
      <p className="text-zinc-300 text-sm">{message}</p>
      <button
        onClick={onRetry}
        className="flex items-center gap-1.5 shrink-0 text-sm font-medium text-white px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </button>
    </div>
  );
}
