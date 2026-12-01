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
  onOpenSearch: () => void;
  onClearFilters: () => void;
  onTabChange: (tab: LibraryTabType) => void;
}

const MEDIUM_LABELS: Record<Exclude<LibraryMediumFilter, "all">, string> = {
  movie: "movies",
  tv: "TV series",
  game: "games",
};

/**
 * Empty state views for Library: brand new library, no search matches, or empty status/medium tab.
 */
export function LibraryEmptyState({
  totalEntries,
  activeTab,
  mediumFilter,
  searchQuery,
  onOpenSearch,
  onClearFilters,
  onTabChange,
}: LibraryEmptyStateProps) {
  if (totalEntries === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-center">
        <div className="flex flex-col items-center gap-3">
          <span className="size-10 grid place-items-center rounded-full bg-muted text-muted-foreground">
            <Plus className="size-5" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-foreground">Your Library is empty</h2>
          <p className="text-xs text-muted-foreground max-w-xs">
            Add your first movie, show, or game to start tracking.
          </p>
          <button
            type="button"
            onClick={onOpenSearch}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-semibold transition cursor-pointer shadow-sm"
          >
            <Plus className="size-4 stroke-2" aria-hidden="true" />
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
            No results for &ldquo;{searchQuery}&rdquo;
          </h2>
          <p className="text-xs text-muted-foreground max-w-xs">
            Try searching the catalog or clearing your active filters.
          </p>
          <div className="flex items-center gap-2 mt-2">
            <button
              type="button"
              onClick={onClearFilters}
              className="px-3.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition cursor-pointer"
            >
              Clear filters
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="px-3.5 py-1.5 rounded-lg bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-semibold transition cursor-pointer"
            >
              Search all of Tracklist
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
            className="mt-2 px-4 py-2 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition cursor-pointer"
          >
            Reset Medium to All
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
            className="size-8 grid place-items-center rounded-full bg-card border border-border text-xs"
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
            className="mt-2 px-4 py-2 rounded-lg bg-card hover:bg-muted border border-border text-xs font-medium text-foreground transition cursor-pointer"
          >
            Go to Queue
          </button>
        )}

        {activeTab === "done" && (
          <button
            type="button"
            onClick={() => onTabChange("doing")}
            className="mt-2 px-4 py-2 rounded-lg bg-card hover:bg-muted border border-border text-xs font-medium text-foreground transition cursor-pointer"
          >
            Go to In Progress
          </button>
        )}

        {activeTab === "want_to" && (
          <Link
            href="/explore"
            className="mt-2 px-4 py-2 rounded-lg bg-brand hover:bg-brand/90 text-brand-foreground text-xs font-semibold transition cursor-pointer"
          >
            Browse and add
          </Link>
        )}
      </div>
    </div>
  );
}
