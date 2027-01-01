"use client";
import { useSettings } from "@/context/SettingsContext";
import { useHistory } from "@/hooks/useMarketData";
import type { IChartApi, UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

const RANGES = ["1d", "5d", "1mo", "3mo", "6mo", "1y"] as const;
type Range = (typeof RANGES)[number];

const UP = "#10b981";
const DOWN = "#ef4444";

export default function PriceChart({ symbol }: { symbol: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<Range>("1mo");
  const [chartType, setChartType] = useState<"line" | "candle">("line");
  const { isDark, settings } = useSettings();
  const { data: history, loading, failed, refetch } = useHistory(symbol, range);
  const hasBars = history !== undefined && history.bars.length > 0;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !history || history.bars.length === 0) return;
    const { bars } = history;

    let chart: IChartApi | undefined;
    let cancelled = false;

    import("lightweight-charts").then(
      ({ createChart, ColorType, LineStyle, AreaSeries, CandlestickSeries }) => {
        if (cancelled) return;

        const borderColor = isDark ? "#27272a" : "#e4e4e7";
        const intraday = range === "1d" || range === "5d";

        chart = createChart(container, {
          autoSize: true,
          layout: {
            background: { type: ColorType.Solid, color: "transparent" },
            textColor: isDark ? "#a1a1aa" : "#52525b",
          },
          grid: {
            vertLines: { color: borderColor, style: LineStyle.Dotted },
            horzLines: { color: borderColor, style: LineStyle.Dotted },
          },
          rightPriceScale: { borderColor },
          timeScale: { borderColor, timeVisible: intraday, secondsVisible: false },
          crosshair: { mode: 1 },
        });

        // Small prices (e.g. some crypto) need more than the default two decimals.
        const last = bars[bars.length - 1].close;
        const precision = last < 0.01 ? 8 : last < 1 ? 5 : 2;
        const priceFormat = { type: "price", precision, minMove: 10 ** -precision } as const;

        if (chartType === "line") {
          const lineColor = last >= bars[0].close ? UP : DOWN;
          chart
            .addSeries(AreaSeries, {
              lineColor,
              topColor: lineColor + "33",
              bottomColor: lineColor + "05",
              lineWidth: 2,
              priceFormat,
            })
            .setData(bars.map((b) => ({ time: b.time as UTCTimestamp, value: b.close })));
        } else {
          chart
            .addSeries(CandlestickSeries, {
              upColor: UP,
              downColor: DOWN,
              borderUpColor: UP,
              borderDownColor: DOWN,
              wickUpColor: UP,
              wickDownColor: DOWN,
              priceFormat,
            })
            .setData(bars.map((b) => ({ ...b, time: b.time as UTCTimestamp })));
        }

        chart.timeScale().fitContent();
      },
    );

    return () => {
      cancelled = true;
      chart?.remove();
    };
  }, [history, isDark, chartType, range]);

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                range === r
                  ? "bg-blue-600 text-on-accent"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          onClick={() =>
            setChartType((t) => (t === "line" ? "candle" : "line"))
          }
          className="text-zinc-500 hover:text-zinc-300 text-xs px-2 py-0.5 rounded transition-colors"
        >
          {chartType === "line" ? "Candles" : "Line"}
        </button>
      </div>

      {/* Chart container */}
      {hasBars ? (
        <div
          ref={containerRef}
          role="img"
          aria-label={`${symbol} price chart, ${range.toUpperCase()}`}
          className="h-[200px] rounded-lg overflow-hidden"
        />
      ) : loading ? (
        <div className="h-[200px] bg-zinc-900 rounded-lg animate-pulse" />
      ) : (
        <div className="h-[200px] bg-zinc-900 rounded-lg flex flex-col items-center justify-center gap-2 text-zinc-500 text-sm">
          {failed ? "Couldn't load the chart" : "No chart data"}
          {failed && (
            <button onClick={refetch} className="text-blue-400 text-xs font-medium">
              Retry
            </button>
          )}
        </div>
      )}
      {hasBars && history.currency !== settings.currency && !symbol.startsWith("^") && (
        <p className="text-zinc-500 text-xs mt-1.5">Chart prices in {history.currency}</p>
      )}
    </div>
  );
}
