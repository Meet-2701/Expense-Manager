"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/format";

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function CategoryChart({
  data,
}: {
  data: { name: string; amount: number }[];
}) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const height = Math.max(220, data.length * 44);

  return (
    <div style={{ height }} className="w-full min-w-0">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 64, bottom: 4, left: 0 }}
            barCategoryGap="28%"
          >
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              axisLine={false}
              tickLine={false}
              width={84}
              tick={{ fill: "var(--color-muted)", fontSize: 12.5 }}
            />
            <Bar
              dataKey="amount"
              fill="var(--color-give)"
              radius={[0, 8, 8, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="amount"
                position="right"
                formatter={(value) => formatINR(Number(value))}
                style={{
                  fill: "var(--color-ink)",
                  fontSize: 12,
                  fontVariantNumeric: "tabular-nums",
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded-xl bg-rule/20" />
      )}
    </div>
  );
}
