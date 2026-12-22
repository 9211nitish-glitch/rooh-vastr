import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import { getVisitorAnalytics } from "@/lib/analytics/visitor-store";

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Staff authentication required." },
      { status: 401 }
    );
  }

  try {
    const store = await getVisitorAnalytics();
    const pages = Object.values(store.pages)
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
      .slice(0, 25);
    const products = Object.values(store.products)
      .sort((a, b) => b.totalSeconds - a.totalSeconds)
      .slice(0, 25);

    return NextResponse.json({
      success: true,
      summary: {
        totalViews: store.totalViews,
        uniqueVisitors: store.visitorIds.length,
        totalDurationSeconds: store.totalDurationSeconds,
        avgDurationSeconds:
          store.totalViews > 0
            ? Math.round(store.totalDurationSeconds / store.totalViews)
            : 0,
        pages,
        products,
        recentVisits: store.recentVisits.slice(0, 30),
        updatedAt: store.updatedAt,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load visitor analytics.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
