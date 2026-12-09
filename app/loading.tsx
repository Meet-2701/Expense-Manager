import { SiteHeader } from "@/components/site-header";
import { SkeletonCard, SkeletonRow } from "@/components/skeleton";

export default function MonthsLoading() {
  return (
    <>
      <SiteHeader />
      <section className="mt-8" aria-busy="true" aria-label="Loading months">
        <div className="h-4 w-20 animate-pulse rounded-md bg-rule/60" />
        <SkeletonCard className="mt-3 divide-y divide-rule/70">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonRow key={i} leftWidth="w-32" rightWidth="w-20" />
          ))}
        </SkeletonCard>
      </section>
    </>
  );
}