"use client";

import Link from "next/link";
import { useState } from "react";
import { MediaCard, type MediaStatus } from "@/components/media-card";
import { ScrollRow } from "@/components/scroll-row";
import { cn, getMediaHref } from "@/lib/utils";
import type { UnifiedSearchResult } from "@/types/search";

interface TrendingSectionProps {
  trendingMovies: UnifiedSearchResult[];
  trendingTv: UnifiedSearchResult[];
  trendingGames: UnifiedSearchResult[];
  trackedStatusMap?: Record<string, MediaStatus | undefined>;
  onQuickStatus: (media: UnifiedSearchResult, status: MediaStatus) => void;
}

const TRENDING_TABS = [
  { id: "movies", label: "Movies", exploreType: "movie" },
  { id: "tv", label: "TV", exploreType: "tv" },
  { id: "games", label: "Games", exploreType: "game" },
] as const;

export function TrendingSection({
  trendingMovies,
  trendingTv,
  trendingGames,
  trackedStatusMap = {},
  onQuickStatus,
}: TrendingSectionProps) {
  const [activeTrendingTab, setActiveTrendingTab] = useState<"movies" | "tv" | "games">("movies");

  const currentTrendingItems =
    activeTrendingTab === "movies"
      ? trendingMovies
      : activeTrendingTab === "tv"
        ? trendingTv
        : trendingGames;

  const exploreType = TRENDING_TABS.find((t) => t.id === activeTrendingTab)?.exploreType ?? "movie";

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    const nextIdx = (idx + dir + TRENDING_TABS.length) % TRENDING_TABS.length;
    setActiveTrendingTab(TRENDING_TABS[nextIdx].id);
  };

  return (
    <section
      aria-label="Trending This Week"
      id={`trending-panel-${activeTrendingTab}`}
      role="tabpanel"
      aria-labelledby={`trending-tab-${activeTrendingTab}`}
    >
      <ScrollRow
        title={
          <div className="flex flex-wrap items-baseline gap-5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Trending This Week
            </h2>

            <div
              className="flex items-center gap-4 border-b border-border"
              role="tablist"
              aria-label="Trending media type"
            >
              {TRENDING_TABS.map(({ id, label }, idx) => {
                const isActive = activeTrendingTab === id;
                return (
                  <button
                    key={id}
                    id={`trending-tab-${id}`}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-controls={`trending-panel-${id}`}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    onClick={() => setActiveTrendingTab(id)}
                    className={cn(
                      "-mb-px pb-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "text-foreground border-brand"
                        : "text-muted-foreground border-transparent hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        }
        action={
          <Link
            href={`/explore?type=${exploreType}`}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Explore all &rarr;
          </Link>
        }
        contentClassName="gap-4"
      >
        {currentTrendingItems.map((item) => (
          <div key={item.externalId} className="w-38 sm:w-44 lg:w-48 shrink-0">
            <MediaCard
              title={item.title}
              mediaType={item.mediaType}
              posterUrl={item.posterUrl}
              releaseYear={item.releaseYear}
              currentStatus={trackedStatusMap[item.externalId] ?? null}
              href={getMediaHref(item)}
              allowedStatuses={["want_to", "doing", "done"]}
              onQuickStatus={(status) => onQuickStatus(item, status)}
            />
          </div>
        ))}
      </ScrollRow>
    </section>
  );
}
