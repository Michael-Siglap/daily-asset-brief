"use client";
import { useMoney } from "@/hooks/useMoney";
import type { HoldingWithValue } from "@/lib/types";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  type PieLabelRenderProps,
} from "recharts";

interface Props {
  holdings: HoldingWithValue[];
}

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#f97316",
  "#84cc16",
  "#ec4899",
  "#6366f1",
];

function CustomLabel(props: PieLabelRenderProps) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
  if (!percent || percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const ri = Number(innerRadius);
  const ro = Number(outerRadius);
  const radius = ri + (ro - ri) * 0.5;
  const x = Number(cx) + radius * Math.cos(-Number(midAngle) * RADIAN);
  const y = Number(cy) + radius * Math.sin(-Number(midAngle) * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight="600"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export default function AllocationChart({ holdings }: Props) {
  const { money } = useMoney();
  if (holdings.length < 2) return null;

  const totalValue = holdings.reduce(
    (s, h) => s + (h.currentValue ?? h.costBasis),
    0,
  );
  if (totalValue <= 0) return null;

  const data = holdings.map((h) => ({
    name: h.symbol,
    value: h.currentValue ?? h.costBasis,
  }));

  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 mb-5">
      <h3 className="text-zinc-400 text-xs uppercase tracking-wider mb-3">
        Allocation
      </h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
            dataKey="value"
            labelLine={false}
            label={CustomLabel}
          >
            {data.map((_, idx) => (
              <Cell
                key={idx}
                fill={COLORS[idx % COLORS.length]}
                stroke="transparent"
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => money(Number(value))}
            contentStyle={{
              background: "var(--color-zinc-900)",
              border: "1px solid var(--color-zinc-800)",
              borderRadius: 8,
              fontSize: 12,
            }}
            itemStyle={{ color: "var(--color-white)" }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            formatter={(symbol: string) => {
              const value = data.find((d) => d.name === symbol)?.value ?? 0;
              return (
                <span className="text-zinc-400 text-[11px]">
                  {symbol} {((value / totalValue) * 100).toFixed(1)}%
                </span>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
