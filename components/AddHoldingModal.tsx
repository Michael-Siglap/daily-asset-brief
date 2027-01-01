"use client";
import { usePortfolio } from "@/context/PortfolioContext";
import { useToast } from "@/context/ToastContext";
import type { HoldingForm } from "@/context/UIContext";
import { useEscape } from "@/hooks/useClient";
import type { QuoteData } from "@/lib/types";
import { useState } from "react";

interface Props {
  form: HoldingForm;
  onClose: () => void;
}

const CATEGORY_OPTIONS = [
  { value: "stock", label: "Stock" },
  { value: "crypto", label: "Crypto" },
  { value: "commodity", label: "Commodity" },
  { value: "index", label: "Index / ETF" },
];

const INPUT =
  "w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-zinc-600 disabled:opacity-60";

/** Undefined means the lookup itself failed, which shouldn't block adding a holding. */
async function lookUp(symbol: string): Promise<QuoteData | undefined> {
  try {
    const res = await fetch(`/api/quotes?${new URLSearchParams({ symbols: symbol })}`);
    if (res.status === 400) return { symbol, price: null } as QuoteData;
    return res.ok ? (await res.json())[0] : undefined;
  } catch {
    return undefined;
  }
}

export default function AddHoldingModal({ form, onClose }: Props) {
  const { holdings, addHolding, updateHolding } = usePortfolio();
  const { toast } = useToast();
  const editing = form.mode === "edit" ? form.initial : null;
  const [symbol, setSymbol] = useState(form.initial?.symbol ?? "");
  const [name, setName] = useState(form.initial?.name ?? "");
  const [quantity, setQuantity] = useState(editing ? String(editing.quantity) : "");
  const [purchasePrice, setPurchasePrice] = useState(editing ? String(editing.purchasePrice) : "");
  const [purchaseDate, setPurchaseDate] = useState(editing?.purchaseDate ?? "");
  // Null until chosen: the category then comes from the looked-up asset.
  const [category, setCategory] = useState<string | null>(form.initial?.category ?? null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  useEscape(onClose);

  const ticker = symbol.trim().toUpperCase();
  const held = !editing && holdings.find((h) => h.symbol === ticker);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticker) { setError("Symbol is required"); return; }
    if (!(Number(quantity) > 0)) { setError("Enter a valid quantity"); return; }
    if (!(Number(purchasePrice) > 0)) { setError("Enter a valid purchase price"); return; }

    const details = {
      quantity: Number(quantity),
      purchasePrice: Number(purchasePrice),
      purchaseDate: purchaseDate || undefined,
    };

    if (editing) {
      updateHolding(editing.symbol, {
        ...details,
        name: name.trim() || editing.symbol,
        category: category ?? editing.category,
      });
      toast(`${editing.symbol} updated`, "success");
      onClose();
      return;
    }

    setChecking(true);
    const quote = await lookUp(ticker);
    setChecking(false);
    if (quote && quote.price == null) {
      setError(`No price found for ${ticker}. Check the ticker, or use search to find it (Bitcoin is BTC-USD).`);
      return;
    }

    addHolding({
      symbol: ticker,
      name: name.trim() || quote?.name || ticker,
      category: category ?? quote?.category ?? "stock",
      ...details,
    });
    toast(`${ticker} added to portfolio`, "success");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="holding-form-title"
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-t-2xl md:rounded-2xl animate-slide-up md:animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-800 flex justify-between items-center">
          <h2 id="holding-form-title" className="text-white font-bold text-lg">
            {editing ? "Edit Holding" : "Add Holding"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-zinc-400 hover:text-white text-2xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {error && <p role="alert" className="text-red-400 text-sm bg-red-400/10 rounded-lg px-3 py-2">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="text-zinc-400 text-xs mb-1 block">Ticker Symbol *</span>
              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="e.g. AAPL"
                className={`${INPUT} uppercase`}
                disabled={!!editing}
                autoFocus={!form.initial}
                autoCapitalize="characters"
                autoCorrect="off"
              />
            </label>
            <label>
              <span className="text-zinc-400 text-xs mb-1 block">Name (optional)</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Apple Inc."
                className={INPUT}
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-zinc-400 text-xs mb-1">
              Category{!category && " (detected automatically)"}
            </legend>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={category === opt.value}
                  onClick={() => setCategory(opt.value)}
                  className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                    category === opt.value
                      ? "bg-blue-600 border-blue-600 text-on-accent"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="text-zinc-400 text-xs mb-1 block">Quantity *</span>
              <input
                type="number"
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0.00"
                min="0"
                step="any"
                autoFocus={!!form.initial}
                className={INPUT}
              />
            </label>
            <label>
              <span className="text-zinc-400 text-xs mb-1 block">Purchase Price (USD) *</span>
              <input
                type="number"
                inputMode="decimal"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0.00"
                min="0"
                step="any"
                className={INPUT}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-zinc-400 text-xs mb-1 block">Purchase Date (optional)</span>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={INPUT}
            />
          </label>

          {held && (
            <p className="text-zinc-400 text-xs">
              You already hold {held.quantity} {ticker}. This adds to that position at the average cost.
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-on-accent font-semibold rounded-xl py-3 transition-colors mt-2"
          >
            {editing ? "Update Holding" : checking ? "Checking ticker…" : "Add to Portfolio"}
          </button>
        </form>
      </div>
    </div>
  );
}
