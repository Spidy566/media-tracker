"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Film, Gamepad2, Layers, Tv } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AnchorChip } from "@/components/explore/anchor-chip";
import { ExploreSpinner } from "@/components/explore/explore-spinner";
import { MediaCard, type MediaStatus } from "@/components/media-card";
import { MediaGrid } from "@/components/media-grid";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import { getGenresForType } from "@/lib/genres";
import { getStatusVerb } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { UnifiedSearchResult } from "@/types/search";

type MediaTypeFilter = "all" | "movie" | "tv" | "game";
type SortOption = "popular" | "top_rated" | "upcoming";

const MEDIA_TYPE_OPTIONS: Array<{
  id: MediaTypeFilter;
  label: string;
  icon: typeof Layers;
}> = [
  { id: "all", label: "All", icon: Layers },
  { id: "movie", label: "Movies", icon: Film },
  { id: "tv", label: "TV", icon: Tv },
  { id: "game", label: "Games", icon: Gamepad2 },
];

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: "popular", label: "Popular" },
  { id: "top_rated", label: "Top Rated" },
  { id: "upcoming", label: "Upcoming" },
];

interface TrackedItem {
  id: string;
  status: MediaStatus;
}

interface ExploreClientProps {
  initialTitles: UnifiedSearchResult[];
  initialTrackedMap?: Record<string, TrackedItem>;
}

function parseMediaType(raw: string | null): MediaTypeFilter {
  if (raw === "movie" || raw === "tv" || raw === "game") return raw;
  return "all";
}

function parseSortOption(raw: string | null): SortOption {
  if (raw === "top_rated" || raw === "upcoming") return raw;
  return "popular";
}

