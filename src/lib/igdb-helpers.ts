export function getIgdbCoverUrl(
  url: string | undefined | null,
  size: "cover_small" | "cover_big" | "screenshot_big" | "1080p" = "cover_big",
): string | null {
  if (!url) return null;
  const normalized = url.startsWith("//")
    ? `https:${url}`
    : url.startsWith("http")
      ? url
      : `https://${url}`;
  return normalized.replace("t_thumb", `t_${size}`);
}

export interface IgdbImageItem {
  url?: string;
  width?: number;
  height?: number;
}

async function verifyHeadUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function selectIgdbBackdrop(
  artworks?: IgdbImageItem[] | null,
  screenshots?: IgdbImageItem[] | null,
): Promise<string | null> {
  const candidates: string[] = [];
  const pushCandidate = (url?: string) => {
    const url1080 = getIgdbCoverUrl(url, "1080p");
    if (url1080 && !candidates.includes(url1080)) {
      candidates.push(url1080);
    }
  };

  // 1. Prefer landscape screenshots (width >= 1920, width > height), widest first
  if (screenshots && Array.isArray(screenshots) && screenshots.length > 0) {
    const highResScreenshots = screenshots
      .filter((s) => s.url && s.width && s.height && s.width >= 1920 && s.width > s.height)
      .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
    for (const s of highResScreenshots) pushCandidate(s.url);

    // Other landscape screenshots under 1920
    const otherLandscapeScreenshots = screenshots
      .filter((s) => s.url && s.width && s.height && s.width < 1920 && s.width > s.height)
      .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
    for (const s of otherLandscapeScreenshots) pushCandidate(s.url);
  }

  // 2. Artworks second (landscape artworks: width > height, width >= 1280)
  if (artworks && Array.isArray(artworks) && artworks.length > 0) {
    const landscapeArtworks = artworks
      .filter((a) => a.url && a.width && a.height && a.width > a.height && a.width >= 1280)
      .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
    for (const a of landscapeArtworks) pushCandidate(a.url);

    // Other artworks
    const otherArtworks = artworks.filter(
      (a) => a.url && (!a.width || !a.height || a.width <= a.height || a.width < 1280),
    );
    for (const a of otherArtworks) pushCandidate(a.url);
  }

  // 3. Fallback: any remaining screenshot
  if (screenshots && Array.isArray(screenshots)) {
    for (const s of screenshots) pushCandidate(s.url);
  }

  // Skip any candidate whose URL fails a HEAD request
  for (const candidate of candidates) {
    if (await verifyHeadUrl(candidate)) {
      return candidate;
    }
  }

  return null;
}
