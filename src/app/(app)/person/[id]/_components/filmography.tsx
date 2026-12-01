"use client";

import { useState } from "react";
import { MediaCard, type MediaStatus } from "@/components/media-card";
import { MediaGrid } from "@/components/media-grid";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import { normalizePosterUrl } from "@/lib/image-url";
import { cn, getMediaHref } from "@/lib/utils";
import type { PersonCastCredit, PersonCrewGroup } from "@/types/person";

interface FilmographyProps {
  castCredits: PersonCastCredit[];
  crewGroups: PersonCrewGroup[];
  hiddenCount: number;
  /** Map of externalId -> user status for the current user */
  statusMap: Record<string, MediaStatus>;
  knownForDepartment?: string | null;
}

type TabKey = "Acting" | "Directing" | "Writing" | "Producing" | "Music";
type MediaFilter = "all" | "movie" | "tv";
type SortMode = "newest" | "popular";

interface NormalizedCreditItem {
  externalId: string;
  mediaType: "movie" | "tv";
  title: string;
  year: number | null;
  posterPath: string | null;
  subtitle: string;
  popularity: number;
  voteCount: number;
  isFiltered?: boolean;
}

function getDepartmentTab(department: string | null | undefined): TabKey | null {
  if (!department) return null;
  switch (department) {
    case "Acting":
      return "Acting";
    case "Directing":
      return "Directing";
    case "Writing":
      return "Writing";
    case "Production":
      return "Producing";
    case "Sound":
    case "Music":
    case "Soundtrack":
    case "Composer":
      return "Music";
    default:
      return null;
  }
}

function getAvailableTabs(
  castCredits: PersonCastCredit[],
  crewGroups: PersonCrewGroup[],
  knownForDepartment?: string | null,
): TabKey[] {
  const counts: Record<TabKey, number> = {
    Acting: castCredits.length,
    Directing: crewGroups.find((g) => g.department === "Directing")?.credits.length || 0,
    Writing: crewGroups.find((g) => g.department === "Writing")?.credits.length || 0,
    Producing: crewGroups.find((g) => g.department === "Production")?.credits.length || 0,
    Music: crewGroups.find((g) => g.department === "Music")?.credits.length || 0,
  };

  const tabsWithCredits = (Object.keys(counts) as TabKey[]).filter((tab) => counts[tab] > 0);
  const primaryTab = getDepartmentTab(knownForDepartment);

  if (primaryTab && tabsWithCredits.includes(primaryTab)) {
    const others = tabsWithCredits
      .filter((t) => t !== primaryTab)
      .sort((a, b) => counts[b] - counts[a]);
    return [primaryTab, ...others];
  }

  return tabsWithCredits.sort((a, b) => counts[b] - counts[a]);
}

