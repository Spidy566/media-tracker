import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { mediaItems, userMediaEntries, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizePosterUrl } from "@/lib/image-url";
import type { FriendEntry } from "@/types/entry";
import { FriendProfileClient } from "./friend-profile-client";

const getMemberByUsername = cache(async (rawUsername: string) => {
  const normalized = rawUsername.toLowerCase();
  const [member] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      isPublic: users.isPublic,
    })
    .from(users)
    .where(eq(users.username, normalized))
    .limit(1);

  return member ?? null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { title: "Profile — Tracklist" };
  }

  const member = await getMemberByUsername(username);
  if (!member) {
    return { title: "Profile Not Found — Tracklist" };
  }

  const isPrivate = !member.isPublic && currentUser.id !== member.id;
  if (isPrivate) {
    return { title: `@${member.username} — Tracklist` };
  }

  return {
    title: `${member.displayName} (@${member.username}) — Tracklist`,
    description: `View ${member.displayName}'s Tracklist library and activity.`,
  };
}

export default async function FriendProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  const member = await getMemberByUsername(username);
  if (!member) {
    notFound();
  }

  const isOwner = currentUser.id === member.id;
  const isPrivate = !member.isPublic && !isOwner;

  const serializedEntries: FriendEntry[] = [];
  let completedCount = 0;
  let activeCount = 0;
  let queueCount = 0;

  if (!isPrivate) {
    const entries = await db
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
      .where(eq(userMediaEntries.userId, member.id))
      .orderBy(desc(userMediaEntries.updatedAt));

    for (const e of entries) {
      if (e.status === "done") completedCount += 1;
      else if (e.status === "doing") activeCount += 1;
      else if (e.status === "want_to") queueCount += 1;

      serializedEntries.push({
        ...e,
        updatedAt: e.updatedAt.toISOString(),
        media: {
          ...e.media,
          posterUrl: normalizePosterUrl(e.media.posterUrl),
        },
      });
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8 flex-1 w-full">
      <div>
        <Link
          href="/friends"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Friends</span>
        </Link>
      </div>

      {/* Hero Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="size-16 rounded-2xl bg-muted border border-border text-foreground flex items-center justify-center font-semibold text-2xl shadow-xs shrink-0">
            {member.displayName[0]?.toUpperCase() || "U"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight">
                {member.displayName}
              </h1>
              {isOwner && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand/15 text-brand border border-brand/20">
                  You
                </span>
              )}
              {!member.isPublic && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border flex items-center gap-1">
                  <Lock className="size-3" aria-hidden="true" />
                  <span>Private</span>
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">@{member.username}</p>
          </div>
        </div>

        {!isPrivate && (
          <div className="flex items-center gap-5 bg-muted/40 border border-border p-3 px-6 rounded-2xl shrink-0">
            <div>
              <span className="text-2xl font-semibold text-status-done font-mono tabular-nums">
                {completedCount}
              </span>
              <span className="text-xs font-semibold text-muted-foreground block">Completed</span>
            </div>
            <div className="w-px h-7 bg-border" />
            <div>
              <span className="text-2xl font-semibold text-status-doing font-mono tabular-nums">
                {activeCount}
              </span>
              <span className="text-xs font-semibold text-muted-foreground block">In Progress</span>
            </div>
            <div className="w-px h-7 bg-border" />
            <div>
              <span className="text-2xl font-semibold text-status-queue font-mono tabular-nums">
                {queueCount}
              </span>
              <span className="text-xs font-semibold text-muted-foreground block">Queue</span>
            </div>
          </div>
        )}
      </div>

      {/* Body: Private Banner OR Interactive Library */}
      {isPrivate ? (
        <div className="p-16 rounded-3xl bg-card/60 border border-border text-center flex flex-col items-center justify-center gap-3">
          <div className="size-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground shadow-xs">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-foreground">This profile is private</h2>
          <p className="text-xs text-muted-foreground max-w-sm">
            @{member.username} has chosen to keep their Library and tracking activity private.
          </p>
        </div>
      ) : (
        <FriendProfileClient entries={serializedEntries} />
      )}
    </div>
  );
}
