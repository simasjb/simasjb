import { NextRequest, NextResponse } from "next/server";
import { searchEvents } from "@/lib/events";
import { lookupArtist } from "@/lib/spotify";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const place = params.get("place");
  const date = params.get("date");

  if (!place || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Required query params: place, date (YYYY-MM-DD)" },
      { status: 400 },
    );
  }

  const fromHour = params.get("fromHour");
  const toHour = params.get("toHour");

  try {
    const result = await searchEvents({
      place,
      date,
      fromHour: fromHour ? Number(fromHour) : undefined,
      toHour: toHour ? Number(toHour) : undefined,
    });

    if (!result) {
      return NextResponse.json(
        { error: `Could not find a place matching "${place}"` },
        { status: 404 },
      );
    }

    // Enrich with Spotify artist data when credentials are configured.
    const artistNames = [...new Set(result.events.flatMap((e) => e.artists))].slice(0, 20);
    const enriched = await Promise.all(
      artistNames.map(async (name) => [name, await lookupArtist(name)] as const),
    );
    const artistInfo = Object.fromEntries(enriched.filter(([, info]) => info !== null));

    return NextResponse.json({ ...result, artistInfo });
  } catch (err) {
    console.error("Event search failed:", err);
    return NextResponse.json({ error: "Event search failed, try again" }, { status: 502 });
  }
}
