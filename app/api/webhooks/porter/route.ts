import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { PorterTrackingStatus } from "@/lib/shipping/porter";
import { updatePorterBookingStatus } from "@/lib/shipping/tracking-store";

function normalizeWebhookStatus(raw: string): PorterTrackingStatus {
  const s = (raw || "").toLowerCase();
  if (s.includes("driver_assign") || s.includes("accepted") || s.includes("allotted")) {
    return "driver_assigned";
  }
  if (s.includes("pickup_arrived") || s.includes("arrived_at_pickup")) {
    return "arrived_at_pickup";
  }
  if (s.includes("picked_up") || s.includes("start_trip")) {
    return "order_picked_up";
  }
  if (s.includes("on_the_way") || s.includes("in_transit") || s.includes("location")) {
    return "on_the_way";
  }
  if (s.includes("arrived_at_drop") || s.includes("reached_drop")) {
    return "arrived_at_drop";
  }
  if (s.includes("deliver") || s.includes("end_trip") || s.includes("completed")) {
    return "delivered";
  }
  if (s.includes("cancel")) {
    return "cancelled";
  }
  return "searching_rider";
}

export async function POST(req: NextRequest) {
  try {
    const expectedSecret = process.env.PORTER_WEBHOOK_SECRET?.trim();
    if (!expectedSecret) {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { success: false, error: "Webhook secret is not configured." },
          { status: 503 }
        );
      }
    } else {
      const provided = (
        req.headers.get("x-porter-signature") ||
        req.headers.get("x-webhook-secret") ||
        ""
      ).trim();
      const bufA = Buffer.from(provided, "utf8");
      const bufB = Buffer.from(expectedSecret, "utf8");
      if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
        return NextResponse.json({ success: false, error: "Unauthorized webhook." }, { status: 401 });
      }
    }

    const payload = await req.json();
    const orderOrPorterId = String(
      payload.order_id || payload.porter_order_id || payload.request_id || ""
    ).trim();

    if (!orderOrPorterId) {
      return NextResponse.json(
        { success: false, error: "Missing order_id in webhook payload." },
        { status: 400 }
      );
    }

    const nextStatus = normalizeWebhookStatus(String(payload.status || payload.event || ""));
    const lat = Number(payload.rider_location?.lat ?? payload.location?.lat);
    const lng = Number(payload.rider_location?.lng ?? payload.location?.lng ?? payload.location?.long);

    const updated = updatePorterBookingStatus(orderOrPorterId, nextStatus, {
      riderLat: !Number.isNaN(lat) ? lat : undefined,
      riderLng: !Number.isNaN(lng) ? lng : undefined,
      riderName: payload.partner_info?.name || payload.driver_name,
      riderPhone: payload.partner_info?.mobile || payload.driver_phone,
      riderVehicle: payload.partner_info?.vehicle_number || payload.vehicle_number,
      note: payload.message ? String(payload.message) : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { success: true, ignored: true, message: "No matching active booking found in store." }
      );
    }

    return NextResponse.json({ success: true, booking: updated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid webhook JSON payload." },
      { status: 400 }
    );
  }
}
