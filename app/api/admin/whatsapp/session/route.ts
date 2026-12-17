import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import { callWhatsAppWorker, resolveWorkerConfig } from "@/lib/whatsapp-worker";

export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const config = resolveWorkerConfig(req);
  const result = await callWhatsAppWorker(config, "/status", { method: "GET" });

  if (!result.ok) {
    return NextResponse.json(
      {
        success: false,
        workerOnline: result.workerOnline,
        workerConfigured: config.isConfigured,
        workerUrl: config.workerUrl,
        status: "disconnected",
        error: result.error,
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    ...(result.data || {}),
    success: true,
    workerOnline: true,
    workerConfigured: config.isConfigured,
    workerUrl: config.workerUrl,
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "").trim();
    const config = resolveWorkerConfig(req);

    let endpoint = "";
    let payload: Record<string, unknown> = {};

    if (action === "connect") {
      endpoint = "/connect";
    } else if (action === "disconnect") {
      endpoint = "/disconnect";
    } else if (action === "rules") {
      endpoint = "/rules";
      payload = {
        autoReplyEnabled: body.autoReplyEnabled,
        faqRules: body.faqRules,
      };
    } else {
      return NextResponse.json(
        { success: false, error: "Invalid action. Expected connect, disconnect, or rules." },
        { status: 400 }
      );
    }

    const result = await callWhatsAppWorker(config, endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          workerOnline: result.workerOnline,
          error: result.error,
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
    const message = err instanceof Error ? err.message : "Failed to process session action";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
