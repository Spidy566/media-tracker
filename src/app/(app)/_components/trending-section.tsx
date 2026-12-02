"use client";

import { Compass, Film, Gamepad2, Tv } from "lucide-react";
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
  onQuickStatus: (media: UnifiedSearchResult, status: MediaStatus) => void;
}

const TRENDING_TABS = [
  { id: "movies", label: "Movies", exploreType: "movie", icon: Film },
  { id: "tv", label: "TV", exploreType: "tv", icon: Tv },
  { id: "games", label: "Games", exploreType: "game", icon: Gamepad2 },
] as const;

export function TrendingSection({
  trendingMovies,
  trendingTv,
  trendingGames,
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

  return (
    <section aria-label="Trending This Week" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground flex items-center gap-2.5 font-sans">
            <Compass className="size-4.5 text-brand" aria-hidden="true" />
            <span>Trending This Week</span>
          </h2>

          {/* Sub-tabs */}
          <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl border border-border">
            {TRENDING_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTrendingTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTrendingTab(id)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5",
                    isActive
                      ? "bg-card text-foreground shadow-xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Link
          href={`/explore?type=${exploreType}`}
          className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition flex items-center gap-1 self-start sm:self-auto"
        >
          <span>Explore all</span>
          <span className="text-muted-foreground" aria-hidden="true">
            &rarr;
          </span>
        </Link>
      </div>

      <ScrollRow>
        {currentTrendingItems.map((item) => (
          <div key={item.externalId} className="w-40 sm:w-48 shrink-0 snap-start select-none">
            <MediaCard
              title={item.title}
              mediaType={item.mediaType}
              posterUrl={item.posterUrl}
              releaseYear={item.releaseYear}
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
