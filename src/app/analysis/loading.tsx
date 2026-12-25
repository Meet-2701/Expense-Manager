import { SiteHeader } from "@/components/site-header";
import { Skeleton, SkeletonCard } from "@/components/skeleton";

export default function AnalysisLoading() {
  return (
    <>
      <SiteHeader />
      <div className="mt-8 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
          Where it went
        </h1>
        <Skeleton className="h-9 w-36 rounded-full" />
      </div>

      <SkeletonCard
        aria-busy="true"
        aria-label="Loading analysis"
        className="mt-6 grid grid-cols-3 divide-x divide-rule/70"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="px-4 py-4 first:pl-0 last:pr-0 space-y-2">
            <Skeleton className="h-3 w-8 rounded" />
            <Skeleton className="h-4 w-16 rounded" />
          </div>
        ))}
      </SkeletonCard>

      <div className="mt-6 flex items-center justify-between">
        <Skeleton className="h-3.5 w-28 rounded" />
        <Skeleton className="h-3.5 w-24 rounded" />
      </div>

      <SkeletonCard className="mt-3 h-[260px]" />
    </>
  );
}