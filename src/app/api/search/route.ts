import { and, eq, inArray } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { type MediaStatus, mediaItems, userMediaEntries } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { igdbFetch } from "@/lib/igdb";
import { mapIgdbGameToSearchResult, mapTmdbItemToSearchResult } from "@/lib/media-discover";
import { tmdbFetch } from "@/lib/tmdb";
import type { IGDBGameItem } from "@/types/igdb";
import type { UnifiedSearchResult } from "@/types/search";
import type { TMDBResponse } from "@/types/tmdb";

export async function GET(request: NextRequest) {
  const authResult = await requireUser(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }
  const currentUser = authResult;

  const query = request.nextUrl.searchParams.get("q");

  if (!query?.trim()) {
    return NextResponse.json({ results: [] });
  }

  const cleanQuery = query
    .trim()
    .replace(/[\r\n]+/g, " ")
    .slice(0, 100);

  // Run searches across TMDB (Movies & TV) and IGDB (Games) in parallel
  const [moviesRes, tvRes, gamesRes] = await Promise.allSettled([
    tmdbFetch(`/search/movie?query=${encodeURIComponent(cleanQuery)}&include_adult=false`),
    tmdbFetch(`/search/tv?query=${encodeURIComponent(cleanQuery)}&include_adult=false`),
    (async () => {
      const safeQuery = cleanQuery.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      const apicalypse = `search "${safeQuery}"; fields name,cover.url,first_release_date,summary,genres.name,involved_companies.company.name; limit 10;`;
      return igdbFetch("/games", apicalypse);
    })(),
  ]);

  if (
    moviesRes.status === "rejected" &&
    tvRes.status === "rejected" &&
    gamesRes.status === "rejected"
  ) {
    console.error("All search providers failed:", {
      movies: moviesRes.reason,
      tv: tvRes.reason,
      games: gamesRes.reason,
    });
    return NextResponse.json({ error: "Search providers failed to load" }, { status: 502 });
  }

  const results: UnifiedSearchResult[] = [];

  for (const [mediaType, res] of [
    ["movie", moviesRes],
    ["tv", tvRes],
  ] as const) {
    if (res.status === "fulfilled" && Array.isArray(res.value?.results)) {
      const data = res.value as TMDBResponse;
      results.push(
        ...data.results.slice(0, 8).map((item) => mapTmdbItemToSearchResult(item, mediaType)),
      );
    }
  }

  // Parse Games
  if (gamesRes.status === "fulfilled" && Array.isArray(gamesRes.value)) {
    const gameData = gamesRes.value as IGDBGameItem[];
    results.push(...gameData.slice(0, 8).map(mapIgdbGameToSearchResult));
  }

  // Hydrate the logged-in user's existing entry status for matched catalog items
  const statusMap = new Map<string, MediaStatus>();
  if (results.length > 0) {
    try {
      const externalIds = results.map((r) => r.externalId);
      const existing = await db
        .select({
          externalId: mediaItems.externalId,
          status: userMediaEntries.status,
        })
        .from(userMediaEntries)
        .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
        .where(
          and(
            eq(userMediaEntries.userId, currentUser.id),
            inArray(mediaItems.externalId, externalIds),
          ),
        );
      for (const row of existing) {
        statusMap.set(row.externalId, row.status);
      }
    } catch (err) {
      console.warn("Failed to hydrate tracked status in search:", err);
    }
  }

  return NextResponse.json({
    results: results.map((r) => ({
      ...r,
      currentStatus: statusMap.get(r.externalId) ?? null,
    })),
  });
}
