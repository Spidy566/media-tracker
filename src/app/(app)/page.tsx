import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mediaItems, userMediaEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { HOME_HIDDEN_COOKIE, parseHiddenSections } from "@/lib/home-prefs";
import { normalizeBackdropUrl, normalizePosterUrl } from "@/lib/image-url";
import { getTrendingGames, getTrendingTmdb } from "@/lib/media-discover";
import type { LibraryEntry } from "@/types/entry";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard — Tracklist",
  description: "Your personal movie, TV series, and game tracking dashboard.",
};

export default async function HomePage() {
  const [currentUser, cookieStore] = await Promise.all([getCurrentUser(), cookies()]);
  if (!currentUser) {
    redirect("/login");
  }

  const hiddenCookie = cookieStore.get(HOME_HIDDEN_COOKIE)?.value;
  const hiddenSections = parseHiddenSections(hiddenCookie);
  const fetchTrending = !hiddenSections.includes("trending");

  const [rawEntries, trendingMovies, trendingTv, trendingGames] = await Promise.all([
    db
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
          backdropUrl: mediaItems.backdropUrl,
          summary: mediaItems.summary,
          creator: mediaItems.creator,
          genres: mediaItems.genres,
        },
      })
      .from(userMediaEntries)
      .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
      .where(eq(userMediaEntries.userId, currentUser.id))
      .orderBy(desc(userMediaEntries.updatedAt)),
    fetchTrending ? getTrendingTmdb("movie", 10) : Promise.resolve([]),
    fetchTrending ? getTrendingTmdb("tv", 10) : Promise.resolve([]),
    fetchTrending ? getTrendingGames(10) : Promise.resolve([]),
  ]);

  let doingCount = 0;
  let queueCount = 0;
  let doneCount = 0;
  const activeItems: LibraryEntry[] = [];
  const queueItems: LibraryEntry[] = [];
  const recentEntries: LibraryEntry[] = [];
  const trackedStatusMap: Record<string, LibraryEntry["status"]> = {};

  for (const e of rawEntries) {
    trackedStatusMap[e.media.externalId] = e.status;
    const posterUrl = normalizePosterUrl(e.media.posterUrl);
    const entry: LibraryEntry = {
      ...e,
      updatedAt: e.updatedAt.toISOString(),
      media: {
        ...e.media,
        posterUrl,
        backdropUrl: normalizeBackdropUrl(e.media.backdropUrl) || posterUrl,
      },
    };

    if (recentEntries.length < 8) {
      recentEntries.push(entry);
    }

    if (entry.status === "doing") {
      doingCount += 1;
      activeItems.push(entry);
    } else if (entry.status === "want_to") {
      queueCount += 1;
      if (queueItems.length < 12) {
        queueItems.push(entry);
      }
    } else if (entry.status === "done") {
      doneCount += 1;
    }
  }

  const libraryCounts = {
    doingCount,
    queueCount,
    doneCount,
    totalCount: rawEntries.length,
  };

  return (
    <DashboardClient
      displayName={currentUser.displayName}
      libraryCounts={libraryCounts}
      activeItems={activeItems}
      queueItems={queueItems}
      recentEntries={recentEntries}
      trendingMovies={trendingMovies}
      trendingTv={trendingTv}
      trendingGames={trendingGames}
      trackedStatusMap={trackedStatusMap}
      hiddenSections={hiddenSections}
    />
  );
}
