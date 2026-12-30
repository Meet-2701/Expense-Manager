import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { MonthPicker } from "@/components/month-picker";
import { CategoryChart } from "@/components/category-chart";
import {
  cachedCategoryTotals,
  cachedMonths,
  cachedTotalsFor,
} from "@/lib/cached-ledger";
import { formatINR, formatSignedINR } from "@/lib/format";
import { currentMonthKey } from "@/lib/clock";
import { getUserProfile, requireUser } from "@/lib/auth-guard";

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "give" | "get";
}) {
  return (
    <div className="px-4 py-4 first:pl-0 last:pr-0">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd
        className={`mt-1 text-[15px] font-semibold tabular-nums ${
          tone === "give" ? "text-give" : tone === "get" ? "text-get" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await requireUser();
  const { month } = await searchParams;

  const [user, all] = await Promise.all([
    getUserProfile(session.userId),
    cachedMonths(session.userId),
  ]);
  if (!user) redirect("/login");

  const fallback = all.some((item) => item.key === currentMonthKey())
    ? currentMonthKey()
    : all[0]?.key;

  const selected =
    month && all.some((item) => item.key === month)
      ? month
      : fallback ?? currentMonthKey();

  const [totals, data] = await Promise.all([
    cachedTotalsFor(session.userId, selected),
    cachedCategoryTotals(session.userId, selected),
  ]);
  const biggest = data[0];

  const [year, monthNumber] = selected.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const perDay = Math.round(totals.give / daysInMonth);

  return (
    <>
      <SiteHeader user={user} />

      <div className="mt-8 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
          Where it went
        </h1>
        {all.length > 0 ? (
          <MonthPicker months={all.map((item) => item.key)} value={selected} />
        ) : null}
      </div>

      <dl className="glass-card mt-6 grid grid-cols-3 divide-x divide-rule/70 rounded-2xl px-4">
        <Stat label="Out" value={formatINR(totals.give)} tone="give" />
        <Stat label="In" value={formatINR(totals.get)} tone="get" />
        <Stat
          label="Net"
          value={formatSignedINR(totals.net)}
          tone={totals.net >= 0 ? "get" : "give"}
        />
      </dl>

      <div className="mt-6 flex items-baseline justify-between gap-4 text-[13px]">
        <span className="text-muted">Biggest category</span>
        <span className="text-right font-medium">
          {biggest ? `${biggest.name} · ${formatINR(biggest.amount)}` : "—"}
        </span>
      </div>

      {data.length > 0 ? (
        <>
          <div className="glass-card mt-3 rounded-2xl p-4">
            <CategoryChart data={data} />
          </div>
          <p className="mt-2.5 text-right text-[12px] text-muted tabular-nums">
            about {formatINR(perDay)} a day
          </p>
        </>
      ) : (
        <div className="glass-card mt-8 rounded-2xl px-5 py-10 text-center">
          <p className="text-[14px] font-medium">Nothing out this month yet</p>
          <p className="mt-1 text-[13px] text-muted">
            Entries you add will break down here.
          </p>
        </div>
      )}
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
