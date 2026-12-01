"use client";

import { useState } from "react";
import { DashboardHeader, type LibraryCounts } from "@/components/dashboard/dashboard-header";
import { JumpBackInSection } from "@/components/dashboard/jump-back-in-section";
import { LastTrackedSection } from "@/components/dashboard/last-tracked-section";
import { QueueRouletteModal } from "@/components/dashboard/queue-roulette-modal";
import { QueueSection } from "@/components/dashboard/queue-section";
import { TrendingSection } from "@/components/dashboard/trending-section";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import type { HomeSection } from "@/lib/home-prefs";
import type { LibraryEntry } from "@/types/entry";
import type { UnifiedSearchResult } from "@/types/search";

export type { LibraryCounts };

interface DashboardClientProps {
  displayName: string;
  libraryCounts: LibraryCounts;
  activeItems: LibraryEntry[];
  queueItems?: LibraryEntry[];
  recentEntries: LibraryEntry[];
  trendingMovies: UnifiedSearchResult[];
  trendingTv: UnifiedSearchResult[];
  trendingGames: UnifiedSearchResult[];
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
  hiddenSections = [],
}: DashboardClientProps) {
  const [isRouletteOpen, setIsRouletteOpen] = useState(false);
  const { logEntry: setQuickStatus, isLogging: isPending } = useEntryMutations();

  return (
    <div className="w-full flex-1 bg-background text-foreground flex flex-col pb-12">
      <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12 py-8 space-y-10 sm:space-y-12">
        {/* 1. Header + Live Pulse Strip */}
        <DashboardHeader displayName={displayName} libraryCounts={libraryCounts} />

        {/* 2. Jump Back In (In-Progress) */}
        {!hiddenSections.includes("jump") && (
          <JumpBackInSection
            activeItems={activeItems}
            onMarkDone={(entry) => setQuickStatus({ media: entry.media, status: "done" })}
            isPending={isPending}
          />
        )}

        {/* 3. Up Next in Queue */}
        {!hiddenSections.includes("queue") && (
          <QueueSection
            queueItems={queueItems}
            onQuickStatus={(media, status) => setQuickStatus({ media, status })}
            onOpenRoulette={() => setIsRouletteOpen(true)}
          />
        )}

        {/* 4. Last Tracked Activity */}
        <LastTrackedSection recentEntries={recentEntries} />

        {/* 5. Trending This Week */}
        {!hiddenSections.includes("trending") && (
          <TrendingSection
            trendingMovies={trendingMovies}
            trendingTv={trendingTv}
            trendingGames={trendingGames}
            onQuickStatus={(media, status) => setQuickStatus({ media, status })}
          />
        )}
      </div>

      {/* Queue Roulette Picker Modal */}
      <QueueRouletteModal
        isOpen={isRouletteOpen}
        onClose={() => setIsRouletteOpen(false)}
        entries={queueItems}
        onStartDoing={(entry) => setQuickStatus({ media: entry.media, status: "doing" })}
      />
    </div>
  );
}
