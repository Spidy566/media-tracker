export default function MediaDetailLoading() {
  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Top backdrop placeholder */}
      <div className="h-56 sm:h-72 w-full bg-card/60 border-b border-border animate-pulse" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 -mt-28 sm:-mt-36 relative z-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
          {/* Left column: Poster + Log card skeleton */}
          <div className="w-full lg:w-72 shrink-0 space-y-4">
            <div className="hidden lg:block aspect-2/3 w-full rounded-2xl bg-card border border-border animate-pulse" />
            <div className="h-36 w-full rounded-2xl bg-card border border-border animate-pulse" />
          </div>

          {/* Right column: Title, pills, overview skeleton */}
          <div className="flex-1 min-w-0 space-y-6 pt-2">
            <div className="space-y-3">
              <div className="h-4 w-32 rounded-lg bg-muted animate-pulse" />
              <div className="h-10 sm:h-14 w-3/4 rounded-xl bg-muted animate-pulse" />
              <div className="flex gap-2 pt-1">
                <div className="h-7 w-20 rounded-full bg-card border border-border animate-pulse" />
                <div className="h-7 w-24 rounded-full bg-card border border-border animate-pulse" />
              </div>
            </div>

            <div className="space-y-2.5 max-w-3xl">
              <div className="h-4 w-full rounded-lg bg-muted/70 animate-pulse" />
              <div className="h-4 w-5/6 rounded-lg bg-muted/70 animate-pulse" />
              <div className="h-4 w-2/3 rounded-lg bg-muted/70 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
