import { NextRequest, NextResponse } from "next/server";
import { searchRestaurants } from "@/lib/restaurants";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "Required query params: lat, lng (numbers)" },
      { status: 400 },
    );
  }

  const radius = Number(params.get("radius"));
  const radiusM = Number.isFinite(radius) && radius > 0 ? Math.min(radius, 3000) : 800;

  try {
    const result = await searchRestaurants(lat, lng, radiusM);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Restaurant search failed:", err);
    return NextResponse.json({ error: "Restaurant search failed, try again" }, { status: 502 });
  }
}
