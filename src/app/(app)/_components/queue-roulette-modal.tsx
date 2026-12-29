"use client";

import { Dices, Play, RefreshCw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { PosterImage } from "@/components/poster-image";
import { getMediaTypeLabel } from "@/lib/media-formatters";
import { getMediaHref } from "@/lib/utils";
import type { LibraryEntry } from "@/types/entry";

interface QueueRouletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: LibraryEntry[];
  onStartDoing: (entry: LibraryEntry) => void;
}

export function QueueRouletteModal({
  isOpen,
  onClose,
  entries,
  onStartDoing,
}: QueueRouletteModalProps) {
  const router = useRouter();
  const [selectedEntry, setSelectedEntry] = useState<LibraryEntry | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSpinInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const spin = useCallback(() => {
    if (entries.length === 0) return;
    clearSpinInterval();
    setIsSpinning(true);

    let counter = 0;
    intervalRef.current = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * entries.length);
      setSelectedEntry(entries[randomIndex]);
      counter++;

      if (counter > 14) {
        clearSpinInterval();
        const finalIndex = Math.floor(Math.random() * entries.length);
        setSelectedEntry(entries[finalIndex]);
        setIsSpinning(false);
      }
    }, 70);
  }, [entries, clearSpinInterval]);

  useEffect(() => {
    if (!isOpen) {
      clearSpinInterval();
      setIsSpinning(false);
      return;
    }
    if (entries.length > 0) {
      spin();
    }
    return () => clearSpinInterval();
  }, [isOpen, entries.length, spin, clearSpinInterval]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 animate-in fade-in-0 duration-150" />

        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-xl border border-input bg-card p-6 shadow-2xl shadow-black/50 flex flex-col gap-5 outline-none animate-in fade-in-0 zoom-in-95 duration-150">
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close modal"
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </Dialog.Close>

          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-secondary text-brand flex items-center justify-center shrink-0">
              <Dices className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <Dialog.Title className="text-base font-bold text-foreground">
                Queue Roulette
              </Dialog.Title>
              <Dialog.Description className="text-xs text-muted-foreground">
                Pick a random title from your queue.
              </Dialog.Description>
            </div>
          </div>

          {entries.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Your queue is empty. Save a few movies, TV series, or games to roll.
            </div>
          ) : selectedEntry ? (
            <div className="flex flex-col items-center text-center gap-3 py-1">
              <div className="relative aspect-2/3 w-36 rounded-lg overflow-hidden border border-border bg-muted">
                <PosterImage
                  src={selectedEntry.media.posterUrl}
                  title={selectedEntry.media.title}
                  mediaType={selectedEntry.media.mediaType}
                  sizes="150px"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col gap-1 items-center">
                <span className="text-[11px] uppercase font-bold font-mono tabular-nums tracking-wider px-2 py-0.5 rounded-sm bg-muted border border-border text-muted-foreground">
                  {getMediaTypeLabel(selectedEntry.media.mediaType)} ·{" "}
                  {selectedEntry.media.releaseYear || "TBA"}
                </span>
                <h3 className="text-lg font-bold text-foreground tracking-tight">
                  {selectedEntry.media.title}
                </h3>
                {selectedEntry.media.summary && (
                  <p className="text-xs text-muted-foreground line-clamp-2 max-w-xs mt-0.5">
                    {selectedEntry.media.summary}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 w-full pt-3">
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={spin}
                  className="flex-1 py-2.5 px-3 rounded-lg border border-input bg-secondary hover:bg-muted text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`size-3.5 ${isSpinning ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Spin again
                </button>

                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    onStartDoing(selectedEntry);
                    onClose();
                    router.push(getMediaHref(selectedEntry.media));
                  }}
                  className="flex-1 py-2.5 px-3 rounded-lg bg-brand text-brand-foreground text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer active:scale-[0.98] disabled:opacity-50"
                >
                  <Play className="size-3.5 fill-current" aria-hidden="true" />
                  Start now
                </button>
              </div>

              <Link
                href={getMediaHref(selectedEntry.media)}
                onClick={onClose}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
              >
                View details without changing status
              </Link>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
