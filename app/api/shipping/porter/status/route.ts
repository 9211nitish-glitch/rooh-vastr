import { NextRequest, NextResponse } from "next/server";
import {
  PorterTrackingStatus,
  interpolateRiderPoint,
} from "@/lib/shipping/porter";
import {
  getPorterBooking,
  savePorterBooking,
  updatePorterBookingStatus,
} from "@/lib/shipping/tracking-store";
import { getDispatchOrder } from "@/lib/delivery/partners-store";

function mapPorterApiStatus(raw: string): PorterTrackingStatus {
  const s = (raw || "").toLowerCase();
  if (s.includes("assign") || s.includes("accepted")) return "driver_assigned";
  if (s.includes("arrived_pickup") || s.includes("pickup_arrived")) return "arrived_at_pickup";
  if (s.includes("picked")) return "order_picked_up";
  if (s.includes("transit") || s.includes("way") || s.includes("live")) return "on_the_way";
  if (s.includes("arrived_drop")) return "arrived_at_drop";
  if (s.includes("end") || s.includes("deliver") || s.includes("complete")) return "delivered";
  if (s.includes("cancel")) return "cancelled";
  return "searching_rider";
}

export async function GET(req: NextRequest) {
  const orderId = req.nextUrl.searchParams.get("orderId") || "";
  if (!orderId.trim()) {
    return NextResponse.json({ found: false, booking: null });
  }

  let booking = getPorterBooking(orderId);
  if (!booking) {
    const dispatchRec = await getDispatchOrder(orderId);
    if (dispatchRec?.readyToDeliver && dispatchRec.booking) {
      booking = savePorterBooking(dispatchRec.booking);
    }
  }
  if (!booking) {
    return NextResponse.json({ found: false, booking: null });
  }

  const apiKey = process.env.PORTER_API_KEY?.trim();
  const baseUrl = (process.env.PORTER_BASE_URL || "https://pfe-apigw.porter.in").replace(/\/+$/, "");

  if (booking.providerMode === "live_api" && apiKey && booking.porterOrderId) {
    try {
      const res = await fetch(`${baseUrl}/v1/orders/${booking.porterOrderId}`, {
        headers: { "X-API-KEY": apiKey },
      });
      if (res.ok) {
        const data = await res.json();
        const mappedStatus = mapPorterApiStatus(String(data.status || ""));
        const lat = Number(data.partner_info?.location?.lat);
        const lng = Number(data.partner_info?.location?.long ?? data.partner_info?.location?.lng);
        const updated = updatePorterBookingStatus(booking.orderId, mappedStatus, {
          riderLat: !Number.isNaN(lat) ? lat : undefined,
          riderLng: !Number.isNaN(lng) ? lng : undefined,
          riderName: data.partner_info?.name,
          riderPhone: data.partner_info?.mobile?.mobile_number,
          riderVehicle: data.partner_info?.vehicle_number,
        });
        if (updated) {
          booking = updated;
        }
      }
    } catch (err) {
      console.warn("[Porter Status] Live poll failed:", err);
    }
  } else if (booking.providerMode === "sandbox" && booking.status === "on_the_way") {
    // Gently advance sandbox progress slightly on poll so map visibly moves
    const nextProgress = Math.min(92, booking.progressPercent + 4);
    booking = savePorterBooking({
      ...booking,
      progressPercent: nextProgress,
      riderPoint: interpolateRiderPoint(booking.pickupPoint, booking.dropPoint, nextProgress),
      updatedAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({ found: true, booking });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const status = String(body.status || "") as PorterTrackingStatus;
    const progressPercent =
      typeof body.progressPercent === "number" ? body.progressPercent : undefined;

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: "orderId and status are required." },
        { status: 400 }
      );
    }

    const updated = updatePorterBookingStatus(orderId, status, {
      progressPercent,
      note: body.note ? String(body.note) : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Porter booking not found on server." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, booking: updated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update Porter tracking status." },
      { status: 500 }
    );
  }
}
