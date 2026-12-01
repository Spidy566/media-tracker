import { and, eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { BackButton } from "@/app/(app)/media/[type]/[id]/back-button";
import { MediaCard } from "@/components/media-card";
import { ScrollRow } from "@/components/scroll-row";
import { type MediaStatus, mediaItems, userMediaEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizePosterUrl } from "@/lib/image-url";
import { getPersonDetails } from "@/lib/person-details";
import { HIDE_POSTERS_COOKIE } from "@/lib/poster-cookie";
import { getMediaHref } from "@/lib/utils";
import { BiographyToggle } from "./biography-toggle";
import { Filmography } from "./filmography";

// --- Helpers ---

const getCachedPersonDetails = cache((personId: number) => getPersonDetails(personId));

function computeAge(birthday: string, deathday?: string | null): string | null {
  const birth = new Date(birthday);
  if (Number.isNaN(birth.getTime())) return null;

  const end = deathday ? new Date(deathday) : new Date();
  if (Number.isNaN(end.getTime())) return null;

  const endYear = deathday ? end.getUTCFullYear() : end.getFullYear();
  const endMonth = deathday ? end.getUTCMonth() : end.getMonth();
  const endDay = deathday ? end.getUTCDate() : end.getDate();

  let age = endYear - birth.getUTCFullYear();
  if (
    endMonth < birth.getUTCMonth() ||
    (endMonth === birth.getUTCMonth() && endDay < birth.getUTCDate())
  ) {
    age--;
  }

  return deathday ? `${age} (died)` : `${age} years old`;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}

// --- Metadata ---

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return { title: "Person Not Found — Tracklist" };

  const currentUser = await getCurrentUser();
  if (!currentUser) return { title: "Tracklist" };

  const person = await getCachedPersonDetails(Number(id));
  if (!person) return { title: "Person Not Found — Tracklist" };

  return {
    title: `${person.name} — Tracklist`,
    description: person.biography
      ? person.biography.slice(0, 160)
      : `${person.name}'s filmography on Tracklist`,
  };
}

// --- Page ---

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) notFound();

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  const person = await getCachedPersonDetails(Number(id));
  if (!person) notFound();

  // Stealth mode check
  const cookieStore = await cookies();
  const savedPosters = cookieStore.get(HIDE_POSTERS_COOKIE)?.value;
  const hidePosters = savedPosters
    ? savedPosters === "1"
    : process.env.NEXT_PUBLIC_STEALTH_MODE === "true";

  // --- Library overlap ---
  const allExternalIds = new Set<string>();
  for (const c of person.castCredits) allExternalIds.add(c.externalId);
  for (const g of person.crewGroups) {
    for (const c of g.credits) allExternalIds.add(c.externalId);
  }

  const statusMap: Record<string, MediaStatus> = {};
  let loggedCount = 0;

  if (allExternalIds.size > 0) {
    try {
      const entries = await db
        .select({
          externalId: mediaItems.externalId,
          status: userMediaEntries.status,
        })
        .from(userMediaEntries)
        .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
        .where(
          and(
            eq(userMediaEntries.userId, currentUser.id),
            inArray(mediaItems.externalId, [...allExternalIds]),
          ),
        );

      for (const e of entries) {
        statusMap[e.externalId] = e.status;
      }

      loggedCount = entries.length;
    } catch (err) {
      console.warn("Failed to fetch logged titles for person:", err);
    }
  }

  const profileUrl = person.profilePath
    ? `https://image.tmdb.org/t/p/h632${person.profilePath}`
    : null;
  const initials = getInitials(person.name);
  const ageStr = person.birthday ? computeAge(person.birthday, person.deathday) : null;

  const metaParts: string[] = [];
  if (person.knownForDepartment) metaParts.push(person.knownForDepartment);
  if (ageStr) metaParts.push(ageStr);
  if (person.placeOfBirth) metaParts.push(person.placeOfBirth);

  const totalCredits =
    person.castCredits.length + person.crewGroups.reduce((acc, g) => acc + g.credits.length, 0);

  return (
    <div className="flex-1 bg-background text-foreground pb-16">
      {/* Compact header bar with back button */}
      <div className="h-16 sm:h-20 bg-muted/30 border-b border-border/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-full flex items-center">
          <BackButton />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 mt-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {/* Portrait */}
          <div className="relative size-28 sm:size-36 rounded-2xl overflow-hidden bg-muted border border-border shadow-lg shrink-0">
            {!hidePosters && profileUrl ? (
              <Image
                src={profileUrl}
                alt={person.name}
                fill
                sizes="144px"
                className="object-cover"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-card text-muted-foreground font-semibold text-2xl">
                {initials}
              </div>
            )}
          </div>

          {/* Name & Meta */}
          <div className="flex-1 min-w-0 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight">
              {person.name}
            </h1>

            {metaParts.length > 0 && (
              <p className="text-sm text-muted-foreground">{metaParts.join(" · ")}</p>
            )}

            {person.biography && <BiographyToggle text={person.biography} />}
          </div>
        </div>

        {/* Known for */}
        {person.knownFor.length > 0 && (
          <ScrollRow title={<h2 className="text-xs font-semibold text-foreground">Known for</h2>}>
            {person.knownFor.map((credit) => (
              <div key={credit.externalId} className="w-36 sm:w-44 shrink-0 snap-start">
                <MediaCard
                  title={credit.title}
                  mediaType={credit.mediaType}
                  posterUrl={normalizePosterUrl(credit.posterPath)}
                  releaseYear={credit.year}
                  currentStatus={statusMap[credit.externalId] ?? null}
                  href={getMediaHref(credit)}
                />
              </div>
            ))}
          </ScrollRow>
        )}

        {/* Logged titles summary */}
        {loggedCount > 0 && (
          <p className="text-xs text-muted-foreground">
            You&apos;ve logged <span className="font-semibold text-foreground">{loggedCount}</span>{" "}
            of their titles
          </p>
        )}

        {/* Filmography */}
        {totalCredits > 0 ? (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-foreground">Filmography</h2>
            <Filmography
              castCredits={person.castCredits}
              crewGroups={person.crewGroups}
              hiddenCount={person.hiddenCount}
              statusMap={statusMap}
              knownForDepartment={person.knownForDepartment}
            />
          </div>
        ) : (
          <div className="text-center py-16 space-y-2">
            <p className="text-sm text-muted-foreground">No credits found for this person.</p>
          </div>
        )}
      </div>
    </div>
  );
}
