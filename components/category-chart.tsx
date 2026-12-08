"use client";

import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/format";

export function CategoryChart({
  data,
}: {
  data: { name: string; amount: number }[];
}) {
  return (
    <div className="h-[300px] w-full md:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 72, bottom: 4, left: 0 }}
          barCategoryGap="30%"
        >
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="name"
            axisLine={false}
            tickLine={false}
            width={92}
            tick={{ fill: "var(--color-muted)", fontSize: 12.5 }}
          />
          <Bar
            dataKey="amount"
            fill="var(--color-give)"
            radius={[0, 6, 6, 0]}
            maxBarSize={16}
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
    </div>
  );
}