function ExploreFilterBar({
  mediaType,
  sortBy,
  selectedGenre,
  availableGenres,
  totalResults,
  isFetching,
  onMediaTypeChange,
  onSortChange,
  onGenreChange,
}: {
  mediaType: MediaTypeFilter;
  sortBy: SortOption;
  selectedGenre: string | null;
  availableGenres: string[];
  totalResults?: number;
  isFetching: boolean;
  onMediaTypeChange: (type: MediaTypeFilter) => void;
  onSortChange: (sort: SortOption) => void;
  onGenreChange: (genre: string | null) => void;
}) {
  return (
    <div className="sticky top-20 z-20 bg-background/85 backdrop-blur-md border-b border-border transition-colors">
      {/* Thin top loading bar during filter changes or related fetching */}
      {isFetching && (
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-0.5 bg-brand/20 overflow-hidden"
        >
          <div className="h-full bg-brand animate-hero-progress w-full" />
        </div>
      )}

      <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12 py-3 space-y-2.5">
        {/* Row 1: Media Type segmented control + Sort pills */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none pb-0.5">
            <div className="flex items-center bg-card border border-border p-1 rounded-xl shrink-0 shadow-2xs">
              {MEDIA_TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isActive = mediaType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onMediaTypeChange(opt.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer",
                      isActive
                        ? "bg-muted text-foreground font-semibold shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {mediaType !== "all" && (
              <div className="flex items-center gap-1.5 shrink-0 animate-in fade-in duration-200">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono mr-1 hidden sm:inline">
                  Sort
                </span>
                {SORT_OPTIONS.map((s) => {
                  const isSelected = sortBy === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSortChange(s.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer shrink-0 border",
                        isSelected
                          ? "bg-foreground text-background border-foreground font-semibold shadow-2xs"
                          : "bg-card/70 text-muted-foreground hover:text-foreground border-border hover:bg-card",
                      )}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {mediaType !== "all" && totalResults !== undefined && (
            <div className="hidden md:flex items-center text-xs text-muted-foreground font-mono tabular-nums shrink-0">
              <span>{totalResults.toLocaleString()} titles</span>
            </div>
          )}
        </div>

        {/* Row 2: Genre filter pills */}
        {mediaType !== "all" && availableGenres.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 animate-in fade-in duration-200">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono mr-1 shrink-0 hidden sm:inline">
              Genre
            </span>
            <button
              type="button"
              aria-pressed={selectedGenre === null}
              onClick={() => onGenreChange(null)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer shrink-0 border",
                selectedGenre === null
                  ? "bg-foreground text-background border-foreground font-semibold shadow-2xs"
                  : "bg-card/60 text-muted-foreground hover:text-foreground border-border hover:bg-card",
              )}
            >
              All Genres
            </button>
            {availableGenres.map((genre) => {
              const isSelected = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onGenreChange(isSelected ? null : genre)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer shrink-0 border",
                    isSelected
                      ? "bg-foreground text-background border-foreground font-semibold shadow-2xs"
                      : "bg-card/60 text-muted-foreground hover:text-foreground border-border hover:bg-card",
                  )}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function ExploreClient({ initialTitles, initialTrackedMap = {} }: ExploreClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const mediaType = parseMediaType(searchParams.get("type"));
  const sortBy = parseSortOption(searchParams.get("sort"));
  const availableGenres = mediaType === "all" ? [] : getGenresForType(mediaType);
  const rawGenre = searchParams.get("genre");
  const selectedGenre = rawGenre && availableGenres.includes(rawGenre) ? rawGenre : null;

  const [anchoredItem, setAnchoredItem] = useState<UnifiedSearchResult | null>(null);
  const [anchoredTitles, setAnchoredTitles] = useState<UnifiedSearchResult[]>([]);
  const [loadingAnchorTitle, setLoadingAnchorTitle] = useState<string | null>(null);

  const [prevInitialMap, setPrevInitialMap] = useState(initialTrackedMap);
  const [trackedMap, setTrackedMap] = useState(initialTrackedMap);
  if (prevInitialMap !== initialTrackedMap) {
    setPrevInitialMap(initialTrackedMap);
    setTrackedMap(initialTrackedMap);
  }

  const anchorAbortRef = useRef<AbortController | null>(null);
  const anchorRequestIdRef = useRef(0);

  const clearAnchor = useCallback(() => {
    anchorAbortRef.current?.abort();
    anchorAbortRef.current = null;
    setLoadingAnchorTitle(null);
    setAnchoredItem(null);
    setAnchoredTitles([]);
  }, []);

  useEffect(() => {
    return () => {
      anchorAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!anchoredItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        clearAnchor();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [anchoredItem, clearAnchor]);

  const updateUrl = (next: {
    type?: MediaTypeFilter;
    sort?: SortOption;
    genre?: string | null;
  }) => {
    const nextType = next.type !== undefined ? next.type : mediaType;
    const nextSort = next.sort !== undefined ? next.sort : sortBy;
    const nextGenre = next.genre !== undefined ? next.genre : selectedGenre;

    const sp = new URLSearchParams();
    if (nextType !== "all") sp.set("type", nextType);
    if (nextType !== "all" && nextSort !== "popular") sp.set("sort", nextSort);
    if (nextType !== "all" && nextGenre) sp.set("genre", nextGenre);

    const qs = sp.toString();
    router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    if (anchoredItem || loadingAnchorTitle) {
      clearAnchor();
    }
  };

  // Infinite query for type/sort/genre exploration
  const {
    data: discoverData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetching,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ["discover", mediaType, sortBy, selectedGenre],
    queryFn: async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        type: mediaType,
        sort: sortBy,
        page: String(pageParam),
      });
      if (selectedGenre) {
        params.set("genre", selectedGenre);
      }
      const res = await fetch(`/api/discover?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to load titles");
      }
      return res.json() as Promise<{
        results: UnifiedSearchResult[];
        page: number;
        totalPages: number;
        totalResults: number;
      }>;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled: mediaType !== "all" && !anchoredItem,
    staleTime: 1000 * 60 * 5,
  });

  const displayedTitles =
    anchoredItem && anchoredTitles.length > 0
      ? anchoredTitles
      : mediaType === "all"
        ? initialTitles
        : (discoverData?.pages.flatMap((page) => page.results) ?? []);

  // Anchor selection flow backed by React Query cache + AbortController
  const handleAnchor = async (item: UnifiedSearchResult) => {
    if (anchoredItem?.externalId === item.externalId) {
      clearAnchor();
      return;
    }

    anchorAbortRef.current?.abort();
    const controller = new AbortController();
    anchorAbortRef.current = controller;
    const requestId = ++anchorRequestIdRef.current;

    setLoadingAnchorTitle(item.title);

    try {
      const related = await queryClient.fetchQuery({
        queryKey: ["discover-related", item.externalId],
        queryFn: async ({ signal }) => {
          const mergedSignal = signal
            ? AbortSignal.any([signal, controller.signal])
            : controller.signal;
          const res = await fetch(
            `/api/discover/related?externalId=${encodeURIComponent(item.externalId)}`,
            { signal: mergedSignal },
          );
          if (!res.ok) {
            throw new Error("Failed to load related media");
          }
          const data = await res.json();
          return Array.isArray(data?.results) ? (data.results as UnifiedSearchResult[]) : [];
        },
        staleTime: 1000 * 60 * 5,
      });

      if (anchorRequestIdRef.current !== requestId || controller.signal.aborted) {
        return;
      }

      if (related.length === 0) {
        toast("No related titles found", {
          description: `Couldn't find similar items for "${item.title}".`,
        });
        return;
      }

      setAnchoredItem(item);
      setAnchoredTitles([item, ...related.filter((r) => r.externalId !== item.externalId)]);
    } catch (err) {
      if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
        return;
      }
      console.error("Related fetch error:", err);
      toast.error("Failed to load related titles");
    } finally {
      if (anchorRequestIdRef.current === requestId) {
        setLoadingAnchorTitle(null);
      }
    }
  };

  // Status & removal mutations via shared hook
  const { logEntry, removeEntry } = useEntryMutations<UnifiedSearchResult, UnifiedSearchResult>({
    onLogSuccess: (data, variables) => {
      const item = variables.meta;
      if (!item) return;
      const entryId = (data as { entry?: { id?: string } } | undefined)?.entry?.id;
      if (entryId) {
        setTrackedMap((prev) => ({
          ...prev,
          [item.externalId]: {
            id: entryId,
            status: variables.status,
          },
        }));
      }
      toast.success(getStatusVerb(variables.status), { description: item.title });
    },
    onRemoveSuccess: (_, variables) => {
      const item = variables.meta;
      if (!item) return;
      setTrackedMap((prev) => {
        const next = { ...prev };
        delete next[item.externalId];
        return next;
      });
      toast.success("Removed from library", {
        description: item.title,
      });
    },
  });

  const handleRemoveItem = (item: UnifiedSearchResult) => {
    const tracked = trackedMap[item.externalId];
    if (!tracked?.id) return;
    removeEntry({ id: tracked.id, title: item.title, meta: item });
  };

  const handleStatusChange = (item: UnifiedSearchResult, status: MediaStatus) => {
    if (trackedMap[item.externalId]?.status === status) {
      handleRemoveItem(item);
      return;
    }
    logEntry({
      media: {
        externalId: item.externalId,
        mediaType: item.mediaType,
        title: item.title,
        releaseYear: item.releaseYear,
        posterUrl: item.posterUrl,
        creator: item.creator,
        summary: item.summary,
        genres: item.genres,
      },
      status,
      meta: item,
    });
  };

  const isInitialLoading = mediaType !== "all" && !anchoredItem && isLoading;

  return (
    <div className="relative w-full flex-1">
      <ExploreFilterBar
        mediaType={mediaType}
        sortBy={sortBy}
        selectedGenre={selectedGenre}
        availableGenres={availableGenres}
        totalResults={discoverData?.pages[0]?.totalResults}
        isFetching={isFetching || Boolean(loadingAnchorTitle)}
        onMediaTypeChange={(type) => updateUrl({ type, genre: null })}
        onSortChange={(sort) => updateUrl({ sort })}
        onGenreChange={(genre) => updateUrl({ genre })}
      />

      {/* Loading overlay for related titles fetch */}
      {loadingAnchorTitle && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <ExploreSpinner size={48} />
          <span className="text-[13px] text-foreground font-medium tracking-wide mt-4">
            Finding related titles for {loadingAnchorTitle}...
          </span>
        </div>
      )}

      {/* Main Poster Wall or Loading/Empty state */}
      {isInitialLoading ? (
        <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
          <ExploreSpinner size={40} />
          <span className="text-xs text-muted-foreground mt-4 font-mono tracking-wide">
            Loading {mediaType === "movie" ? "movies" : mediaType === "tv" ? "TV series" : "games"}
            ...
          </span>
        </div>
      ) : displayedTitles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center px-4">
          <p className="text-base font-semibold text-foreground">No titles found</p>
          <p className="text-xs text-muted-foreground mt-1.5 max-w-sm">
            No items matched your selected filters. Try choosing a different genre or sort option.
          </p>
        </div>
      ) : (
        <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12 pt-6 pb-28 sm:pb-24">
          <MediaGrid>
            {displayedTitles.map((item) => {
              const isAnchored = anchoredItem?.externalId === item.externalId;
              const currentStatus = trackedMap[item.externalId]?.status ?? null;

              return (
                <MediaCard
                  key={item.externalId}
                  title={item.title}
                  mediaType={item.mediaType}
                  posterUrl={item.posterUrl}
                  releaseYear={item.releaseYear}
                  currentStatus={currentStatus}
                  isAnchored={isAnchored}
                  onAnchor={() => handleAnchor(item)}
                  href={getMediaHref(item)}
                  allowedStatuses={["want_to", "doing", "done"]}
                  onQuickStatus={(status) => handleStatusChange(item, status)}
                  onRemove={currentStatus ? () => handleRemoveItem(item) : undefined}
                />
              );
            })}
          </MediaGrid>

          {/* Pagination / Load More button */}
          {mediaType !== "all" && !anchoredItem && hasNextPage && (
            <div className="flex justify-center pt-8 pb-4">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold transition disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-2xs"
              >
                {isFetchingNextPage ? (
                  <>
                    <ExploreSpinner size={16} />
                    <span>Loading more...</span>
                  </>
                ) : (
                  <span>Load More</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Bottom-Center Anchor Chip */}
      {anchoredItem && <AnchorChip item={anchoredItem} onClear={clearAnchor} />}
    </div>
  );
}
