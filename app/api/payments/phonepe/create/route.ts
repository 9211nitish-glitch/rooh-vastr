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

    if (!merchantOrderId || amountInr <= 0 || !redirectUrl) {
      return NextResponse.json(
        { success: false, error: "orderId, positive amountInr, and redirectUrl are required." },
        { status: 400 }
      );
    }

    const result = await initiatePhonePeCheckout({
      merchantOrderId,
      amountInr,
      redirectUrl,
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
