export interface LogEntryPayload {
  media: {
    externalId: string;
    mediaType: "movie" | "tv" | "game";
    title: string;
    releaseYear?: number | null;
    posterUrl?: string | null;
    backdropUrl?: string | null;
    creator?: string | null;
    summary?: string | null;
    genres?: string[];
  };
  status: "want_to" | "doing" | "done" | "dropped";
  rating?: number | null;
  reviewNote?: string | null;
}

async function entryFetch(url: string, init: RequestInit, fallbackError: string) {
  const res = await fetch(url, init);

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || fallbackError);
  }

  return res.json();
}

export async function logEntryApi(payload: LogEntryPayload) {
  return entryFetch(
    "/api/entries",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Failed to update entry",
  );
}

export async function deleteEntryApi(id: string) {
  return entryFetch(
    `/api/entries?id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Failed to remove entry",
  );
}
