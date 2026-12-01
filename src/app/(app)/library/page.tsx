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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-4 sm:space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Library
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="h-40 animate-pulse bg-muted/40 border border-border rounded-2xl" />
        }
      >
        <LibraryClient initialEntries={entries} />
      </Suspense>
    </div>
  );
}
