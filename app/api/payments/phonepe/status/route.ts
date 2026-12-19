import { NextRequest, NextResponse } from "next/server";
import { verifyPhonePeOrderStatus } from "@/lib/payments/phonepe";

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("orderId") || "";
  if (!orderId.trim()) {
    return NextResponse.json(
      { success: false, error: "orderId is required." },
      { status: 400 }
    );
  }

  const record = await verifyPhonePeOrderStatus(orderId);
  return NextResponse.json({
    success: true,
    payment: record,
  });
}
