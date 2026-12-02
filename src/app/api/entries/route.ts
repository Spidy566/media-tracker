import { and, desc, eq, or } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mediaItems, userMediaEntries, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeBackdropUrl, normalizePosterUrl } from "@/lib/image-url";

const createEntrySchema = z.object({
  media: z.object({
    externalId: z.string().min(1),
    mediaType: z.enum(["movie", "tv", "game"]),
    title: z.string().min(1),
    releaseYear: z.number().nullable().optional(),
    posterUrl: z.string().nullable().optional(),
    backdropUrl: z.string().nullable().optional(),
    creator: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    genres: z.array(z.string()).optional().default([]),
  }),
  status: z.enum(["want_to", "doing", "done", "dropped"]).default("want_to"),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  reviewNote: z.string().max(280).nullable().optional(),
});

const uuidSchema = z.string().uuid();

// POST /api/entries — Track or update an item
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireUser(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    const user = authResult;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.issues },
        { status: 400 },
      );
    }

    const { media, status, rating, reviewNote } = parsed.data;
    const normalizedPoster = normalizePosterUrl(media.posterUrl);
    const normalizedBackdrop = normalizeBackdropUrl(media.backdropUrl);

    // Wrap both writes in a transaction so they succeed or fail together
    const { savedItem, entry } = await db.transaction(async (tx) => {
      // 1. Ensure the media item exists in our shared catalog
      const [item] = await tx
        .insert(mediaItems)
        .values({
          externalId: media.externalId,
          mediaType: media.mediaType,
          title: media.title,
          releaseYear: media.releaseYear ?? null,
          posterUrl: normalizedPoster,
          backdropUrl: normalizedBackdrop,
          creator: media.creator ?? null,
          summary: media.summary ?? null,
          genres: media.genres ?? [],
        })
        .onConflictDoUpdate({
          target: mediaItems.externalId,
          set: {
            title: media.title,
            posterUrl: normalizedPoster ?? undefined,
            backdropUrl: normalizedBackdrop ?? undefined,
            summary: media.summary ?? undefined,
          },
        })
        .returning();

      // 2. Link the user to the media item
      const [userEntry] = await tx
        .insert(userMediaEntries)
        .values({
          userId: user.id,
          mediaItemId: item.id,
          status,
          rating: rating ?? null,
          reviewNote: reviewNote ?? null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [userMediaEntries.userId, userMediaEntries.mediaItemId],
          set: {
            status,
            ...(rating !== undefined ? { rating } : {}),
            ...(reviewNote !== undefined ? { reviewNote } : {}),
            updatedAt: new Date(),
          },
        })
        .returning();

      return { savedItem: item, entry: userEntry };
    });

    return NextResponse.json({ success: true, entry, media: savedItem }, { status: 201 });
  } catch (error) {
    console.error("Failed to track media:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// GET /api/entries — Get entries (feed or profile)
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireUser(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    const currentUser = authResult;

    const { searchParams } = request.nextUrl;
    const userId = searchParams.get("userId");
    const username = searchParams.get("username");

    if (userId && !uuidSchema.safeParse(userId).success) {
      return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
    }

    const privacyFilter = or(eq(users.isPublic, true), eq(userMediaEntries.userId, currentUser.id));

    const baseQuery = db
      .select({
        id: userMediaEntries.id,
        status: userMediaEntries.status,
        rating: userMediaEntries.rating,
        reviewNote: userMediaEntries.reviewNote,
        updatedAt: userMediaEntries.updatedAt,
        user: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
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
      .innerJoin(users, eq(userMediaEntries.userId, users.id))
      .innerJoin(mediaItems, eq(userMediaEntries.mediaItemId, mediaItems.id));

    if (userId) {
      const rows = await baseQuery
        .where(and(eq(userMediaEntries.userId, userId), privacyFilter))
        .orderBy(desc(userMediaEntries.updatedAt));
      return NextResponse.json({ entries: rows });
    }

    if (username) {
      const rows = await baseQuery
        .where(and(eq(users.username, username), privacyFilter))
        .orderBy(desc(userMediaEntries.updatedAt));
      return NextResponse.json({ entries: rows });
    }

    const rows = await baseQuery
      .where(privacyFilter)
      .orderBy(desc(userMediaEntries.updatedAt))
      .limit(30);
    return NextResponse.json({ entries: rows });
  } catch (error) {
    console.error("Failed to fetch entries:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/entries?id=... — Remove an entry from stash
export async function DELETE(request: NextRequest) {
  try {
    const authResult = await requireUser(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    const user = authResult;

    const { searchParams } = request.nextUrl;
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing required param: id" }, { status: 400 });
    }

    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: "Invalid entry id" }, { status: 400 });
    }

    // 2. Delete ONLY if the entry belongs to THIS logged-in user
    const [deleted] = await db
      .delete(userMediaEntries)
      .where(and(eq(userMediaEntries.id, id), eq(userMediaEntries.userId, user.id)))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Entry not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ success: true, deleted });
  } catch (error) {
    console.error("Failed to delete entry:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
