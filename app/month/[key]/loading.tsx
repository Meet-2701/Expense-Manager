import { SiteHeader } from "@/components/site-header";

export default function MonthDetailLoading() {
  return (
    <>
      <SiteHeader />
      <div className="mt-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted">Month</p>
          <div className="mt-2 h-7 w-40 animate-pulse rounded-lg bg-rule/70" />
        </div>
        <div className="h-9 w-24 animate-pulse rounded-xl bg-rule/60" />
      </div>

      <div
        aria-busy="true"
        aria-label="Loading month entries"
        className="glass-card mt-6 grid grid-cols-3 divide-x divide-rule/70 rounded-2xl px-4"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="px-4 py-4 first:pl-0 last:pr-0">
            <div className="h-3 w-8 animate-pulse rounded bg-rule/50" />
            <div className="mt-2 h-4 w-16 animate-pulse rounded bg-rule/70" />
          </div>
        ))}
      </div>

      <section className="mt-8">
        <div className="h-3.5 w-20 animate-pulse rounded bg-rule/50" />
        <div className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-3.5">
              <div className="space-y-2">
                <div className="h-4 w-36 animate-pulse rounded bg-rule/70" />
                <div className="h-3 w-24 animate-pulse rounded bg-rule/50" />
              </div>
              <div className="h-4 w-16 animate-pulse rounded bg-rule/70" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
