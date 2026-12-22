import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import {
  getPhonePePaymentRecord,
  hasPhonePeCredentials,
  savePhonePePaymentRecord,
} from "@/lib/payments/phonepe";

export async function POST(req: NextRequest) {
  const sandboxAllowed = process.env.ALLOW_PHONEPE_SANDBOX === "true";
  if (
    (hasPhonePeCredentials() && process.env.PHONEPE_ENV === "production") ||
    (process.env.NODE_ENV === "production" && !sandboxAllowed)
  ) {
    return NextResponse.json(
      { success: false, error: "Sandbox endpoint disabled in production." },
      { status: 403 }
    );
  }

  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Admin credentials required." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const outcome = body.outcome === "FAILED" ? "FAILED" : "COMPLETED";
    const amountInr = Number(body.amountInr || 0);

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId is required." },
        { status: 400 }
      );
    }

    const existing = getPhonePePaymentRecord(orderId);
    const updated = savePhonePePaymentRecord({
      merchantOrderId: orderId,
      phonepeOrderId: existing?.phonepeOrderId || `PP-SBOX-${orderId}`,
      amountInr: existing?.amountInr || amountInr,
      amountPaise: existing?.amountPaise || Math.round(amountInr * 100),
      state: outcome,
      mode: "sandbox_test",
      transactionId:
        outcome === "COMPLETED" ? `T-PP-${Date.now().toString().slice(-8)}` : undefined,
      paymentInstrument: "UPI_QR_SANDBOX",
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, payment: updated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to complete sandbox payment." },
      { status: 500 }
    );
  }
}
