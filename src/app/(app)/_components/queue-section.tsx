"use client";

import { Dices } from "lucide-react";
import Link from "next/link";
import { MediaCard, type MediaStatus } from "@/components/media-card";
import { ScrollRow } from "@/components/scroll-row";
import { getMediaHref } from "@/lib/utils";
import type { LibraryEntry } from "@/types/entry";

interface QueueSectionProps {
  queueItems: LibraryEntry[];
  onQuickStatus: (media: LibraryEntry["media"], status: MediaStatus) => void;
  onOpenRoulette: () => void;
}

export function QueueSection({ queueItems, onQuickStatus, onOpenRoulette }: QueueSectionProps) {
  if (queueItems.length === 0) {
    return (
      <section aria-label="Up Next in Queue" className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Up Next in Queue</h2>
        <div className="p-6 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-muted-foreground">
            Your Queue is empty. Press{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-chrome text-[10px] font-mono text-foreground/80 border border-border">
              ⌘K
            </kbd>{" "}
            or browse Trending to save titles for later.
          </p>
          <Link
            href="/explore"
            className="text-xs font-semibold text-brand hover:opacity-80 transition-opacity shrink-0"
          >
            Explore titles &rarr;
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Up Next in Queue">
      <ScrollRow
        title={
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Up Next in Queue{" "}
            <span className="text-xs font-mono font-normal text-muted-foreground tabular-nums ml-1">
              {queueItems.length}
            </span>
          </h2>
        }
        action={
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenRoulette}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card hover:bg-secondary border border-input text-foreground text-xs font-semibold transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Dices className="size-3.5 text-brand" aria-hidden="true" />
              <span>Roll Queue</span>
            </button>
            <Link
              href="/library?status=want_to"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              View all &rarr;
            </Link>
          </div>
        }
        contentClassName="gap-4"
      >
        {queueItems.map((entry) => (
          <div key={entry.id} className="w-38 sm:w-44 lg:w-48 shrink-0">
            <MediaCard
              title={entry.media.title}
              mediaType={entry.media.mediaType}
              posterUrl={entry.media.posterUrl}
              releaseYear={entry.media.releaseYear}
              currentStatus={entry.status}
              href={getMediaHref(entry.media)}
              allowedStatuses={["doing", "done"]}
              onQuickStatus={(status) => onQuickStatus(entry.media, status)}
            />
          </div>
        ))}
      </ScrollRow>
    </section>
  );
}
