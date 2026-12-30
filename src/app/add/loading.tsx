import { SiteHeader } from "@/components/site-header";
import { Skeleton, SkeletonCard } from "@/components/skeleton";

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

      <SkeletonCard
        aria-busy="true"
        aria-label="Loading form"
        className="mt-3 space-y-4 rounded-[20px]"
      >
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-8 w-16 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </SkeletonCard>
    </>
  );
}