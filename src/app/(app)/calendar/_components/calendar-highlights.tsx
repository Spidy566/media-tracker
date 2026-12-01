"use client";

import { Bookmark, Check, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { PosterImage } from "@/components/poster-image";
import { ScrollRow } from "@/components/scroll-row";
import type { MediaStatus } from "@/db/schema";
import { MONTHS_SHORT, parseYMD } from "@/lib/calendar-dates";
import { getMediaTypeLabel, getStatusLabel } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { CalendarItem } from "@/types/calendar";

interface CalendarHighlightsProps {
  highlights: CalendarItem[];
  myStatus: Record<string, MediaStatus>;
  todayYmd: string;
  isMutatingStatus?: boolean;
  onSelectDay: (ymd: string) => void;
  onQuickStatus: (media: CalendarItem, status: "want_to" | "doing" | "done") => void;
}

const STATUS_DOT_CLASSES: Record<MediaStatus, string> = {
  want_to: "bg-status-queue",
  doing: "bg-status-doing",
  done: "bg-status-done",
  dropped: "bg-status-dropped",
};

export function CalendarHighlights({
  highlights,
  myStatus,
  todayYmd,
  isMutatingStatus = false,
  onSelectDay,
  onQuickStatus,
}: CalendarHighlightsProps) {
  if (highlights.length < 4) return null;

  return (
    <ScrollRow
      title={
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold tracking-tight text-foreground font-sans">
          <Sparkles className="size-4.5 text-brand" aria-hidden="true" />
          <span>Biggest releases</span>
        </h2>
      }
    >
      {highlights.map((item) => {
        const itemStatus = myStatus[item.externalId];
        const isFuture = item.releaseDate ? item.releaseDate > todayYmd : true;

        let dateBadge = "TBA";
        if (item.releaseDate) {
          const d = parseYMD(item.releaseDate);
          dateBadge = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
        }

        return (
          <div
            key={`highlight-${item.externalId}`}
            className="w-36 sm:w-44 shrink-0 snap-start flex flex-col group select-none"
          >
            {/* Poster card container */}
            <div className="relative aspect-2/3 w-full rounded-2xl overflow-hidden bg-muted border border-border group-hover:border-foreground/30 group-hover:shadow-lg transition-all duration-200">
              <Link
                href={getMediaHref(item)}
                className="absolute inset-0 z-0 w-full h-full cursor-pointer focus:outline-none"
                aria-label={`View details for ${item.title}`}
              />

              <PosterImage
                src={item.posterUrl}
                title={item.title}
                mediaType={item.mediaType}
                sizes="(max-width: 640px) 144px, 176px"
                className="object-cover transition duration-300 group-hover:scale-103 pointer-events-none"
              />

              {/* Top floating date badge & status dot */}
              <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1 z-10 pointer-events-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (item.releaseDate) {
                      onSelectDay(item.releaseDate);
                    }
                  }}
                  disabled={!item.releaseDate}
                  aria-label={
                    item.releaseDate ? `View releases on ${item.releaseDate}` : "Release date TBA"
                  }
                  className="pointer-events-auto bg-background/90 hover:bg-background text-foreground font-semibold font-mono tabular-nums text-[10px] px-2 py-0.5 rounded-full border border-border shadow-xs transition cursor-pointer disabled:cursor-default"
                >
                  {dateBadge}
                </button>

                {itemStatus && (
                  <span
                    role="img"
                    aria-label={`Status: ${getStatusLabel(itemStatus)}`}
                    title={`Status: ${getStatusLabel(itemStatus)}`}
                    className={cn(
                      "size-2.5 rounded-full border border-background shadow-xs pointer-events-auto",
                      STATUS_DOT_CLASSES[itemStatus],
                    )}
                  />
                )}
              </div>

              {/* Quick status actions */}
              <div className="absolute bottom-2 inset-x-2 z-20 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-150">
                <div className="flex items-center gap-0.5 bg-background/95 backdrop-blur-md p-1 rounded-full border border-border shadow-lg">
                  <button
                    type="button"
                    aria-label={`Add ${item.title} to Queue`}
                    aria-pressed={itemStatus === "want_to"}
                    disabled={isMutatingStatus}
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickStatus(item, "want_to");
                    }}
                    className={cn(
                      "p-1.5 rounded-full transition cursor-pointer disabled:opacity-40",
                      itemStatus === "want_to"
                        ? "bg-status-queue/20 text-status-queue border border-status-queue/40 font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted",
                    )}
                  >
                    <Bookmark className="size-3.5" aria-hidden="true" />
                  </button>
                  {!isFuture && (
                    <>
                      <button
                        type="button"
                        aria-label={`Mark ${item.title} as In Progress`}
                        aria-pressed={itemStatus === "doing"}
                        disabled={isMutatingStatus}
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickStatus(item, "doing");
                        }}
                        className={cn(
                          "p-1.5 rounded-full transition cursor-pointer disabled:opacity-40",
                          itemStatus === "doing"
                            ? "bg-status-doing/20 text-status-doing border border-status-doing/40 font-bold"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted",
                        )}
                      >
                        <Play className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Mark ${item.title} as Done`}
                        aria-pressed={itemStatus === "done"}
                        disabled={isMutatingStatus}
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickStatus(item, "done");
                        }}
                        className={cn(
                          "p-1.5 rounded-full transition cursor-pointer disabled:opacity-40",
                          itemStatus === "done"
                            ? "bg-status-done/20 text-status-done border border-status-done/40 font-bold"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted",
                        )}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Title and metadata */}
            <div className="flex flex-col min-w-0 mt-2">
              <h3 className="text-xs font-semibold text-foreground truncate group-hover:opacity-85 transition font-sans">
                {item.title}
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                {getMediaTypeLabel(item.mediaType)}
              </p>
            </div>
          </div>
        );
      })}
    </ScrollRow>
  );
}
