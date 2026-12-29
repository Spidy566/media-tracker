"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { PosterImage } from "@/components/poster-image";
import { formatRelativeTime, getMediaTypeLabel, getStatusLabel } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { LibraryEntry } from "@/types/entry";

interface LastTrackedSectionProps {
  recentEntries: LibraryEntry[];
}

export function LastTrackedSection({ recentEntries }: LastTrackedSectionProps) {
  if (recentEntries.length === 0) return null;

  return (
    <section aria-label="Recent Activity" className="space-y-3 pt-2 border-t border-border">
      <div className="flex items-center justify-between pt-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Last Tracked</h2>
        <Link
          href="/library"
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Open library &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
        {recentEntries.map((entry) => (
          <Link
            key={entry.id}
            href={getMediaHref(entry.media)}
            className="group flex items-center gap-3.5 py-3 border-b border-border/80 hover:border-muted-foreground/40 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <div className="relative w-9 aspect-2/3 rounded-sm overflow-hidden bg-card border border-border shrink-0">
              <PosterImage
                src={entry.media.posterUrl}
                title={entry.media.title}
                mediaType={entry.media.mediaType}
                sizes="36px"
                compact
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-foreground truncate group-hover:text-brand transition-colors">
                {entry.media.title}
              </p>
              <p className="text-[11px] font-mono text-muted-foreground truncate tabular-nums mt-0.5">
                {getMediaTypeLabel(entry.media.mediaType)}
                {entry.media.releaseYear ? ` · ${entry.media.releaseYear}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
              <span
                className={cn(
                  "text-[10px] font-semibold uppercase tracking-[0.06em]",
                  entry.status === "doing"
                    ? "text-brand"
                    : entry.status === "done"
                      ? "text-status-done"
                      : "text-muted-foreground",
                )}
              >
                {getStatusLabel(entry.status)}
              </span>

              <span className="w-9 flex items-center justify-end gap-0.5 text-[11px] font-semibold text-rating">
                {entry.rating ? (
                  <>
                    <Star className="size-3 fill-rating" aria-hidden="true" />
                    <span>{entry.rating}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground/50">—</span>
                )}
              </span>

              <span className="min-w-12 text-right text-[11px] text-muted-foreground whitespace-nowrap">
                {formatRelativeTime(new Date(entry.updatedAt))}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
