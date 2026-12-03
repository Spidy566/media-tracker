"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface ScrollRowProps {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function ScrollRow({
  title,
  action,
  children,
  className,
  contentClassName,
}: ScrollRowProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    dragFree: true,
    containScroll: "trimSnaps",
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;

    const update = () => {
      setCanScrollLeft(emblaApi.canScrollPrev());
      setCanScrollRight(emblaApi.canScrollNext());
    };

    update();
    emblaApi.on("select", update);
    emblaApi.on("reInit", update);

    return () => {
      emblaApi.off("select", update);
      emblaApi.off("reInit", update);
    };
  }, [emblaApi]);

  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <div className={cn("space-y-4 group/row", className)}>
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          {typeof title === "string" ? (
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground truncate">
              {title}
            </h2>
          ) : (
            title
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {action && <div className="flex items-center">{action}</div>}

          {hasOverflow && (
            <div className="flex [@media(hover:none)]:hidden items-center gap-1.5 opacity-70 group-hover/row:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => emblaApi?.scrollPrev()}
                disabled={!canScrollLeft}
                aria-label="Scroll left"
                className="size-9 rounded-full border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:opacity-30 disabled:pointer-events-none disabled:cursor-not-allowed shadow-sm"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => emblaApi?.scrollNext()}
                disabled={!canScrollRight}
                aria-label="Scroll right"
                className="size-9 rounded-full border border-border bg-card hover:bg-muted text-foreground flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:opacity-30 disabled:pointer-events-none disabled:cursor-not-allowed shadow-sm"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Embla Carousel Viewport + Edge Fades + Floating Arrows */}
      <div className="relative">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Scroll left"
            className="[@media(hover:none)]:hidden opacity-0 group-hover/row:opacity-100 transition-opacity absolute left-2 top-1/2 -translate-y-1/2 z-30 size-11 rounded-full bg-popover/90 hover:bg-popover text-foreground border border-border backdrop-blur-md flex items-center justify-center cursor-pointer shadow-xl focus:opacity-100"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
        )}

        {canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 bottom-3 w-12 sm:w-16 bg-linear-to-r from-background to-transparent z-10 transition-opacity duration-200"
          />
        )}

        <div ref={emblaRef} className="overflow-hidden">
          <div className={cn("flex gap-5 pb-3", contentClassName)}>{children}</div>
        </div>

        {canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-3 w-12 sm:w-16 bg-linear-to-l from-background to-transparent z-10 transition-opacity duration-200"
          />
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Scroll right"
            className="[@media(hover:none)]:hidden opacity-0 group-hover/row:opacity-100 transition-opacity absolute right-2 top-1/2 -translate-y-1/2 z-30 size-11 rounded-full bg-popover/90 hover:bg-popover text-foreground border border-border backdrop-blur-md flex items-center justify-center cursor-pointer shadow-xl focus:opacity-100"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
