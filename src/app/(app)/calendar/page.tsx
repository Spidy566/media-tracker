import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { type MediaStatus, mediaItems, userMediaEntries } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CalendarClient } from "./calendar-client";

export const metadata: Metadata = {
  title: "Calendar — Tracklist",
  description: "Track upcoming movie, TV series, and game release dates.",
};

export default async function CalendarPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  // Query the user's tracked entries to highlight items already in their Library
  const userEntries = await db
    .select({
      externalId: mediaItems.externalId,
      status: userMediaEntries.status,
    })
    .from(userMediaEntries)
    .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id))
    .where(eq(userMediaEntries.userId, currentUser.id));

  const myStatus: Record<string, MediaStatus> = {};
  for (const entry of userEntries) {
    myStatus[entry.externalId] = entry.status;
  }

  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <CalendarClient myStatus={myStatus} />
    </Suspense>
  );
}
