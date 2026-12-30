import { SiteHeader } from "@/components/site-header";
import { Skeleton, SkeletonCard, SkeletonRow } from "@/components/skeleton";

export default function GroupDetailLoading() {
  return (
    <>
      <SiteHeader />
      <div className="mt-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted">Group</p>
          <Skeleton className="mt-2 h-7 w-40 rounded-lg" />
        </div>
        <Skeleton className="h-9 w-24 rounded-xl" />
      </div>

      <SkeletonCard
        aria-busy="true"
        aria-label="Loading group entries"
        className="mt-6 grid grid-cols-3 divide-x divide-rule/70"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="px-4 py-4 first:pl-0 last:pr-0 space-y-2">
            <Skeleton className="h-3 w-8 rounded" />
            <Skeleton className="h-4 w-16 rounded" />
          </div>
        ))}
      </SkeletonCard>

      <section className="mt-8">
        <Skeleton className="h-3.5 w-20 rounded" />
        <SkeletonCard className="mt-3 divide-y divide-rule/70">
          {[0, 1, 2, 3, 4].map((i) => (
            <SkeletonRow key={i} leftWidth="w-36" rightWidth="w-16" />
          ))}
        </SkeletonCard>
      </section>
    </>
  );
}
