import { NextRequest, NextResponse } from "next/server";
import { initiatePhonePeCheckout } from "@/lib/payments/phonepe";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const merchantOrderId = String(body.orderId || "").trim();
    const amountInr = Number(body.amountInr || 0);
    const redirectUrl = String(body.redirectUrl || "").trim();
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();

    if (
      !merchantOrderId ||
      !Number.isFinite(amountInr) ||
      amountInr < 1 ||
      amountInr > 500000 ||
      !redirectUrl
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Valid orderId, amountInr (1–500000), and redirectUrl are required.",
        },
        { status: 400 }
      );
    }

    // Prevent open redirect: redirectUrl must match request origin or NEXT_PUBLIC_SITE_URL
    let validatedRedirectUrl: string;
    try {
      const parsedRedirect = new URL(redirectUrl);
      const allowedOrigins = new Set<string>([req.nextUrl.origin]);
      if (process.env.NEXT_PUBLIC_SITE_URL) {
        allowedOrigins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
      }
      if (!allowedOrigins.has(parsedRedirect.origin)) {
        return NextResponse.json(
          { success: false, error: "Invalid redirectUrl origin." },
          { status: 400 }
        );
      }
      validatedRedirectUrl = parsedRedirect.toString();
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed redirectUrl." },
        { status: 400 }
      );
    }

    const result = await initiatePhonePeCheckout({
      merchantOrderId,
      amountInr,
      redirectUrl: validatedRedirectUrl,
      customerName,
      customerPhone,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize PhonePe checkout.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