export function Filmography({
  castCredits,
  crewGroups,
  hiddenCount,
  statusMap,
  knownForDepartment,
}: FilmographyProps) {
  const availableTabs = getAvailableTabs(castCredits, crewGroups, knownForDepartment);

  const [activeTab, setActiveTab] = useState<TabKey>(availableTabs[0] || "Acting");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [showAll, setShowAll] = useState(false);
  const [localStatuses, setLocalStatuses] = useState<Record<string, MediaStatus>>({});

  const { logEntry } = useEntryMutations({
    onLogSuccess: (_, variables) => {
      setLocalStatuses((prev) => ({
        ...prev,
        [variables.media.externalId]: variables.status,
      }));
    },
  });

  if (availableTabs.length === 0) return null;

  const currentTab = availableTabs.includes(activeTab) ? activeTab : availableTabs[0];

  const credits: NormalizedCreditItem[] = (() => {
    if (currentTab === "Acting") {
      return castCredits.map((c) => ({
        externalId: c.externalId,
        mediaType: c.mediaType,
        title: c.title,
        year: c.year,
        posterPath: c.posterPath,
        subtitle: c.character || "",
        popularity: c.popularity,
        voteCount: c.voteCount,
        isFiltered: c.isFiltered,
      }));
    }

    const dept = currentTab === "Producing" ? "Production" : currentTab;
    const group = crewGroups.find((g) => g.department === dept);
    if (!group) return [];

    return group.credits.map((c) => ({
      externalId: c.externalId,
      mediaType: c.mediaType,
      title: c.title,
      year: c.year,
      posterPath: c.posterPath,
      subtitle: c.job,
      popularity: c.popularity,
      voteCount: c.voteCount,
      isFiltered: c.isFiltered,
    }));
  })();

  const currentYear = new Date().getFullYear();
  let filtered = credits;

  if (mediaFilter !== "all") {
    filtered = filtered.filter((c) => c.mediaType === mediaFilter);
  }

  if (!showAll) {
    filtered = filtered.filter(
      (c) => !c.isFiltered && (c.voteCount > 0 || c.year === null || c.year >= currentYear),
    );
  }

  filtered = [...filtered].sort((a, b) => {
    if (sortMode === "newest") {
      const yearDiff = (b.year ?? 0) - (a.year ?? 0);
      return yearDiff !== 0 ? yearDiff : b.popularity - a.popularity;
    }
    return b.popularity - a.popularity;
  });

  const yearGroups =
    sortMode === "newest"
      ? (() => {
          const groups = new Map<number | null, NormalizedCreditItem[]>();
          for (const item of filtered) {
            const existing = groups.get(item.year);
            if (existing) {
              existing.push(item);
            } else {
              groups.set(item.year, [item]);
            }
          }
          return groups;
        })()
      : null;

  const mergedStatuses = { ...statusMap, ...localStatuses };

  const setQuickStatus = ({
    credit,
    status,
  }: {
    credit: NormalizedCreditItem;
    status: "want_to" | "doing" | "done";
  }) => {
    logEntry({
      media: {
        externalId: credit.externalId,
        mediaType: credit.mediaType,
        title: credit.title,
        releaseYear: credit.year,
        posterUrl: normalizePosterUrl(credit.posterPath),
      },
      status,
    });
  };

  const renderCreditCard = (credit: NormalizedCreditItem) => (
    <MediaCard
      key={credit.externalId}
      title={credit.title}
      mediaType={credit.mediaType}
      posterUrl={normalizePosterUrl(credit.posterPath)}
      releaseYear={credit.year}
      subtitle={credit.subtitle}
      currentStatus={mergedStatuses[credit.externalId] || null}
      href={getMediaHref(credit)}
      onQuickStatus={(status) => setQuickStatus({ credit, status })}
    />
  );

  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold text-foreground">Filmography</h2>
      <div className="space-y-5">
        {/* Tab bar */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border">
            {availableTabs.map((tab) => {
              const isSelected = currentTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Media filter */}
          <div className="flex items-center gap-1">
            {(["all", "movie", "tv"] as const).map((f) => {
              const isSelected = mediaFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setMediaFilter(f)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "bg-card border border-border text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f === "all" ? "All" : f === "movie" ? "Movies" : "TV"}
                </button>
              );
            })}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-1 ml-auto">
            {(["newest", "popular"] as const).map((s) => {
              const isSelected = sortMode === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSortMode(s)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "bg-card border border-border text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s === "newest" ? "Newest" : "Popular"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Music incomplete note if credit count under 3 */}
        {currentTab === "Music" && credits.length < 3 && (
          <p className="text-xs text-muted-foreground italic">
            Music credits on TMDB can be incomplete.
          </p>
        )}

        {/* Show all toggle */}
        {hiddenCount > 0 && (
          <button
            type="button"
            aria-pressed={showAll}
            onClick={() => setShowAll((prev) => !prev)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            {showAll ? "Hide filtered credits" : `Show all credits (+${hiddenCount} hidden)`}
          </button>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No credits found for these filters.
          </p>
        ) : yearGroups ? (
          <div className="space-y-6">
            {[...yearGroups.entries()].map(([year, items]) => (
              <div key={year ?? "tba"} className="space-y-3">
                <h3 className="text-xs font-mono font-semibold text-muted-foreground tabular-nums">
                  {year ?? "TBA"}
                </h3>
                <MediaGrid>{items.map(renderCreditCard)}</MediaGrid>
              </div>
            ))}
          </div>
        ) : (
          <MediaGrid>{filtered.map(renderCreditCard)}</MediaGrid>
        )}
      </div>
    </div>
  );
}
