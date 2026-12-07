"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { colorTokens } from "@/lib/design-tokens";

export function DashboardCharts({
  inquiriesChart,
  placementsChart,
}: {
  inquiriesChart: { month: string; count: number }[];
  placementsChart: { month: string; count: number }[];
}) {
  const totalInquiries = inquiriesChart.reduce((sum, d) => sum + d.count, 0);
  const totalPlacements = placementsChart.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-[22px] border border-ink/10 bg-white p-6 shadow-[0_12px_32px_-24px_rgba(17,17,17,0.2)] sm:p-7 lg:col-span-7">
        <div className="flex items-baseline justify-between gap-4 border-b border-ink/10 pb-4">
          <div>
            <p className="kicker text-ink/65">6-Month Correspondence</p>
            <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-ink">
              Inquiries &amp; Applications
            </h2>
          </div>
          <span className="rounded-full bg-cream px-3.5 py-1 font-sans text-lg font-bold text-burnt-orange-text tabular-ledger">
            {totalInquiries}
          </span>
        </div>
        <div className="mt-6 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={inquiriesChart} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="inquiriesAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colorTokens.burntOrange} stopOpacity={0.26} />
                  <stop offset="100%" stopColor={colorTokens.burntOrange} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E9E4DB" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="month"
                stroke={colorTokens.ink}
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#E9E4DB" }}
              />
              <YAxis
                allowDecimals={false}
                stroke={colorTokens.ink}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: colorTokens.ink,
                  border: "none",
                  borderRadius: "12px",
                  color: colorTokens.cream,
                  fontSize: "12px",
                  boxShadow: "0 14px 30px -12px rgba(17,17,17,0.35)",
                }}
                itemStyle={{ color: colorTokens.cream }}
                labelStyle={{ color: colorTokens.creamSubtle, marginBottom: "2px" }}
              />
              <Area
                type="monotone"
                dataKey="count"
                name="Inquiries"
                stroke={colorTokens.burntOrange}
                strokeWidth={2.5}
                fill="url(#inquiriesAreaFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-[22px] border border-ink/10 bg-white p-6 shadow-[0_12px_32px_-24px_rgba(17,17,17,0.2)] sm:p-7 lg:col-span-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-ink/10 pb-4">
          <div>
            <p className="kicker text-ink/65">Nursery Milestones</p>
            <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-ink">
              Placements by Month
            </h2>
          </div>
          <span className="rounded-full bg-cream px-3.5 py-1 font-sans text-lg font-bold text-ink tabular-ledger">
            {totalPlacements}
          </span>
        </div>
        <div className="mt-6 h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={placementsChart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid stroke="#E9E4DB" strokeDasharray="3 4" vertical={false} />
              <XAxis
                dataKey="month"
                stroke={colorTokens.ink}
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#E9E4DB" }}
              />
              <YAxis
                allowDecimals={false}
                stroke={colorTokens.ink}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: colorTokens.ink,
                  border: "none",
                  borderRadius: "12px",
                  color: colorTokens.cream,
                  fontSize: "12px",
                  boxShadow: "0 14px 30px -12px rgba(17,17,17,0.35)",
                }}
                itemStyle={{ color: colorTokens.cream }}
                labelStyle={{ color: colorTokens.creamSubtle, marginBottom: "2px" }}
              />
              <Bar
                dataKey="count"
                name="Placements"
                fill={colorTokens.ink}
                radius={[8, 8, 2, 2]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
