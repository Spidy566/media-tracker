import { type NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getMediaDetails } from "@/lib/media-details";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const authResult = await requireUser(request);
  if (authResult instanceof NextResponse) {
    return authResult;
  }
  const currentUser = authResult;

  const { type, id } = await params;

  if (type !== "movie" && type !== "tv" && type !== "game") {
    return NextResponse.json({ error: "Invalid media type" }, { status: 400 });
  }

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid media ID" }, { status: 400 });
  }

  try {
    const details = await getMediaDetails(type, id, currentUser.id);
    if (!details) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    return NextResponse.json(details);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch media details";
    console.error("Media details error:", message);
    return NextResponse.json({ error: "Failed to fetch media details" }, { status: 500 });
  }
}
