import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { mediaItems, userMediaEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizePosterUrl } from "@/lib/image-url";
import type { LibraryEntry } from "@/types/entry";
import { LibraryClient } from "./library-client";

export const metadata: Metadata = {
  title: "Library — Tracklist",
  description: "Browse and manage your tracked movies, TV series, and games.",
};

function LibrarySkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-3 border-b border-border pb-3">
        <div className="flex gap-4">
          {["all", "queue", "doing", "done"].map((key) => (
            <div key={key} className="h-7 w-20 rounded-md bg-muted animate-pulse" />
          ))}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="h-9 w-32 rounded-lg bg-card border border-border animate-pulse" />
          <div className="flex gap-2.5">
            <div className="h-9 flex-1 sm:w-56 rounded-lg bg-card border border-border animate-pulse" />
            <div className="h-9 w-36 rounded-lg bg-card border border-border animate-pulse" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4 sm:gap-5">
        {Array.from({ length: 12 }, (_, i) => `lib-skel-${i}`).map((key) => (
          <div key={key} className="space-y-2">
            <div className="aspect-2/3 w-full rounded-lg bg-card border border-border animate-pulse" />
            <div className="h-3.5 w-4/5 rounded-sm bg-muted animate-pulse" />
            <div className="h-3 w-1/2 rounded-sm bg-muted/70 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function LibraryPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect("/login");
  }

  const rawEntries = await db
    .select({
      id: userMediaEntries.id,
      status: userMediaEntries.status,
      rating: userMediaEntries.rating,
      reviewNote: userMediaEntries.reviewNote,
      updatedAt: userMediaEntries.updatedAt,
      media: {
        id: mediaItems.id,
        externalId: mediaItems.externalId,
        mediaType: mediaItems.mediaType,
        title: mediaItems.title,
        releaseYear: mediaItems.releaseYear,
        posterUrl: mediaItems.posterUrl,
        creator: mediaItems.creator,
        genres: mediaItems.genres,
      },
    })
    .from(userMediaEntries)
    .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
    .where(eq(userMediaEntries.userId, currentUser.id))
    .orderBy(desc(userMediaEntries.updatedAt));

  const entries: LibraryEntry[] = rawEntries.map((e) => ({
    ...e,
    updatedAt: e.updatedAt.toISOString(),
    media: {
      ...e.media,
      posterUrl: normalizePosterUrl(e.media.posterUrl),
    },
  }));

  return (
    <div className="w-full px-4 sm:px-6 md:px-8 lg:px-11 py-7 sm:py-8 flex-1 space-y-5">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl sm:text-[32px] font-bold tracking-tight text-foreground leading-[1.08]">
          Library
        </h1>
        {entries.length > 0 && (
          <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
            {entries.length} {entries.length === 1 ? "title" : "titles"}
          </span>
        )}
      </div>

      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryClient initialEntries={entries} />
      </Suspense>
    </div>
  );
}
