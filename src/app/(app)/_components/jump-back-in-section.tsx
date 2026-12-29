"use client";

import { Check, Play } from "lucide-react";
import Link from "next/link";
import { PosterImage } from "@/components/poster-image";
import { ScrollRow } from "@/components/scroll-row";
import { formatRelativeTime, getMediaTypeLabel } from "@/lib/media-formatters";
import { cn, getMediaHref } from "@/lib/utils";
import type { LibraryEntry } from "@/types/entry";

interface JumpBackInSectionProps {
  activeItems: LibraryEntry[];
  spotlightRecent?: LibraryEntry | null;
  onMarkDone: (entry: LibraryEntry) => void;
  isPending?: boolean;
}

export function JumpBackInSection({
  activeItems,
  spotlightRecent = null,
  onMarkDone,
  isPending = false,
}: JumpBackInSectionProps) {
  if (activeItems.length === 0) {
    return (
      <section aria-label="Jump Back In">
        <div className="p-8 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-lg bg-secondary flex items-center justify-center text-brand shrink-0">
              <Play className="size-4.5 fill-current" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Nothing currently in progress
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Start a title from your Queue or press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-chrome text-[10px] font-mono text-foreground/80 border border-border">
                  ⌘K
                </kbd>{" "}
                to log what you are watching or playing.
              </p>
            </div>
          </div>

          <Link
            href="/explore"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-brand text-brand-foreground text-xs font-bold hover:opacity-90 transition-opacity shrink-0 self-start sm:self-auto"
          >
            Browse Explore
          </Link>
        </div>
      </section>
    );
  }

  const [lead, second, ...rest] = activeItems;
  const showSideStack = Boolean(second || spotlightRecent);

  return (
    <section aria-label="Continue Watching or Playing" className="space-y-5">
      <div
        className={cn(
          "grid grid-cols-1 gap-4 lg:gap-5",
          showSideStack && "lg:grid-cols-[1.55fr_1fr]",
        )}
      >
        {/* Lead Featured Active Card */}
        <article className="group relative min-h-65 sm:min-h-70 rounded-xl overflow-hidden bg-card border border-border flex flex-col justify-end select-none">
          <Link
            href={getMediaHref(lead.media)}
            aria-label={`View details for ${lead.media.title}`}
            className="absolute inset-0 z-10 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset rounded-xl"
          />

          <PosterImage
            src={lead.media.backdropUrl || lead.media.posterUrl}
            title={lead.media.title}
            mediaType={lead.media.mediaType}
            releaseYear={lead.media.releaseYear}
            sizes="(max-width: 1024px) 100vw, 60vw"
            priority
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-103 pointer-events-none"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-linear-to-t from-chrome/95 via-chrome/35 to-transparent"
          />

          {/* Top-left flat status marker */}
          <span className="absolute top-4 left-5 z-20 pointer-events-none inline-flex items-center px-2 py-1 rounded-sm bg-brand text-brand-foreground text-[10px] font-bold uppercase tracking-[0.08em]">
            In Progress
          </span>

          {/* Bottom title + action */}
          <div className="relative z-20 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-foreground leading-[1.08] line-clamp-2">
                {lead.media.title}
              </h2>
              <p className="text-xs sm:text-[13px] font-mono text-foreground/75 mt-1.5 truncate">
                {getMediaTypeLabel(lead.media.mediaType)}
                {lead.media.releaseYear ? ` · ${lead.media.releaseYear}` : ""}
                {lead.media.creator ? ` · ${lead.media.creator}` : ""}
              </p>
            </div>

            <button
              type="button"
              disabled={isPending}
              onClick={(e) => {
                e.stopPropagation();
                onMarkDone(lead);
              }}
              className="relative z-30 shrink-0 self-start sm:self-end inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-brand text-brand-foreground text-xs font-bold hover:opacity-90 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-foreground"
            >
              <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
              <span>Mark Done</span>
            </button>
          </div>
        </article>

        {/* Right Stacked Column: Secondary Active + Spotlight Last Tracked */}
        {showSideStack && (
          <div className="flex flex-col gap-3">
            {second && (
              <div className="flex-1 rounded-xl bg-card border border-border hover:border-muted-foreground/35 transition-colors p-5 flex items-center justify-between gap-4">
                <Link
                  href={getMediaHref(second.media)}
                  className="min-w-0 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.08em] text-brand block">
                    In Progress · {getMediaTypeLabel(second.media.mediaType)}
                  </span>
                  <h3 className="text-lg sm:text-[19px] font-semibold tracking-tight text-foreground truncate mt-1">
                    {second.media.title}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {second.media.creator ||
                      second.media.genres?.slice(0, 2).join(", ") ||
                      "In progress"}
                    {second.media.releaseYear ? ` · ${second.media.releaseYear}` : ""}
                  </p>
                </Link>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onMarkDone(second)}
                  className="shrink-0 px-3 py-2 rounded-lg bg-secondary hover:bg-muted text-foreground text-[11px] font-semibold border border-input transition-colors cursor-pointer disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Mark Done
                </button>
              </div>
            )}

            {spotlightRecent && (
              <Link
                href={getMediaHref(spotlightRecent.media)}
                className="group flex-1 rounded-xl bg-card border border-border hover:border-muted-foreground/35 transition-colors p-5 flex items-center justify-between gap-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "text-[10px] font-mono font-bold uppercase tracking-[0.08em] block",
                      spotlightRecent.status === "doing"
                        ? "text-brand"
                        : spotlightRecent.status === "done"
                          ? "text-status-done"
                          : "text-status-queue",
                    )}
                  >
                    Last Tracked
                    {spotlightRecent.rating ? ` · ${spotlightRecent.rating}/5` : ""}
                  </span>
                  <h3 className="text-lg sm:text-[19px] font-semibold tracking-tight text-foreground truncate mt-1 group-hover:text-brand transition-colors">
                    {spotlightRecent.media.title}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate mt-0.5 font-mono tabular-nums">
                    {getMediaTypeLabel(spotlightRecent.media.mediaType)} ·{" "}
                    {formatRelativeTime(new Date(spotlightRecent.updatedAt))}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="shrink-0 px-3 py-2 rounded-lg bg-secondary group-hover:bg-muted text-foreground text-[11px] font-semibold border border-input transition-colors"
                >
                  Open
                </span>
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Additional Active Items (3+) */}
      {rest.length > 0 && (
        <ScrollRow
          title={
            <h3 className="text-sm font-semibold text-muted-foreground">
              Also in progress{" "}
              <span className="font-mono tabular-nums text-foreground/70">({rest.length})</span>
            </h3>
          }
          action={
            <Link
              href="/library?status=doing"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              View all &rarr;
            </Link>
          }
          contentClassName="gap-4"
        >
          {rest.map((entry) => (
            <div
              key={entry.id}
              className="w-64 sm:w-72 shrink-0 rounded-xl bg-card border border-border p-3.5 flex items-center justify-between gap-3"
            >
              <Link
                href={getMediaHref(entry.media)}
                className="min-w-0 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
              >
                <p className="text-sm font-semibold text-foreground truncate">
                  {entry.media.title}
                </p>
                <p className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                  {getMediaTypeLabel(entry.media.mediaType)}
                  {entry.media.releaseYear ? ` · ${entry.media.releaseYear}` : ""}
                </p>
              </Link>
              <button
                type="button"
                disabled={isPending}
                aria-label={`Mark ${entry.media.title} as done`}
                onClick={() => onMarkDone(entry)}
                className="size-8 rounded-lg bg-secondary hover:bg-brand hover:text-brand-foreground text-foreground flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />
              </button>
            </div>
          ))}
        </ScrollRow>
      )}
    </section>
  );
}
