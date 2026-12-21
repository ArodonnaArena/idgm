export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-lg bg-muted" />
      <div className="space-y-4"><div className="h-10 w-3/4 animate-pulse rounded bg-muted" /><div className="h-8 w-40 animate-pulse rounded bg-muted" /><div className="h-40 animate-pulse rounded bg-muted" /></div>
    </div>
  );
}
