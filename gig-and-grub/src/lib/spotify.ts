import { z } from "zod";
import { cached } from "./cache";
import type { ArtistInfo } from "./types";

// Optional artist enrichment via the Spotify Web API (client-credentials
// flow). When SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET are not set, this
// module quietly returns null and the UI simply omits the extra detail.

const TokenResponse = z.object({
  access_token: z.string(),
  expires_in: z.number(),
});

const SearchResponse = z.object({
  artists: z.object({
    items: z.array(
      z.object({
        name: z.string(),
        genres: z.array(z.string()),
        images: z.array(z.object({ url: z.string() })),
        external_urls: z.object({ spotify: z.string() }).optional(),
      }),
    ),
  }),
});

async function getAccessToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;

  return cached("spotify:token", 3000, async () => {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) {
      throw new Error(`Spotify token request failed: ${res.status}`);
    }
    return TokenResponse.parse(await res.json()).access_token;
  });
}

export async function lookupArtist(name: string): Promise<ArtistInfo | null> {
  const token = await getAccessToken();
  if (!token) return null;

  return cached(`spotify:artist:${name.toLowerCase()}`, 86_400, async () => {
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", name);
    url.searchParams.set("type", "artist");
    url.searchParams.set("limit", "1");

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;

    const body = SearchResponse.parse(await res.json());
    const artist = body.artists.items[0];
    if (!artist || artist.name.toLowerCase() !== name.toLowerCase()) return null;

    return {
      name: artist.name,
      genres: artist.genres,
      imageUrl: artist.images[0]?.url,
      spotifyUrl: artist.external_urls?.spotify,
    };
  });
}
