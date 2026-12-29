"use client";

import { Anchor, Bookmark, Check, Play } from "lucide-react";
import Link from "next/link";
import { PosterImage } from "@/components/poster-image";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { MediaStatus } from "@/db/schema";
import { getMediaTypeLabel } from "@/lib/media-formatters";
import { cn } from "@/lib/utils";

export type { MediaStatus };

type QuickStatus = "want_to" | "doing" | "done";

const STATUS_ACTIONS: Array<{
  status: QuickStatus;
  label: string;
  activeLabel: string;
  icon: typeof Bookmark;
  activeClass: string;
}> = [
  {
    status: "want_to",
    label: "Queue",
    activeLabel: "In Queue",
    icon: Bookmark,
    activeClass: "bg-status-queue/20 text-status-queue",
  },
  {
    status: "doing",
    label: "In Progress",
    activeLabel: "Playing / Watching",
    icon: Play,
    activeClass: "bg-status-doing/20 text-status-doing",
  },
  {
    status: "done",
    label: "Done",
    activeLabel: "Completed",
    icon: Check,
    activeClass: "bg-status-done/20 text-status-done",
  },
];

export interface MediaCardProps {
  title: string;
  mediaType: "movie" | "tv" | "game";
  posterUrl: string | null;
  releaseYear?: number | null;
  subtitle?: string | null;
  href?: string;
  currentStatus?: MediaStatus | null;
  /** Kept for backwards compatibility; touch actions are always accessible now. */
  activeTab?: string;
  showCaption?: boolean;
  showStatusDot?: boolean;
  allowedStatuses?: QuickStatus[];
  onQuickStatus?: (status: QuickStatus) => void;
  onRemove?: () => void;
  isAnchored?: boolean;
  onAnchor?: () => void;
  onClick?: () => void;
  priority?: boolean;
}

export function MediaCard({
  title,
  mediaType,
  posterUrl,
  releaseYear,
  subtitle,
  href,
  currentStatus = null,
  showCaption = true,
  showStatusDot = true,
  allowedStatuses = ["want_to", "doing", "done"],
  onQuickStatus,
  onRemove,
  isAnchored = false,
  onAnchor,
  onClick,
  priority = false,
}: MediaCardProps) {
  const statusAttribute =
    currentStatus === "want_to"
      ? "queue"
      : currentStatus === "doing"
        ? "progress"
        : currentStatus === "done"
          ? "done"
          : "none";

  const fullTitle = `${title}${releaseYear ? ` (${releaseYear})` : ""}`;
  const visibleActions = STATUS_ACTIONS.filter((a) => allowedStatuses.includes(a.status));

  const statusDotClass =
    currentStatus === "doing"
      ? "bg-brand"
      : currentStatus === "done"
        ? "bg-status-done"
        : currentStatus === "want_to"
          ? "bg-muted-foreground"
          : null;

  return (
    <article
      data-status={statusAttribute}
      className="group relative flex flex-col w-full gap-2 select-none"
    >
      {/* 2:3 Poster Frame */}
      <div className="relative aspect-2/3 w-full overflow-hidden rounded-lg bg-card">
        <PosterImage
          src={posterUrl}
          title={title}
          mediaType={mediaType}
          releaseYear={releaseYear}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 15vw"
          priority={priority}
          className="object-cover"
        />

        {/* Hairline Ring (highlights in brand color when anchored) */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-10 rounded-lg transition-colors duration-150",
            isAnchored
              ? "ring-2 ring-inset ring-brand"
              : "ring-1 ring-inset ring-border group-hover:ring-muted-foreground/45 group-focus-within:ring-muted-foreground/45",
          )}
        />

        {/* Subtle hover veil on pointer devices only (never clouds touch posters) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-chrome/45 opacity-0 transition-opacity duration-150 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100"
        />

        {/* Primary Stretched Navigation Link with Tooltip */}
        <Tooltip>
          <TooltipTrigger asChild>
            {href ? (
              <Link
                href={href}
                aria-label={fullTitle}
                className="absolute inset-0 z-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            ) : onClick ? (
              <button
                type="button"
                aria-label={fullTitle}
                onClick={onClick}
                className="absolute inset-0 z-10 w-full h-full cursor-pointer rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            ) : (
              <div className="absolute inset-0 z-10 rounded-lg" />
            )}
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={6}>
            <div className="text-center">
              <span>{fullTitle}</span>
              {subtitle && (
                <span className="block text-[11px] text-muted-foreground">{subtitle}</span>
              )}
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Top-left tiny status dot (only on mixed discovery grids when enabled) */}
        {showStatusDot && statusDotClass && (
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 z-20 pointer-events-none size-2.5 rounded-full ring-2 ring-chrome"
          >
            <span className={cn("block size-full rounded-full", statusDotClass)} />
          </span>
        )}

        {/* Top-right Anchor trigger (Explore similarity mode) */}
        {onAnchor && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={isAnchored ? "Clear anchor" : `Find titles similar to ${title}`}
                aria-pressed={isAnchored}
                onClick={(e) => {
                  e.stopPropagation();
                  onAnchor();
                }}
                className={cn(
                  "absolute top-2 right-2 z-20 grid size-7.5 place-items-center rounded-full border transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isAnchored
                    ? "bg-brand text-brand-foreground border-brand opacity-100"
                    : "bg-chrome/90 border-input text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100",
                )}
              >
                <Anchor className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {isAnchored ? "Clear anchor" : "Find similar"}
            </TooltipContent>
          </Tooltip>
        )}

        {/* Quick-Status Icon Row — hover/focus on desktop, subtle and tappable on touch */}
        {onQuickStatus && visibleActions.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100">
            <div className="flex items-center gap-0.5 rounded-lg bg-chrome/90 p-0.5 border border-input/80">
              {visibleActions.map((action) => {
                const Icon = action.icon;
                const isActive = currentStatus === action.status;
                const tooltipText =
                  isActive && onRemove
                    ? "Remove from library"
                    : isActive
                      ? action.activeLabel
                      : action.label;

                return (
                  <Tooltip key={action.status}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={tooltipText}
                        aria-pressed={isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isActive && onRemove) {
                            onRemove();
                            return;
                          }
                          onQuickStatus(action.status);
                        }}
                        className={cn(
                          "grid size-7.5 place-items-center rounded-md transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isActive
                            ? action.activeClass
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                        )}
                      >
                        <Icon
                          className="size-3.5"
                          strokeWidth={action.status === "done" ? 2 : 1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" sideOffset={8}>
                      {tooltipText}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Clean 2-line caption (non-interactive text so each card keeps a single tab stop) */}
      {showCaption && (
        <div className="min-w-0 pointer-events-none">
          <p className="text-[13px] font-semibold text-foreground truncate group-hover:text-brand transition-colors">
            {title}
          </p>
          <p className="text-[11px] font-mono text-muted-foreground truncate tabular-nums">
            {subtitle || `${getMediaTypeLabel(mediaType)}${releaseYear ? ` · ${releaseYear}` : ""}`}
          </p>
        </div>
      )}
    </article>
  );
}
