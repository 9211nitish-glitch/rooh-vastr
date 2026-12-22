import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const queryOverride = req.nextUrl.searchParams.get("country")?.trim().toUpperCase();
  const vercelCountry = req.headers.get("x-vercel-ip-country")?.trim().toUpperCase();
  const cfCountry = req.headers.get("cf-ipcountry")?.trim().toUpperCase();
  const city = req.headers.get("x-vercel-ip-city")?.trim() || "";

  const countryCode = queryOverride || vercelCountry || cfCountry || "IN";
  const market = countryCode === "IN" ? "india" : "international";

  return NextResponse.json({
    success: true,
    countryCode,
    city,
    market,
  });
}
