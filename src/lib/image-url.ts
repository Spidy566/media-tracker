/**
 * Utility functions for normalizing TMDB and IGDB media image URLs.
 * Ensures all poster and backdrop URLs are complete, secure, and properly sized.
 */

function normalizeMediaImageUrl(
  url: string | null | undefined,
  tmdbSize: "w500" | "w1280",
  igdbSize: "t_cover_big" | "t_1080p",
): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // TMDB relative path
  if (trimmed.startsWith("/")) {
    return `https://image.tmdb.org/t/p/${tmdbSize}${trimmed}`;
  }

  // TMDB full path
  if (trimmed.includes("image.tmdb.org")) {
    const filename = trimmed.split("/").pop();
    if (filename) {
      return `https://image.tmdb.org/t/p/${tmdbSize}/${filename}`;
    }
  }

  // IGDB
  if (trimmed.includes("igdb.com")) {
    const withHttps = trimmed.startsWith("//")
      ? `https:${trimmed}`
      : trimmed.startsWith("http")
        ? trimmed
        : `https://${trimmed}`;
    return withHttps.replace("t_thumb", igdbSize);
  }

  // Fallback: prepend https: if protocol-relative
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }

  return trimmed;
}

export function normalizePosterUrl(url: string | null | undefined): string | null {
  return normalizeMediaImageUrl(url, "w500", "t_cover_big");
}

export function normalizeBackdropUrl(url: string | null | undefined): string | null {
  return normalizeMediaImageUrl(url, "w1280", "t_1080p");
}
