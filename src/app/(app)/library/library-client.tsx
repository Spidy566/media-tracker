"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MediaCard, type MediaStatus } from "@/components/media-card";
import { useDebounce } from "@/hooks/use-debounce";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import { useSearchModal } from "@/hooks/use-search-modal";
import { getMediaTypeLabel, getStatusLabel } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { LibraryEntry } from "@/types/entry";
import {
  LibraryEmptyState,
  type LibraryMediumFilter as MediumFilter,
  type LibraryTabType as TabType,
} from "./_components/library-empty-state";
import { LibraryPagination } from "./_components/library-pagination";
import {
  LibraryToolbar,
  type LibrarySortOption as SortOption,
} from "./_components/library-toolbar";

interface LibraryClientProps {
  initialEntries: LibraryEntry[];
}

const PAGE_SIZE = 48;

function parseTab(raw: string | null): TabType {
  if (raw === "want_to" || raw === "doing" || raw === "done") return raw;
  return "all";
}

function parseMedium(raw: string | null): MediumFilter {
  if (raw === "movie" || raw === "tv" || raw === "game") return raw;
  return "all";
}

function parseSort(raw: string | null): SortOption {
  if (raw === "rating" || raw === "year" || raw === "title") return raw;
  return "updated";
}

function parsePage(raw: string | null): number {
  const parsed = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
}

function buildLibraryUrl(
  tab: TabType,
  medium: MediumFilter,
  sort: SortOption,
  query: string,
  page = 1,
) {
  const params = new URLSearchParams();
  if (tab !== "all") params.set("status", tab);
  if (medium !== "all") params.set("medium", medium);
  if (sort !== "updated") params.set("sort", sort);
  if (query.trim()) params.set("q", query.trim());
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  return qs ? `/library?${qs}` : "/library";
}

function matchesSearchQuery(entry: LibraryEntry, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (entry.media.title.toLowerCase().includes(normalizedQuery)) return true;
  return Boolean(entry.media.creator?.toLowerCase().includes(normalizedQuery));
}

function buildCardSubtitle(entry: LibraryEntry, activeTab: TabType): string {
  const parts: string[] = [getMediaTypeLabel(entry.media.mediaType)];
  if (activeTab === "all") {
    const label = entry.status === "doing" ? "Active" : getStatusLabel(entry.status);
    parts.push(label);
  } else if (entry.media.releaseYear) {
    parts.push(String(entry.media.releaseYear));
  }
  if (entry.rating) {
    parts.push(`★ ${entry.rating}`);
  }
  return parts.join(" · ");
}

