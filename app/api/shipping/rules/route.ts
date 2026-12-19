import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import {
  getServerDeliveryRules,
  saveServerDeliveryRules,
} from "@/lib/shipping/rules-store";

export async function GET() {
  const rules = await getServerDeliveryRules();
  return NextResponse.json({ success: true, rules });
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const saved = await saveServerDeliveryRules(body.rules || body);
    return NextResponse.json({ success: true, rules: saved });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to save delivery rules." },
      { status: 400 }
    );
  }
}
