import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { type MediaStatus, mediaItems, userMediaEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getTrendingGames, getTrendingTmdb } from "@/lib/media-discover";
import type { UnifiedSearchResult } from "@/types/search";
import { ExploreClient } from "./explore-client";

export const metadata: Metadata = {
  title: "Explore — Tracklist",
  description: "Explore the catalog and discover related movies, TV shows, and games.",
};

// TMDB's trending endpoint returns 20 items per page, so match across all three sources.
const TRENDING_LIMIT = 20;

export default async function ExplorePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [movies, tvShows, games, userEntries] = await Promise.all([
    getTrendingTmdb("movie", TRENDING_LIMIT),
    getTrendingTmdb("tv", TRENDING_LIMIT),
    getTrendingGames(TRENDING_LIMIT),
    db
      .select({
        id: userMediaEntries.id,
        status: userMediaEntries.status,
        externalId: mediaItems.externalId,
      })
      .from(userMediaEntries)
      .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
      .where(eq(userMediaEntries.userId, user.id)),
  ]);

  // Construct initial tracked map for fast client lookup
  const initialTrackedMap: Record<string, { id: string; status: MediaStatus }> = {};
  for (const entry of userEntries) {
    initialTrackedMap[entry.externalId] = {
      id: entry.id,
      status: entry.status,
    };
  }

  // Interleave movies, games, and tv shows for a diverse, balanced dense wall
  const maxLength = Math.max(movies.length, tvShows.length, games.length);
  const initialTitles: UnifiedSearchResult[] = [];

  for (let i = 0; i < maxLength; i++) {
    if (movies[i]) initialTitles.push(movies[i]);
    if (games[i]) initialTitles.push(games[i]);
    if (tvShows[i]) initialTitles.push(tvShows[i]);
  }

  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <ExploreClient initialTitles={initialTitles} initialTrackedMap={initialTrackedMap} />
    </Suspense>
  );
}
