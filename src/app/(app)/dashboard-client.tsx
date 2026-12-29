"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { MediaStatus } from "@/db/schema";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import type { HomeSection } from "@/lib/home-prefs";
import { getStatusLabel } from "@/lib/media-formatters";
import type { LibraryEntry } from "@/types/entry";
import type { UnifiedSearchResult } from "@/types/search";
import { DashboardHeader, type LibraryCounts } from "./_components/dashboard-header";
import { JumpBackInSection } from "./_components/jump-back-in-section";
import { LastTrackedSection } from "./_components/last-tracked-section";
import { QueueRouletteModal } from "./_components/queue-roulette-modal";
import { QueueSection } from "./_components/queue-section";
import { TrendingSection } from "./_components/trending-section";

interface DashboardClientProps {
  displayName: string;
  libraryCounts: LibraryCounts;
  activeItems: LibraryEntry[];
  queueItems?: LibraryEntry[];
  recentEntries: LibraryEntry[];
  trendingMovies: UnifiedSearchResult[];
  trendingTv: UnifiedSearchResult[];
  trendingGames: UnifiedSearchResult[];
  trackedStatusMap?: Record<string, MediaStatus>;
  hiddenSections?: HomeSection[];
}

export function DashboardClient({
  displayName,
  libraryCounts,
  activeItems,
  queueItems = [],
  recentEntries,
  trendingMovies,
  trendingTv,
  trendingGames,
  trackedStatusMap = {},
  hiddenSections = [],
}: DashboardClientProps) {
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);
  const [prevStatusMap, setPrevStatusMap] = useState(trackedStatusMap);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, MediaStatus | null>>({});

  if (prevStatusMap !== trackedStatusMap) {
    setPrevStatusMap(trackedStatusMap);
    setStatusOverrides({});
  }

  const effectiveStatusMap: Record<string, MediaStatus | undefined> = { ...trackedStatusMap };
  for (const [extId, st] of Object.entries(statusOverrides)) {
    if (st === null) delete effectiveStatusMap[extId];
    else effectiveStatusMap[extId] = st;
  }

  const { logEntry: setQuickStatus, isLogging: isPending } = useEntryMutations<{
    previousStatus?: MediaStatus | null;
  }>({
    onLogMutate: ({ media, status }) => {
      setStatusOverrides((prev) => ({ ...prev, [media.externalId]: status }));
    },
    onLogError: (_, variables) => {
      setStatusOverrides((prev) => ({
        ...prev,
        [variables.media.externalId]: variables.meta?.previousStatus ?? null,
      }));
    },
    onLogSuccess: (_, variables) => {
      const targetLabel = getStatusLabel(variables.status);
      const prevStatus = variables.meta?.previousStatus ?? null;
      toast(`Moved to ${targetLabel}.`, {
        description: variables.media.title,
        duration: 5000,
        action: prevStatus
          ? {
              label: "Undo",
              onClick: () => {
                setQuickStatus({
                  media: variables.media,
                  status: prevStatus,
                  meta: { previousStatus: variables.status },
                });
              },
            }
          : undefined,
      });
    },
  });

  const shownActiveIds = new Set(activeItems.slice(0, 2).map((entry) => entry.id));
  const spotlightRecent =
    recentEntries.find((entry) => !shownActiveIds.has(entry.id)) ?? recentEntries[0] ?? null;

  return (
    <div className="w-full flex-1 bg-background text-foreground flex flex-col pb-14">
      <div className="w-full px-4 sm:px-6 md:px-8 lg:px-11 py-7 sm:py-8 space-y-8 sm:space-y-10">
        {/* 1. Greeting + Proportional Extent Bars */}
        <DashboardHeader displayName={displayName} libraryCounts={libraryCounts} />

        {/* 2. Featured Active Split */}
        {!hiddenSections.includes("jump") && (
          <JumpBackInSection
            activeItems={activeItems}
            spotlightRecent={spotlightRecent}
            onMarkDone={(entry) =>
              setQuickStatus({
                media: entry.media,
                status: "done",
                meta: { previousStatus: entry.status },
              })
            }
            isPending={isPending}
          />
        )}

        {/* 3. Up Next in Queue */}
        {!hiddenSections.includes("queue") && (
          <QueueSection
            queueItems={queueItems}
            onQuickStatus={(media, status) =>
              setQuickStatus({
                media,
                status,
                meta: { previousStatus: effectiveStatusMap[media.externalId] ?? "want_to" },
              })
            }
            onOpenRoulette={() => setIsRouletteOpen(true)}
          />
        )}

        {/* 4. Trending This Week */}
        {!hiddenSections.includes("trending") && (
          <TrendingSection
            trendingMovies={trendingMovies}
            trendingTv={trendingTv}
            trendingGames={trendingGames}
            trackedStatusMap={effectiveStatusMap}
            onQuickStatus={(media, status) =>
              setQuickStatus({
                media,
                status,
                meta: { previousStatus: effectiveStatusMap[media.externalId] ?? null },
              })
            }
          />
        )}

        {/* 5. Last Tracked Ruled Log */}
        <LastTrackedSection recentEntries={recentEntries} />
      </div>

      {/* Queue Roulette Picker Modal */}
      <QueueRouletteModal
        isOpen={isRouletteOpen}
        onClose={() => setIsRouletteOpen(false)}
        entries={queueItems}
        onStartDoing={(entry) =>
          setQuickStatus({
            media: entry.media,
            status: "doing",
            meta: { previousStatus: entry.status },
          })
        }
      />
    </div>
  );
}
