"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

export type LibraryTabType = "all" | "want_to" | "doing" | "done";
export type LibraryMediumFilter = "all" | "movie" | "tv" | "game";

interface LibraryEmptyStateProps {
  totalEntries: number;
  activeTab: LibraryTabType;
  mediumFilter: LibraryMediumFilter;
  searchQuery: string;
  matchesAcrossAllCount?: number;
  onOpenSearch: () => void;
  onClearFilters: () => void;
  onTabChange: (tab: LibraryTabType) => void;
}

const MEDIUM_LABELS: Record<Exclude<LibraryMediumFilter, "all">, string> = {
  movie: "movies",
  tv: "TV series",
  game: "games",
};

const SECONDARY_BUTTON_CLASS =
  "px-3.5 py-2 rounded-lg border border-input bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring";

const PRIMARY_BUTTON_CLASS =
  "px-3.5 py-2 rounded-lg bg-brand hover:opacity-90 text-brand-foreground text-xs font-bold transition-opacity cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * Empty state views for Library: brand new library, no search matches, or empty status/medium tab.
 */
export function LibraryEmptyState({
  totalEntries,
  activeTab,
  mediumFilter,
  searchQuery,
  matchesAcrossAllCount = 0,
  onOpenSearch,
  onClearFilters,
  onTabChange,
}: LibraryEmptyStateProps) {
  if (totalEntries === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="size-10 grid place-items-center rounded-lg bg-card border border-border text-muted-foreground">
            <Plus className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-foreground">Your Library is empty</h2>
          <p className="text-xs text-muted-foreground max-w-xs">
            Add your first movie, show, or game to start tracking.
          </p>
          <button
            type="button"
            onClick={onOpenSearch}
            className={`mt-2 inline-flex items-center gap-2 ${PRIMARY_BUTTON_CLASS}`}
          >
            <Plus className="size-3.5 stroke-[2.5]" aria-hidden="true" />
            <span>Add something</span>
          </button>
        </div>
      </div>
    );
  }

  if (searchQuery.trim().length > 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-sm font-semibold text-foreground">
            No results for &ldquo;{searchQuery.trim()}&rdquo;
          </h2>
          <p className="text-xs text-muted-foreground max-w-xs">
            {matchesAcrossAllCount > 0
              ? `Found ${matchesAcrossAllCount} ${matchesAcrossAllCount === 1 ? "match" : "matches"} in other tabs.`
              : "Try searching the full catalog or clearing your active filters."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            {matchesAcrossAllCount > 0 && (
              <button
                type="button"
                onClick={() => onTabChange("all")}
                className={PRIMARY_BUTTON_CLASS}
              >
                Show {matchesAcrossAllCount} in All
              </button>
            )}
            <button type="button" onClick={onClearFilters} className={SECONDARY_BUTTON_CLASS}>
              Clear filters
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className={matchesAcrossAllCount > 0 ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS}
            >
              Search Tracklist
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mediumFilter !== "all") {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-sm font-semibold text-foreground">
            No {MEDIUM_LABELS[mediumFilter]} here
          </h2>
          <p className="text-xs text-muted-foreground max-w-xs">
            Switch back to All Media to view your other tracked titles.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className={`mt-2 ${SECONDARY_BUTTON_CLASS}`}
          >
            Reset medium filter
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-20 flex flex-col items-center justify-center text-center">
      <div className="flex flex-col items-center gap-3">
        {activeTab !== "all" && (
          <span
            aria-hidden="true"
            className="size-8 grid place-items-center rounded-lg bg-card border border-border"
          >
            {activeTab === "want_to" && <span className="size-2.5 rounded-full bg-status-queue" />}
            {activeTab === "doing" && <span className="size-2.5 rounded-full bg-status-doing" />}
            {activeTab === "done" && <span className="size-2.5 rounded-full bg-status-done" />}
          </span>
        )}

        <h2 className="text-sm font-semibold text-foreground">
          {activeTab === "want_to" && "Your queue is empty"}
          {activeTab === "doing" && "Nothing in progress right now"}
          {activeTab === "done" && "Nothing finished yet"}
          {activeTab === "all" && "No titles found"}
        </h2>

        <p className="text-xs text-muted-foreground max-w-xs">
          {activeTab === "want_to" && "Find movies, TV series, or games to queue up next."}
          {activeTab === "doing" && "Pick something from your Queue and start watching or playing."}
          {activeTab === "done" && "Titles you complete will appear here with your ratings."}
          {activeTab === "all" && "Add a title to start tracking."}
        </p>

        {activeTab === "doing" && (
          <button
            type="button"
            onClick={() => onTabChange("want_to")}
            className={`mt-2 ${SECONDARY_BUTTON_CLASS}`}
          >
            Go to Queue
          </button>
        )}

        {activeTab === "done" && (
          <button
            type="button"
            onClick={() => onTabChange("doing")}
            className={`mt-2 ${SECONDARY_BUTTON_CLASS}`}
          >
            Go to In Progress
          </button>
        )}

        {activeTab === "want_to" && (
          <Link href="/explore" className={`mt-2 ${PRIMARY_BUTTON_CLASS}`}>
            Browse and add
          </Link>
        )}
      </div>
    </div>
  );
}
