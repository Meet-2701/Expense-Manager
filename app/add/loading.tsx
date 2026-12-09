import { SiteHeader } from "@/components/site-header";

export default function AddLoading() {
  return (
    <>
      <SiteHeader />
      <div className="mt-4">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">New entry</h1>
        <p className="mt-0.5 text-[12.5px] text-muted">
          Money out or money in — one line at a time.
        </p>
      </div>

      <div
        aria-busy="true"
        aria-label="Loading form"
        className="glass-card mt-3 space-y-4 rounded-[20px] p-4"
      >
        <div className="h-11 w-full animate-pulse rounded-full bg-rule/50" />
        <div className="h-14 w-full animate-pulse rounded-xl bg-rule/40" />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 w-16 animate-pulse rounded-full bg-rule/50" />
          ))}
        </div>
        <div className="h-10 w-full animate-pulse rounded-xl bg-rule/40" />
        <div className="h-10 w-full animate-pulse rounded-xl bg-rule/40" />
        <div className="h-11 w-full animate-pulse rounded-xl bg-rule/60" />
      </div>
    </>
  );
}
