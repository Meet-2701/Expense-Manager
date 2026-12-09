import { SiteHeader } from "@/components/site-header";

export default function AnalysisLoading() {
  return (
    <>
      <SiteHeader />
      <div className="mt-8 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
          Where it went
        </h1>
        <div className="h-9 w-36 animate-pulse rounded-full bg-rule/60" />
      </div>

      <div
        aria-busy="true"
        aria-label="Loading analysis"
        className="glass-card mt-6 grid grid-cols-3 divide-x divide-rule/70 rounded-2xl px-4"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="px-4 py-4 first:pl-0 last:pr-0">
            <div className="h-3 w-8 animate-pulse rounded bg-rule/50" />
            <div className="mt-2 h-4 w-16 animate-pulse rounded bg-rule/70" />
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div className="h-3.5 w-28 animate-pulse rounded bg-rule/50" />
        <div className="h-3.5 w-24 animate-pulse rounded bg-rule/60" />
      </div>

      <div className="glass-card mt-3 h-[260px] animate-pulse rounded-2xl p-4" />
    </>
  );
}
