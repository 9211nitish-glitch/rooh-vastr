import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import { callWhatsAppWorker, resolveWorkerConfig } from "@/lib/whatsapp-worker";

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const phone = String(body.phone || "").trim();
    const message = String(body.message || "").trim();
    const defaultCountryCode = String(body.defaultCountryCode || "91").trim();
    const simulateTyping = body.simulateTyping !== false;

    if (!phone || !message) {
      return NextResponse.json(
        { success: false, error: "Both phone and message are required." },
        { status: 400 }
      );
    }

    const config = resolveWorkerConfig(req);
    const result = await callWhatsAppWorker(config, "/send", {
      method: "POST",
      body: JSON.stringify({
        phone,
        message,
        defaultCountryCode,
        simulateTyping,
      }),
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          workerOnline: result.workerOnline,
          error: result.error || "Failed to send WhatsApp message via worker",
        },
        { status: result.status >= 400 ? result.status : 502 }
      );
    }

    return NextResponse.json({
      ...(result.data || {}),
      success: true,
      workerOnline: true,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send WhatsApp message";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
