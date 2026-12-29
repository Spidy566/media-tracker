"use client";

import { useQuery } from "@tanstack/react-query";
import { Bookmark, Check, Film, Gamepad2, Play, Search, Tv, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { PosterImage } from "@/components/poster-image";
import type { MediaStatus } from "@/db/schema";
import { useDebounce } from "@/hooks/use-debounce";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import { useSearchModal } from "@/hooks/use-search-modal";
import { getMediaTypeLabel } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { UnifiedSearchResult } from "@/types/search";

export type MediaFilterType = "all" | "movie" | "tv" | "game";

const MEDIA_FILTER_OPTIONS = [
  { id: "all", label: "All", icon: Search },
  { id: "movie", label: "Movies", icon: Film },
  { id: "tv", label: "TV Series", icon: Tv },
  { id: "game", label: "Games", icon: Gamepad2 },
] as const;

const FILTER_EMPTY_LABELS: Record<MediaFilterType, string> = {
  all: "",
  movie: " in movies",
  tv: " in TV series",
  game: " in games",
};

const QUICK_STATUS_ACTIONS = [
  {
    status: "want_to",
    title: "Add to Queue",
    icon: Bookmark,
    activeClass: "bg-status-queue/20 text-status-queue border-status-queue/40 font-bold",
  },
  {
    status: "doing",
    title: "In Progress",
    icon: Play,
    activeClass: "bg-status-doing/20 text-status-doing border-status-doing/40 font-bold",
  },
  {
    status: "done",
    title: "Completed",
    icon: Check,
    activeClass: "bg-status-done/20 text-status-done border-status-done/40 font-bold",
  },
] as const;

const TRENDING_SUGGESTIONS = [
  { title: "Dune: Part Two", type: "Movie" },
  { title: "Elden Ring", type: "Game" },
  { title: "Severance", type: "TV" },
  { title: "Arcane", type: "TV" },
  { title: "Cyberpunk 2077", type: "Game" },
  { title: "Shōgun", type: "TV" },
];

export function SearchModal() {
  const router = useRouter();
  const { isOpen, closeSearch, toggleSearch } = useSearchModal();
  const [query, setQuery] = useState("");
  const [mediaFilter, setMediaFilter] = useState<MediaFilterType>("all");
  const [statusOverrides, setStatusOverrides] = useState<Record<string, MediaStatus>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleSearch();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSearch]);

  // Reset ephemeral state on close
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setMediaFilter("all");
      setStatusOverrides({});
      setActiveIndex(0);
    }
  }, [isOpen]);

  const debouncedQuery = useDebounce(query, 300);

  const { data, isLoading, isError, refetch } = useQuery<{
    results: UnifiedSearchResult[];
  }>({
    queryKey: ["search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return { results: [] };
      const res = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`);
      if (!res.ok) {
        throw new Error("Failed to search catalog");
      }
      return res.json();
    },
    enabled: isOpen && debouncedQuery.trim().length > 0,
    staleTime: 30_000,
  });

  const { logEntry, isLogging: isPending } = useEntryMutations({
    onLogSuccess: (_, variables) => {
      setStatusOverrides((prev) => ({
        ...prev,
        [variables.media.externalId]: variables.status,
      }));
    },
  });

  const isQueryActive = query.trim().length > 0;
  const rawResults = data?.results || [];
  const filteredResults = rawResults.filter((item) => {
    if (mediaFilter === "all") return true;
    return item.mediaType === mediaFilter;
  });

  const safeActiveIndex =
    filteredResults.length > 0 ? Math.min(activeIndex, filteredResults.length - 1) : 0;

  useEffect(() => {
    if (!isQueryActive || filteredResults.length === 0) return;
    resultRefs.current[safeActiveIndex]?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex, isQueryActive, filteredResults.length]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isQueryActive || filteredResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
    } else if (e.key === "Enter") {
      const target = filteredResults[safeActiveIndex];
      if (!target) return;
      e.preventDefault();
      closeSearch();
      router.push(getMediaHref(target));
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeSearch()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 animate-in fade-in-0 duration-150" />

        <Dialog.Content
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="fixed top-14 sm:top-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-xl flex flex-col outline-none animate-in fade-in-0 zoom-in-95 duration-150"
        >
          <Dialog.Title className="sr-only">Search catalog</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search movies, TV series, and games. Use arrow keys to navigate results and Enter to
            open.
          </Dialog.Description>

          {/* Search Input Bar */}
          <div className="w-full h-12 px-4 rounded-xl bg-popover border border-input focus-within:ring-2 focus-within:ring-ring flex items-center justify-between text-foreground">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Search className="size-4 text-brand shrink-0" strokeWidth={2} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                aria-label="Search movies, TV series, and games"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search movies, TV series, games..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none font-sans"
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear query"
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close search"
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-chrome text-muted-foreground hover:text-foreground cursor-pointer border border-border font-mono"
                >
                  Esc
                </button>
              </Dialog.Close>
            </div>
          </div>

          {/* Results / Suggestions Panel */}
          <div className="w-full mt-2 bg-popover border border-input rounded-xl shadow-2xl shadow-black/50 overflow-hidden max-h-[62vh] flex flex-col text-foreground">
            {!isQueryActive && (
              <div className="p-4 sm:p-5 flex flex-col gap-4 overflow-y-auto">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono">
                    Filter by medium
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {MEDIA_FILTER_OPTIONS.map(({ id, label, icon: Icon }) => {
                      const isSelected = mediaFilter === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setMediaFilter(id)}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border",
                            isSelected
                              ? "bg-brand text-brand-foreground border-brand"
                              : "bg-card hover:bg-secondary text-muted-foreground hover:text-foreground border-border",
                          )}
                        >
                          <Icon className="size-3.5" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-3 border-t border-border">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono">
                    Quick searches
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TRENDING_SUGGESTIONS.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => {
                          setQuery(item.title);
                          setActiveIndex(0);
                          inputRef.current?.focus();
                        }}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-card hover:bg-secondary border border-border text-xs text-left transition-colors group cursor-pointer"
                      >
                        <span className="font-medium text-foreground truncate group-hover:text-brand transition-colors">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono shrink-0 ml-1">
                          {item.type}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {isQueryActive && (
              <>
                <div className="px-3.5 py-2 border-b border-border flex items-center justify-between text-xs text-muted-foreground bg-chrome">
                  <div className="flex items-center gap-1">
                    {MEDIA_FILTER_OPTIONS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={mediaFilter === id}
                        onClick={() => {
                          setMediaFilter(id);
                          setActiveIndex(0);
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                          mediaFilter === id
                            ? "bg-card text-foreground border border-border"
                            : "text-muted-foreground hover:text-foreground border border-transparent",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {!isLoading && (
                    <span className="text-[11px] font-mono tabular-nums">
                      {filteredResults.length} {filteredResults.length === 1 ? "result" : "results"}
                    </span>
                  )}
                </div>

                <div className="p-2.5 overflow-y-auto max-h-[48vh] space-y-1">
                  {isLoading && (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <div className="size-5 rounded-full border-2 border-brand border-t-transparent animate-spin" />
                      <span className="text-xs font-mono">Searching catalog...</span>
                    </div>
                  )}

                  {isError && (
                    <div className="py-8 text-center flex flex-col items-center gap-2">
                      <p className="text-xs text-destructive">Failed to load search results</p>
                      <button
                        type="button"
                        onClick={() => refetch()}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-card hover:bg-secondary text-foreground transition-colors cursor-pointer border border-input"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {!isLoading && !isError && filteredResults.length === 0 && (
                    <p className="text-center text-xs text-muted-foreground py-12">
                      No results found for &ldquo;{query}&rdquo;
                      {FILTER_EMPTY_LABELS[mediaFilter]}
                    </p>
                  )}

                  {!isError &&
                    filteredResults.map((item, idx) => {
                      const currentLoggedStatus =
                        statusOverrides[item.externalId] ?? item.currentStatus ?? null;
                      const isHighlighted = idx === safeActiveIndex;

                      return (
                        <div
                          key={item.externalId}
                          ref={(el) => {
                            resultRefs.current[idx] = el;
                          }}
                          className={cn(
                            "flex items-center justify-between gap-3 p-2 rounded-lg border transition-colors group",
                            isHighlighted
                              ? "bg-card border-input"
                              : "bg-transparent border-transparent hover:bg-card hover:border-border",
                          )}
                        >
                          <Link
                            href={getMediaHref(item)}
                            onClick={closeSearch}
                            className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                          >
                            <div className="relative w-10 h-14 rounded-md overflow-hidden shrink-0 border border-border bg-muted">
                              <PosterImage
                                src={item.posterUrl}
                                title={item.title}
                                mediaType={item.mediaType}
                                sizes="40px"
                                compact
                                className="object-cover"
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "font-semibold text-xs sm:text-sm truncate transition-colors",
                                    isHighlighted
                                      ? "text-brand"
                                      : "text-foreground group-hover:text-brand",
                                  )}
                                >
                                  {item.title}
                                </span>
                                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-sm border border-border bg-muted text-muted-foreground shrink-0 font-mono">
                                  {getMediaTypeLabel(item.mediaType)}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5 truncate font-mono">
                                <span className="tabular-nums">{item.releaseYear || "TBA"}</span>
                                {item.creator ? ` · ${item.creator}` : ""}
                              </p>
                            </div>
                          </Link>

                          <div className="flex items-center gap-1 shrink-0">
                            {QUICK_STATUS_ACTIONS.map(
                              ({ status, title, icon: Icon, activeClass }) => {
                                const isActive = currentLoggedStatus === status;
                                return (
                                  <button
                                    key={status}
                                    type="button"
                                    title={title}
                                    aria-label={title}
                                    aria-pressed={isActive}
                                    disabled={isPending}
                                    onClick={() => logEntry({ media: item, status })}
                                    className={cn(
                                      "p-2 rounded-lg transition-colors cursor-pointer border select-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                      isActive
                                        ? activeClass
                                        : "bg-card text-muted-foreground hover:text-foreground hover:bg-secondary border-border",
                                    )}
                                  >
                                    <Icon className="size-3.5 stroke-2" aria-hidden="true" />
                                  </button>
                                );
                              },
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>

                {filteredResults.length > 0 && (
                  <div className="px-3.5 py-1.5 border-t border-border bg-chrome text-[11px] text-muted-foreground font-mono flex items-center justify-between">
                    <span>↑↓ navigate · Enter open</span>
                    <span>Esc close</span>
                  </div>
                )}
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
