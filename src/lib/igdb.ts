import { env } from "@/lib/env";

let cachedToken: { token: string; expiresAt: number } | null = null;
let tokenPromise: Promise<string> | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  if (tokenPromise) {
    return tokenPromise;
  }

  tokenPromise = (async () => {
    const clientId = env.TWITCH_CLIENT_ID;
    const clientSecret = env.TWITCH_CLIENT_SECRET;

    const res = await fetch(
      `https://id.twitch.tv/oauth2/token?client_id=${clientId}&client_secret=${clientSecret}&grant_type=client_credentials`,
      { method: "POST" },
    );

    if (!res.ok) {
      throw new Error("Failed to get Twitch access token");
    }

    const data = await res.json();
    cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in - 300) * 1000,
    };

    return cachedToken.token;
  })().finally(() => {
    tokenPromise = null;
  });

  return tokenPromise;
}

export async function igdbFetch(endpoint: string, body: string, init?: RequestInit) {
  const clientId = env.TWITCH_CLIENT_ID;

  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken();

    const res = await fetch(`https://api.igdb.com/v4${endpoint}`, {
      ...init,
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${token}`,
        "Content-Type": "text/plain",
        ...init?.headers,
      },
      body,
    });

    if (res.status === 401 && attempt === 0) {
      cachedToken = null;
      continue;
    }

    if (!res.ok) {
      throw new Error(`IGDB API error: ${res.status}`);
    }

    return res.json();
  }

  throw new Error("IGDB API error: 401");
}
