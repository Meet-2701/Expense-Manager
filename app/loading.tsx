import { SiteHeader } from "@/components/site-header";

export default function MonthsLoading() {
  return (
    <>
      <SiteHeader />
      <section className="mt-8" aria-busy="true" aria-label="Loading months">
        <div className="h-4 w-20 animate-pulse rounded-md bg-rule/60" />
        <div className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between gap-5 py-4">
              <div className="space-y-2">
                <div className="h-4 w-32 animate-pulse rounded-md bg-rule/70" />
                <div className="h-3 w-40 animate-pulse rounded-md bg-rule/50" />
              </div>
              <div className="h-5 w-20 animate-pulse rounded-md bg-rule/70" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
