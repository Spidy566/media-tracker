"use client";

import { useMutation } from "@tanstack/react-query";
import { Bookmark, Check, Play, Star, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { MediaStatus } from "@/db/schema";
import { deleteEntryApi, logEntryApi } from "@/lib/api-entries";
import { getStatusLabel } from "@/lib/media-formatters";
import { cn } from "@/lib/utils";
import type { Entry } from "@/types/entry";

const STAR_VALUES = [1, 2, 3, 4, 5];
const MAX_NOTE_LENGTH = 280;

interface MediaLogCardProps {
  media: Entry["media"] & { summary: string | null };
  initialEntry: Entry | null;
}

const STATUS_BUTTONS: Array<{
  status: MediaStatus;
  label: string;
  title: string;
  icon: typeof Bookmark;
  activeClass: string;
}> = [
  {
    status: "want_to",
    label: "Queue",
    title: "Add to Queue / Backlog",
    icon: Bookmark,
    activeClass: "bg-status-queue/15 text-status-queue border-status-queue/30 shadow-xs",
  },
  {
    status: "doing",
    label: "In Progress",
    title: "Currently Watching / Playing",
    icon: Play,
    activeClass: "bg-status-doing/15 text-status-doing border-status-doing/30 shadow-xs",
  },
  {
    status: "done",
    label: "Done",
    title: "Mark as Completed / Played",
    icon: Check,
    activeClass: "bg-status-done/15 text-status-done border-status-done/30 shadow-xs",
  },
];

interface UpdateVariables {
  status?: MediaStatus;
  newRating?: number | null;
  newNote?: string | null;
  autoAssignedStatus?: MediaStatus | null;
  prevStatus: MediaStatus | null;
  prevRating: number | null;
  prevNote: string;
}

export function MediaLogCard({ media, initialEntry }: MediaLogCardProps) {
  const router = useRouter();

  const [activeStatus, setActiveStatus] = useState<MediaStatus | null>(
    initialEntry?.status ?? null,
  );
  const [rating, setRating] = useState<number | null>(initialEntry?.rating ?? null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [note, setNote] = useState<string>(initialEntry?.reviewNote ?? "");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const { mutate: updateEntry, isPending } = useMutation({
    mutationFn: async ({ status, newRating, newNote }: UpdateVariables) => {
      const resolvedNote =
        newNote !== undefined ? (newNote ?? "").trim() || null : note.trim() || null;

      return logEntryApi({
        media,
        status: status || activeStatus || (newRating !== undefined ? "done" : "want_to"),
        rating: newRating !== undefined ? newRating : rating,
        reviewNote: resolvedNote,
      });
    },
    onSuccess: (_data, variables) => {
      if (variables.newNote !== undefined) {
        setNote((variables.newNote ?? "").trim());
        setNoteError(null);
        setIsEditingNote(false);
      }
      router.refresh();
      if (variables.autoAssignedStatus) {
        toast.success(`Marked as ${getStatusLabel(variables.autoAssignedStatus)}`, {
          description: media.title,
        });
      } else {
        toast.success("Updated your log", { description: media.title });
      }
    },
    onError: (err: Error, variables) => {
      setActiveStatus(variables.prevStatus);
      setRating(variables.prevRating);

      // Never wipe a user's typed review draft on save failure.
      if (variables.newNote !== undefined) {
        const message =
          err.message && err.message !== "Unauthorized"
            ? err.message
            : "Failed to save note. Your draft is preserved.";
        setNoteError(message);
        setIsEditingNote(true);
        if (err.message !== "Unauthorized") {
          toast.error(message);
        }
        return;
      }

      if (err.message !== "Unauthorized") {
        toast.error(err.message || "Failed to update log");
      }
    },
  });

  const { mutate: removeEntry, isPending: isDeleting } = useMutation({
    mutationFn: async () => {
      if (!initialEntry) return;
      return deleteEntryApi(initialEntry.id);
    },
    onSuccess: () => {
      router.refresh();
      setActiveStatus(null);
      setRating(null);
      setNote("");
      setNoteError(null);
      setIsConfirmingDelete(false);
      toast.info("Removed from your library", { description: media.title });
    },
    onError: (err: Error) => {
      setIsConfirmingDelete(false);
      toast.error(err.message || "Failed to remove entry");
    },
  });

  const isBusy = isPending || isDeleting;

  const handleStatusClick = (status: MediaStatus) => {
    const prevStatus = activeStatus;
    setActiveStatus(status);
    updateEntry({
      status,
      prevStatus,
      prevRating: rating,
      prevNote: note,
    });
  };

  const handleRatingClick = (star: number) => {
    const prevStatus = activeStatus;
    const prevRating = rating;
    const next = rating === star ? null : star;
    const autoAssignedStatus: MediaStatus | null = !activeStatus && next !== null ? "done" : null;
    setRating(next);
    if (autoAssignedStatus) {
      setActiveStatus(autoAssignedStatus);
    }
    updateEntry({
      newRating: next,
      autoAssignedStatus,
      prevStatus,
      prevRating,
      prevNote: note,
    });
  };

  const handleSaveNote = () => {
    const trimmed = note.trim();
    if (trimmed.length > MAX_NOTE_LENGTH) {
      setNoteError(`Review note must be ${MAX_NOTE_LENGTH} characters or fewer.`);
      return;
    }

    setNoteError(null);
    const prevStatus = activeStatus;
    const prevNote = initialEntry?.reviewNote ?? "";
    const autoAssignedStatus: MediaStatus | null = !activeStatus ? "want_to" : null;
    if (autoAssignedStatus) {
      setActiveStatus(autoAssignedStatus);
    }
    updateEntry({
      newNote: trimmed,
      autoAssignedStatus,
      prevStatus,
      prevRating: rating,
      prevNote,
    });
  };

  const handleCancelNote = () => {
    setNote(initialEntry?.reviewNote ?? "");
    setNoteError(null);
    setIsEditingNote(false);
  };

  const noteRemaining = MAX_NOTE_LENGTH - note.length;

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3.5">
      {/* 1. Status Pipeline Switcher */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
          Log status
        </span>
        <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-lg border border-border">
          {STATUS_BUTTONS.map(({ status, label, title, icon: Icon, activeClass }) => {
            const isActive = activeStatus === status;
            return (
              <button
                key={status}
                type="button"
                title={title}
                aria-pressed={isActive}
                disabled={isBusy}
                onClick={() => handleStatusClick(status)}
                className={cn(
                  "flex flex-col items-center justify-center py-2 px-1 rounded-md text-[11px] font-semibold transition-colors border cursor-pointer select-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? activeClass
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-card/60",
                )}
              >
                <Icon
                  className={cn("size-3.5 mb-1", isActive ? "stroke-[2.4]" : "stroke-[2]")}
                  aria-hidden="true"
                />
                <span className="leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Interactive 5-Star Rating */}
      <div className="pt-3 border-t border-border">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Your Rating
          </span>
          {rating ? (
            <span className="text-xs font-mono font-semibold text-rating tabular-nums flex items-center gap-1">
              <span aria-hidden="true">★</span>
              <span>{rating} / 5</span>
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              {activeStatus ? "Click to rate" : "Sets Done"}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted border border-border">
          {STAR_VALUES.map((star) => {
            const isSelected = rating === star;
            const isLit =
              hoverRating !== null ? hoverRating >= star : rating !== null && rating >= star;
            return (
              <button
                key={star}
                type="button"
                disabled={isBusy}
                aria-pressed={isSelected}
                aria-label={
                  isSelected ? `Clear ${star} star rating` : `Rate ${star} out of 5 stars`
                }
                title={isSelected ? "Click again to clear rating" : `Rate ${star}/5`}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(null)}
                onClick={() => handleRatingClick(star)}
                className="p-1 cursor-pointer transition-transform hover:scale-115 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded disabled:opacity-50"
              >
                <Star
                  aria-hidden="true"
                  className={cn(
                    "size-4 transition-colors",
                    isLit
                      ? "fill-rating text-rating"
                      : "text-muted-foreground/40 hover:text-muted-foreground",
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Review Note / Mini-review */}
      <div className="pt-3 border-t border-border">
        {!isEditingNote && note ? (
          <div className="space-y-1.5 p-3 rounded-lg bg-muted border border-border">
            <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap break-words">
              &ldquo;{note}&rdquo;
            </p>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setNoteError(null);
                setIsEditingNote(true);
              }}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground underline cursor-pointer disabled:opacity-50"
            >
              Edit note
            </button>
          </div>
        ) : isEditingNote ? (
          <div className="space-y-2">
            <textarea
              value={note}
              maxLength={MAX_NOTE_LENGTH}
              aria-label="Review note"
              aria-invalid={Boolean(noteError)}
              onChange={(e) => {
                setNote(e.target.value);
                if (noteError) setNoteError(null);
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleSaveNote();
                }
              }}
              placeholder="Write a short note or review (Ctrl/⌘ + Enter to save)..."
              rows={3}
              className="w-full text-xs bg-background border border-input rounded-lg p-2.5 text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors resize-none"
            />

            {noteError && (
              <p role="alert" className="text-[11px] text-destructive font-medium">
                {noteError}
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-[11px] font-mono tabular-nums",
                  noteRemaining <= 20 ? "text-brand font-semibold" : "text-muted-foreground",
                )}
              >
                {note.length}/{MAX_NOTE_LENGTH}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleCancelNote}
                  className="text-xs px-2.5 py-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleSaveNote}
                  className="text-xs font-bold px-3 py-1 rounded-lg bg-brand text-brand-foreground hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setNoteError(null);
              setIsEditingNote(true);
            }}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center gap-1 font-medium disabled:opacity-50"
          >
            <span>+ Add review note</span>
          </button>
        )}
      </div>

      {/* 4. Remove Entry from Library */}
      {initialEntry && (
        <div className="pt-2 border-t border-border">
          {isConfirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => removeEntry()}
                className="flex-1 text-xs font-semibold py-1.5 px-2.5 rounded-lg bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Removing..." : "Confirm Remove"}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setIsConfirmingDelete(false)}
                className="text-xs font-medium py-1.5 px-2.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsConfirmingDelete(true)}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-destructive cursor-pointer transition-colors py-1 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>Remove from Library</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