export function LibraryClient({ initialEntries }: LibraryClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const fadeTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const { openSearch } = useSearchModal();

  const activeTab = parseTab(searchParams.get("status"));
  const mediumFilter = parseMedium(searchParams.get("medium"));
  const sortBy = parseSort(searchParams.get("sort"));
  const urlQuery = searchParams.get("q") || "";
  const rawPage = parsePage(searchParams.get("page"));

  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchInput, setSearchInput] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchInput(urlQuery);
  }
  const debouncedSearch = useDebounce(searchInput, 250);

  const [prevInitialEntries, setPrevInitialEntries] = useState(initialEntries);
  const [entries, setEntries] = useState<LibraryEntry[]>(initialEntries);
  if (prevInitialEntries !== initialEntries) {
    setPrevInitialEntries(initialEntries);
    setEntries(initialEntries);
  }
  const [fadingEntryIds, setFadingEntryIds] = useState<Set<string>>(new Set());

  // Clean up any pending fade timers on unmount
  useEffect(() => {
    const timers = fadeTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  // Sync debounced search text into URL without running router.replace on every keystroke
  useEffect(() => {
    const trimmedDebounced = debouncedSearch.trim();
    if (trimmedDebounced === urlQuery.trim()) return;
    router.replace(buildLibraryUrl(activeTab, mediumFilter, sortBy, trimmedDebounced, 1), {
      scroll: false,
    });
  }, [debouncedSearch, urlQuery, activeTab, mediumFilter, sortBy, router]);

  // Global '/' keyboard shortcut to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const clearFadeTimer = (id: string) => {
    const existing = fadeTimersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      fadeTimersRef.current.delete(id);
    }
  };

  const clearFadingState = (id: string) => {
    setFadingEntryIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const rollbackEntries = (id?: string) => {
    if (id) {
      clearFadeTimer(id);
      clearFadingState(id);
    }
    setEntries(initialEntries);
  };

  // Quick status progression & removal mutations with optimistic fade, rollback, and lossless Undo toast
  const { logEntry, removeEntry } = useEntryMutations<
    { previousStatus?: MediaStatus | null; entryId?: string; isUndo?: boolean },
    LibraryEntry
  >({
    onLogMutate: ({ media, status }) => {
      const matchesCurrentTab = activeTab === "all" || activeTab === status;
      const matched = entries.find((e) => e.media.externalId === media.externalId);

      if (matched && !matchesCurrentTab) {
        clearFadeTimer(matched.id);
        setFadingEntryIds((prev) => new Set(prev).add(matched.id));
        const timer = setTimeout(() => {
          fadeTimersRef.current.delete(matched.id);
          setEntries((prev) =>
            prev.map((e) =>
              e.media.externalId === media.externalId
                ? { ...e, status, updatedAt: new Date().toISOString() }
                : e,
            ),
          );
          clearFadingState(matched.id);
        }, 300);
        fadeTimersRef.current.set(matched.id, timer);
      } else {
        if (matched) {
          clearFadeTimer(matched.id);
          clearFadingState(matched.id);
        }
        setEntries((prev) =>
          prev.map((e) =>
            e.media.externalId === media.externalId
              ? { ...e, status, updatedAt: new Date().toISOString() }
              : e,
          ),
        );
      }
    },
    onLogError: (_, variables) => {
      rollbackEntries(variables.meta?.entryId);
    },
    onLogSuccess: (_, variables) => {
      const targetLabel = getStatusLabel(variables.status);
      toast(`Moved to ${targetLabel}.`, {
        description: variables.media.title,
        duration: 5000,
        action:
          !variables.meta?.isUndo && variables.meta?.previousStatus
            ? {
                label: "Undo",
                onClick: () => {
                  logEntry({
                    media: variables.media,
                    status: variables.meta?.previousStatus as MediaStatus,
                    rating: variables.rating,
                    reviewNote: variables.reviewNote,
                    meta: {
                      previousStatus: variables.status,
                      entryId: variables.meta?.entryId,
                      isUndo: true,
                    },
                  });
                },
              }
            : undefined,
      });
    },
    onRemoveMutate: ({ id }) => {
      clearFadeTimer(id);
      setFadingEntryIds((prev) => new Set(prev).add(id));
      const timer = setTimeout(() => {
        fadeTimersRef.current.delete(id);
        setEntries((prev) => prev.filter((e) => e.id !== id));
        clearFadingState(id);
      }, 300);
      fadeTimersRef.current.set(id, timer);
    },
    onRemoveError: (_, variables) => {
      rollbackEntries(variables.id);
    },
    onRemoveSuccess: (_, variables) => {
      const entry = variables.meta;
      toast("Removed from library.", {
        description: entry?.media.title,
        duration: 5000,
        action: entry
          ? {
              label: "Undo",
              onClick: () => {
                logEntry({
                  media: entry.media,
                  status: entry.status,
                  rating: entry.rating,
                  reviewNote: entry.reviewNote ?? null,
                  meta: { isUndo: true },
                });
              },
            }
          : undefined,
      });
    },
  });

  // Single-pass counts for tabs and medium filter
  const tabCounts: Record<TabType, number> = { all: 0, want_to: 0, doing: 0, done: 0 };
  const mediumCounts: Record<MediumFilter, number> = { all: 0, movie: 0, tv: 0, game: 0 };

  for (const e of entries) {
    if (mediumFilter === "all" || e.media.mediaType === mediumFilter) {
      tabCounts.all += 1;
      if (e.status === "want_to" || e.status === "doing" || e.status === "done") {
        tabCounts[e.status] += 1;
      }
    }
    if (activeTab === "all" || e.status === activeTab) {
      mediumCounts.all += 1;
      mediumCounts[e.media.mediaType] += 1;
    }
  }

  // Filter and sort entries using immediate searchInput for crisp typing
  const normalizedQuery = searchInput.trim().toLowerCase();
  const filteredEntries = entries
    .filter((e) => {
      if (activeTab !== "all" && e.status !== activeTab) return false;
      if (mediumFilter !== "all" && e.media.mediaType !== mediumFilter) return false;
      return matchesSearchQuery(e, normalizedQuery);
    })
    .sort((a, b) => {
      if (sortBy === "rating") {
        const diff = (b.rating ?? 0) - (a.rating ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      if (sortBy === "year") {
        const diff = (b.media.releaseYear ?? 0) - (a.media.releaseYear ?? 0);
        if (diff !== 0) return diff;
        return a.media.title.localeCompare(b.media.title);
      }
      if (sortBy === "title") {
        return a.media.title.localeCompare(b.media.title);
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  // When searching inside a status tab with zero hits here, count matches across all statuses
  const matchesAcrossAllCount =
    filteredEntries.length === 0 && normalizedQuery && activeTab !== "all"
      ? entries.filter(
          (e) =>
            (mediumFilter === "all" || e.media.mediaType === mediumFilter) &&
            matchesSearchQuery(e, normalizedQuery),
        ).length
      : 0;

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const currentPage = Math.min(rawPage, totalPages);

  // Paginated items slice (48 items per page)
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedEntries = filteredEntries.slice(startIndex, startIndex + PAGE_SIZE);

  const handleTabChange = (tabId: TabType) => {
    router.replace(buildLibraryUrl(tabId, mediumFilter, sortBy, searchInput, 1), {
      scroll: false,
    });
  };

  const handleMediumChange = (newMedium: MediumFilter) => {
    router.replace(buildLibraryUrl(activeTab, newMedium, sortBy, searchInput, 1), {
      scroll: false,
    });
  };

  const handleSortChange = (newSort: SortOption) => {
    router.replace(buildLibraryUrl(activeTab, mediumFilter, newSort, searchInput, 1), {
      scroll: false,
    });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    router.replace(buildLibraryUrl(activeTab, "all", sortBy, "", 1), { scroll: false });
  };

  const handlePageChange = (newPage: number) => {
    const validPage = Math.max(1, Math.min(newPage, totalPages));
    router.replace(buildLibraryUrl(activeTab, mediumFilter, sortBy, searchInput, validPage), {
      scroll: false,
    });

    if (gridContainerRef.current) {
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const rect = gridContainerRef.current.getBoundingClientRect();
      const targetScrollY = window.scrollY + rect.top - 168;

      window.scrollTo({
        top: Math.max(0, targetScrollY),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  };

  const hasActiveFilters = mediumFilter !== "all" || searchInput.trim().length > 0;

  return (
    <div className="space-y-6">
      <LibraryToolbar
        activeTab={activeTab}
        mediumFilter={mediumFilter}
        sortBy={sortBy}
        searchInput={searchInput}
        tabCounts={tabCounts}
        mediumCounts={mediumCounts}
        resultCount={filteredEntries.length}
        hasActiveFilters={hasActiveFilters}
        searchInputRef={searchInputRef}
        onTabChange={handleTabChange}
        onMediumChange={handleMediumChange}
        onSortChange={handleSortChange}
        onSearchChange={setSearchInput}
        onClearFilters={handleClearFilters}
      />

      {/* Empty States OR 48-Item Paginated Grid */}
      <div ref={gridContainerRef} className="min-h-[50vh] scroll-mt-40">
        {filteredEntries.length === 0 ? (
          <LibraryEmptyState
            totalEntries={initialEntries.length}
            activeTab={activeTab}
            mediumFilter={mediumFilter}
            searchQuery={searchInput}
            matchesAcrossAllCount={matchesAcrossAllCount}
            onOpenSearch={openSearch}
            onClearFilters={handleClearFilters}
            onTabChange={handleTabChange}
          />
        ) : (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4 sm:gap-5">
              {paginatedEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    "transition-opacity duration-300",
                    fadingEntryIds.has(entry.id) && "opacity-0 pointer-events-none",
                  )}
                >
                  <MediaCard
                    title={entry.media.title}
                    mediaType={entry.media.mediaType}
                    posterUrl={entry.media.posterUrl}
                    releaseYear={entry.media.releaseYear}
                    subtitle={buildCardSubtitle(entry, activeTab)}
                    currentStatus={entry.status}
                    showStatusDot={false}
                    href={getMediaHref(entry.media)}
                    onQuickStatus={(status) =>
                      logEntry({
                        media: entry.media,
                        status,
                        rating: entry.rating,
                        reviewNote: entry.reviewNote,
                        meta: { previousStatus: entry.status, entryId: entry.id },
                      })
                    }
                    onRemove={() =>
                      removeEntry({
                        id: entry.id,
                        title: entry.media.title,
                        meta: entry,
                      })
                    }
                  />
                </div>
              ))}
            </div>

            <LibraryPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredEntries.length}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
