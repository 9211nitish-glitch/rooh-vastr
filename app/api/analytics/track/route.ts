import { NextResponse } from "next/server";
import {
  recordVisitorEvent,
  VisitorTrackPayload,
} from "@/lib/analytics/visitor-store";

export async function POST(req: Request) {
  try {
    const rawText = await req.text();
    if (!rawText) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    const body = JSON.parse(rawText) as Partial<VisitorTrackPayload>;
    if (!body.visitorId || !body.sessionId || !body.path) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    // Never track admin dashboard traffic
    if (body.path.startsWith("/admin")) {
      return NextResponse.json({ success: true, ignored: true });
    }

    await recordVisitorEvent({
      visitorId: String(body.visitorId).slice(0, 64),
      sessionId: String(body.sessionId).slice(0, 64),
      path: String(body.path).slice(0, 180),
      pageTitle: body.pageTitle ? String(body.pageTitle).slice(0, 120) : undefined,
      productSlug: body.productSlug
        ? String(body.productSlug).slice(0, 120)
        : undefined,
      productName: body.productName
        ? String(body.productName).slice(0, 140)
        : undefined,
      durationDeltaSeconds: Number(body.durationDeltaSeconds || 0),
      isNewView: Boolean(body.isNewView),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
