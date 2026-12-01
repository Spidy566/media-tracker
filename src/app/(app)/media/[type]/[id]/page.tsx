import { Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { PosterImage } from "@/components/poster-image";
import type { MediaType } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getMediaDetails } from "@/lib/media-details";
import { getMediaTypeLabel } from "@/lib/media-formatters";
import { getHeroTitleSizeClass } from "@/lib/typography";
import { cn } from "@/lib/utils";
import type { Entry } from "@/types/entry";
import type { MediaDetails } from "@/types/media-details";
import { CastSection } from "./_components/cast-section";
import { CollectionSection } from "./_components/collection-section";
import { CrewSection } from "./_components/crew-section";
import { FriendsActivitySection } from "./_components/friends-activity-section";
import { GameDetailsSection } from "./_components/game-details-section";
import { MediaDetailBanner } from "./_components/media-detail-banner";
import { MediaFactsStrip } from "./_components/media-facts-strip";
import { MediaLogCard } from "./_components/media-log-card";
import { MoreLikeThisSection } from "./_components/more-like-this-section";
import { TrailerEmbed } from "./_components/trailer-embed";
import { TvDetailsSection } from "./_components/tv-details-section";
import { WatchProvidersSection } from "./_components/watch-providers-section";

function isValidMediaType(type: string): type is MediaType {
  return type === "movie" || type === "tv" || type === "game";
}

const getCachedMediaDetails = cache((type: MediaType, id: string, userId: string) =>
  getMediaDetails(type, id, userId),
);

function getCreatorByline(details: MediaDetails, type: MediaType) {
  if (!details.creator) return null;

  if (details.directors && details.directors.length > 0) {
    return {
      text: `Directed by ${details.creator}`,
      href: `/person/${details.directors[0].id}`,
    };
  }

  if (details.creators && details.creators.length > 0) {
    return {
      text: `Created by ${details.creator}`,
      href: `/person/${details.creators[0].id}`,
    };
  }

  const prefix = type === "movie" ? "Directed by" : type === "tv" ? "Created by" : "Developed by";
  return {
    text: `${prefix} ${details.creator}`,
    href: null,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}): Promise<Metadata> {
  const { type, id } = await params;
  if (!isValidMediaType(type) || !/^\d+$/.test(id)) {
    return { title: "Title Not Found — Tracklist" };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { title: "Tracklist" };
  }

  const details = await getCachedMediaDetails(type, id, currentUser.id);
  if (!details) {
    return { title: "Title Not Found — Tracklist" };
  }

  const yearSuffix = details.releaseYear ? ` (${details.releaseYear})` : "";
  return {
    title: `${details.title}${yearSuffix} — Tracklist`,
    description: details.summary || `${details.title} on Tracklist.`,
  };
}

