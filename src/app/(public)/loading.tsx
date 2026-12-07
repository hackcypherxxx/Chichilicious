export default function PublicLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="mx-auto max-w-[88rem] space-y-10 px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
    >
      <div className="space-y-4">
        <div className="skeleton-shimmer h-3.5 w-36 rounded-full" />
        <div className="skeleton-shimmer h-12 w-3/4 max-w-xl rounded-2xl" />
        <div className="skeleton-shimmer h-5 w-2/3 max-w-lg rounded-full" />
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="skeleton-shimmer aspect-[4/5] w-full rounded-2xl" />
            <div className="mt-5 space-y-3 px-2 pb-2">
              <div className="skeleton-shimmer h-6 w-2/3 rounded-lg" />
              <div className="skeleton-shimmer h-4 w-1/2 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
