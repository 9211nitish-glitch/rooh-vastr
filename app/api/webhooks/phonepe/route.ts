import { NextRequest, NextResponse } from "next/server";
import {
  PhonePePaymentState,
  getPhonePePaymentRecord,
  savePhonePePaymentRecord,
  verifyPhonePeWebhookAuth,
} from "@/lib/payments/phonepe";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!verifyPhonePeWebhookAuth(authHeader)) {
      return NextResponse.json(
        { success: false, error: "Invalid PhonePe webhook signature." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const event = String(body.event || "").toLowerCase();
    const payload = body.payload || body;
    const merchantOrderId = String(
      payload.merchantOrderId || payload.merchantTransactionId || ""
    ).trim();

    if (!merchantOrderId) {
      return NextResponse.json(
        { success: false, error: "Missing merchantOrderId." },
        { status: 400 }
      );
    }

    const rawState = String(payload.state || "").toUpperCase();
    let state: PhonePePaymentState = "PENDING";
    if (rawState === "COMPLETED" || event.includes("completed")) {
      state = "COMPLETED";
    } else if (rawState === "FAILED" || event.includes("failed")) {
      state = "FAILED";
    }

    const existing = getPhonePePaymentRecord(merchantOrderId);
    const details = Array.isArray(payload.paymentDetails)
      ? payload.paymentDetails[0]
      : null;

    const updated = savePhonePePaymentRecord({
      merchantOrderId,
      phonepeOrderId: String(
        payload.orderId || existing?.phonepeOrderId || merchantOrderId
      ),
      amountInr:
        typeof payload.amount === "number"
          ? Math.round(payload.amount / 100)
          : existing?.amountInr || 0,
      amountPaise:
        typeof payload.amount === "number" ? payload.amount : existing?.amountPaise || 0,
      state,
      mode: "live_api",
      transactionId: details?.transactionId || existing?.transactionId,
      paymentInstrument: details?.paymentMode || existing?.paymentInstrument,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, payment: updated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid PhonePe webhook payload." },
      { status: 400 }
    );
  }
}