export default async function MediaDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;

  if (!isValidMediaType(type) || !/^\d+$/.test(id)) {
    notFound();
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  const details = await getCachedMediaDetails(type, id, currentUser.id);
  if (!details) {
    notFound();
  }

  let myEntry: Entry | null = null;
  const friendEntries: Entry[] = [];
  for (const entry of details.squadEntries) {
    if (entry.user.id === currentUser.id) {
      myEntry = entry;
    } else {
      friendEntries.push(entry);
    }
  }

  const mediaData = {
    id: details.id,
    externalId: details.externalId,
    mediaType: details.mediaType,
    title: details.title,
    releaseYear: details.releaseYear,
    posterUrl: details.posterUrl,
    backdropUrl: details.backdropUrl,
    creator: details.creator,
    summary: details.summary,
    genres: details.genres,
  };

  const typeLabel = getMediaTypeLabel(type);
  const creatorByline = getCreatorByline(details, type);

  return (
    <div className="flex-1 bg-background text-foreground pb-16">
      {/* 1. Cinematic Backdrop Banner (Letterboxd / Backloggd) */}
      <MediaDetailBanner
        backdropUrl={details.backdropUrl}
        posterUrl={details.posterUrl}
        title={details.title}
      >
        {/* 2. Responsive 2-Column Split: Sticky Sidebar + Main Editorial Column */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: Poster, Letterboxd Stats Bar, Log Card & Where to Watch */}
          <div className="w-full lg:w-72 shrink-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
            {/* Desktop Large Poster Artwork (2:3 aspect with hairline frame) */}
            <div className="hidden lg:block relative aspect-2/3 w-full rounded-2xl overflow-hidden bg-card border border-border shadow-2xl">
              <PosterImage
                src={details.posterUrl}
                title={details.title}
                mediaType={type}
                sizes="288px"
                priority
                className="object-cover"
              />
            </div>

            {/* Mobile Header Flow (Backloggd mobile layout: compact cover + title lockup) */}
            <div className="flex gap-4 items-start lg:hidden">
              <div className="w-28 sm:w-36 shrink-0 aspect-2/3 rounded-xl overflow-hidden bg-card border border-border shadow-lg relative">
                <PosterImage
                  src={details.posterUrl}
                  title={details.title}
                  mediaType={type}
                  sizes="(max-width: 640px) 112px, 144px"
                  priority
                  className="object-cover"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5 pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
                  <span className="font-mono text-foreground/80">
                    {details.releaseYear || "TBA"}
                  </span>
                  <span>•</span>
                  <span>{typeLabel}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-tight text-foreground leading-[1.05] line-clamp-3">
                  {details.title}
                </h1>

                {creatorByline &&
                  (creatorByline.href ? (
                    <Link
                      href={creatorByline.href}
                      className="text-xs text-muted-foreground font-medium truncate hover:text-brand transition block"
                    >
                      {creatorByline.text}
                    </Link>
                  ) : (
                    <p className="text-xs text-muted-foreground font-medium truncate">
                      {creatorByline.text}
                    </p>
                  ))}

                {details.externalScore !== null && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-card border border-border text-xs text-foreground font-medium mt-1">
                    <Star className="size-3 text-rating fill-rating" aria-hidden="true" />
                    <span className="font-mono font-semibold tabular-nums">
                      {details.externalScore}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {type === "game" ? "IGDB" : "TMDB"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Letterboxd Production Stats Bar (directly under poster) */}
            <div className="hidden lg:grid grid-cols-3 divide-x divide-border/60 bg-card border border-border rounded-xl py-2 px-1 text-center shadow-2xs select-none">
              <div className="px-2">
                <div className="font-mono font-semibold text-xs text-foreground flex items-center justify-center gap-1 tabular-nums">
                  <Star className="size-3 text-rating fill-rating" aria-hidden="true" />
                  <span>{details.externalScore !== null ? details.externalScore : "—"}</span>
                </div>
                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide block">
                  {type === "game" ? "IGDB" : "TMDB"}
                </span>
              </div>

              <div className="px-2">
                <div className="font-mono font-semibold text-xs text-foreground flex items-center justify-center gap-1 tabular-nums">
                  {details.squadRatingAverage !== null ? (
                    <>
                      <Star className="size-3 text-rating fill-rating" aria-hidden="true" />
                      <span>{details.squadRatingAverage.toFixed(1)}</span>
                    </>
                  ) : (
                    <span>{friendEntries.length}</span>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide block">
                  {details.squadRatingAverage !== null ? "Friends ★" : "Friends' logs"}
                </span>
              </div>

              <div className="px-2">
                <div className="font-mono font-semibold text-xs text-foreground tabular-nums">
                  {details.releaseYear || "TBA"}
                </div>
                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide block">
                  {typeLabel}
                </span>
              </div>
            </div>

            {/* Letterboxd / Backloggd Action Panel */}
            <MediaLogCard
              key={myEntry ? `${myEntry.id}-${myEntry.updatedAt}` : "new"}
              media={mediaData}
              initialEntry={myEntry}
            />

            {/* Desktop "Where to watch" panel (Letterboxd layout: lives directly under poster/action box) */}
            {type !== "game" && details.watchProviders && (
              <div className="hidden lg:block">
                <WatchProvidersSection watchProviders={details.watchProviders} />
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Editorial Title, Synopsis, Media Sections & Reviews */}
          <div className="flex-1 min-w-0 space-y-8">
            {/* Desktop Header: Year, Type, Creator, Hero Title, Tagline & Meta Pills */}
            <div className="space-y-3">
              {/* Desktop Context Row */}
              <div className="hidden lg:flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono font-medium text-foreground/80">
                  {details.releaseYear || "TBA"}
                </span>
                <span>•</span>
                <span className="font-medium text-foreground/80">{typeLabel}</span>
                {creatorByline && (
                  <>
                    <span>•</span>
                    {creatorByline.href ? (
                      <Link
                        href={creatorByline.href}
                        className="text-foreground font-medium hover:text-brand transition"
                      >
                        {creatorByline.text}
                      </Link>
                    ) : (
                      <span className="text-foreground font-medium">{creatorByline.text}</span>
                    )}
                  </>
                )}
              </div>

              {/* Display Hero Title (Desktop) */}
              <h1
                className={cn(
                  "hidden lg:block font-display leading-[0.96] tracking-tight text-balance text-foreground uppercase",
                  getHeroTitleSizeClass(details.title),
                )}
              >
                {details.title}
              </h1>

              {/* Tagline */}
              {details.tagline && (
                <p className="text-sm sm:text-base italic text-muted-foreground/85 font-normal">
                  &ldquo;{details.tagline}&rdquo;
                </p>
              )}

              {/* Genre Pills & Metadata Facts Strip */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {details.genres.map((genre) => (
                  <span
                    key={genre}
                    className="text-xs font-medium px-3 py-1 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground transition select-none"
                  >
                    {genre}
                  </span>
                ))}
                <MediaFactsStrip details={details} />
              </div>
            </div>

            {/* Synopsis / Storyline */}
            {details.summary && (
              <div className="space-y-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Overview
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-muted-foreground/90 max-w-3xl">
                  {details.summary}
                </p>
              </div>
            )}

            {/* Mobile "Where to Watch" (rendered on mobile when hidden in sidebar) */}
            {type !== "game" && details.watchProviders && (
              <div className="lg:hidden">
                <WatchProvidersSection watchProviders={details.watchProviders} />
              </div>
            )}

            {/* Games Section: How Long to Beat, Platforms, Modes, Credits, Screenshots */}
            {type === "game" ? (
              <GameDetailsSection
                timeToBeat={details.timeToBeat}
                platforms={details.platforms}
                gameModes={details.gameModes}
                developer={details.developer}
                publisher={details.publisher}
                screenshots={details.screenshots}
              />
            ) : (
              /* Movies & TV: Cast FIRST (Letterboxd priority), then Crew, then TV Seasons */
              <>
                <CastSection cast={details.cast} />
                <CrewSection
                  directors={details.directors}
                  writers={details.writers}
                  composer={details.composer}
                  composers={details.composers}
                  creators={details.creators}
                  mediaType={type}
                />
                {type === "tv" && (
                  <TvDetailsSection
                    tvNextEpisode={details.tvNextEpisode}
                    tvSeasons={details.tvSeasons}
                  />
                )}
              </>
            )}

            {/* Friends' Activity & Reviews (Letterboxd / Backloggd Style) */}
            <FriendsActivitySection friendEntries={friendEntries} />

            {/* Trailer Embed */}
            {details.trailerUrl && (
              <div className="space-y-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Trailer
                </h2>
                <TrailerEmbed trailerUrl={details.trailerUrl} title={details.title} />
              </div>
            )}

            {/* Collection / Franchise */}
            <CollectionSection
              collection={details.collection}
              franchise={details.franchise}
              mediaType={type}
            />

            {/* Recommendations / More Like This */}
            <MoreLikeThisSection recommendations={details.recommendations} />
          </div>
        </div>
      </MediaDetailBanner>
    </div>
  );
}
