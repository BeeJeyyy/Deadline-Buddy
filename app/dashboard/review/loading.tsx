import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/shared/skeleton";

export default function ReviewLoading() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <PageHeader title="Reviews" />
      <div className="mx-auto w-full max-w-3xl space-y-3 px-4 py-5 sm:p-6 lg:p-7">
        <Skeleton className="h-4 w-36" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl border px-4 py-3.5">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}