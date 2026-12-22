import { NextRequest, NextResponse } from "next/server";
import {
  getAllDispatchOrders,
  getDispatchOrder,
  saveDispatchOrder,
  upsertDeliveryPartner,
  DispatchOrderRecord,
} from "@/lib/delivery/partners-store";
import {
  PorterBookingRecord,
  PorterTrackingStatus,
  STUDIO_ORIGIN,
  getPorterStatusMeta,
  haversineKm,
  interpolateRiderPoint,
  resolveNcrDropPoint,
} from "@/lib/shipping/porter";
import { savePorterBooking } from "@/lib/shipping/tracking-store";

export async function GET(req: NextRequest) {
  try {
    const orderId = (req.nextUrl.searchParams.get("orderId") || "").trim();
    const partnerId = (req.nextUrl.searchParams.get("partnerId") || "").trim();
    const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();

    if (orderId) {
      const rec = await getDispatchOrder(orderId);
      return NextResponse.json({ success: true, order: rec });
    }

    const all = await getAllDispatchOrders();
    const filtered = all.filter((o) => {
      if (partnerId && o.assignedPartnerId === partnerId) return true;
      if (email && o.assignedPartnerEmail?.toLowerCase() === email) return true;
      return !partnerId && !email;
    });

    return NextResponse.json({ success: true, orders: filtered });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to fetch dispatches" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    if (!orderId) {
      return NextResponse.json({ success: false, error: "orderId is required." }, { status: 400 });
    }

    const existing = await getDispatchOrder(orderId);
    const nextStatus = (body.status || existing?.booking?.status || "driver_assigned") as PorterTrackingStatus;
    const meta = getPorterStatusMeta(nextStatus);
    const progress =
      typeof body.progressPercent === "number"
        ? Math.max(0, Math.min(100, body.progressPercent))
        : meta.defaultProgress;

    const pickupPoint = body.pickupPoint || existing?.booking?.pickupPoint || STUDIO_ORIGIN;
    const pin = String(body.pincode || existing?.pincode || "110016").trim();
    const shippingAddress = String(
      body.shippingAddress || existing?.shippingAddress || ""
    ).trim();
    const dropPoint =
      body.dropPoint ||
      existing?.booking?.dropPoint || {
        ...resolveNcrDropPoint(pin),
        label: shippingAddress || resolveNcrDropPoint(pin).label,
        pincode: pin,
      };

    const hasLiveGps = typeof body.lat === "number" && typeof body.lng === "number";
    const riderPoint = hasLiveGps
      ? { lat: body.lat as number, lng: body.lng as number, label: meta.label }
      : existing?.booking?.riderPoint && !body.forceInterpolate
      ? existing.booking.riderPoint
      : interpolateRiderPoint(pickupPoint, dropPoint, progress);

    const dispatchMode = (body.dispatchMode || existing?.dispatchMode || "self") as
      | "self"
      | "partner"
      | "porter";

    const riderName = String(
      body.riderName ||
        body.assignedPartnerName ||
        existing?.assignedPartnerName ||
        existing?.booking?.riderName ||
        (dispatchMode === "self" ? "Rooh Vastr Studio Delivery" : "Delivery Partner")
    );
    const riderPhone = String(
      body.riderPhone ||
        body.assignedPartnerPhone ||
        existing?.assignedPartnerPhone ||
        existing?.booking?.riderPhone ||
        "9654861504"
    );
    const riderVehicle = String(
      body.riderVehicle || existing?.booking?.riderVehicle || "Studio Dispatch"
    );

    const distKm =
      typeof body.distanceKm === "number" && body.distanceKm > 0
        ? body.distanceKm
        : existing?.booking?.distanceKm || haversineKm(pickupPoint, dropPoint);

    const nowIso = new Date().toISOString();
    const prevEvents = existing?.booking?.events || [];
    const nextEvent = {
      status: nextStatus,
      label: String(body.note || meta.label),
      timestamp: nowIso,
    };

    const remainingKm = haversineKm(riderPoint, dropPoint);
    const dynamicProgress = hasLiveGps
      ? nextStatus === "delivered"
        ? 100
        : Math.max(
            25,
            Math.min(
              95,
              Math.round((1 - remainingKm / Math.max(0.5, distKm)) * 100)
            )
          )
      : progress;
    const dynamicEta =
      nextStatus === "delivered"
        ? 0
        : hasLiveGps
        ? Math.max(2, Math.round(remainingKm * 4 + 3))
        : Math.max(4, Math.round(((100 - progress) / 100) * Math.max(18, distKm * 4 + 8)));

    const booking: PorterBookingRecord = {
      orderId,
      porterOrderId:
        existing?.booking?.porterOrderId ||
        (dispatchMode === "self"
          ? `RV-SELF-${orderId.slice(-4)}`
          : dispatchMode === "partner"
          ? `RV-DP-${orderId.slice(-4)}`
          : `PRT-NCR-${orderId.slice(-4)}`),
      trackingId:
        existing?.booking?.trackingId || `RV-TRK-${orderId.slice(-4)}`,
      providerMode: hasLiveGps ? "live_api" : existing?.booking?.providerMode || "sandbox",
      carrierName:
        dispatchMode === "self"
          ? "Rooh Vastr Direct Delivery"
          : dispatchMode === "partner"
          ? "Rooh Vastr Delivery Partner"
          : existing?.booking?.carrierName || "Porter Hyperlocal (2-Wheeler)",
      vehicleType: String(body.vehicleType || existing?.booking?.vehicleType || "2-Wheeler Bike"),
      status: nextStatus,
      statusLabel: meta.label,
      progressPercent: dynamicProgress,
      fareInr: existing?.booking?.fareInr ?? Number(body.fareInr || 0),
      distanceKm: distKm,
      etaMins: dynamicEta,
      trackingUrl: existing?.booking?.trackingUrl,
      pickupPoint,
      dropPoint: {
        ...dropPoint,
        label: shippingAddress || dropPoint.label,
        pincode: pin || dropPoint.pincode,
      },
      riderPoint,
      riderName,
      riderPhone,
      riderVehicle,
      updatedAt: nowIso,
      events: [nextEvent, ...prevEvents.filter((e) => e.status !== nextStatus)],
    };

    savePorterBooking(booking);

    const dispatchRecord: DispatchOrderRecord = {
      orderId,
      customerName: String(body.customerName || existing?.customerName || "Valued Customer"),
      customerPhone: String(body.customerPhone || existing?.customerPhone || ""),
      shippingAddress: shippingAddress || dropPoint.label,
      pincode: pin,
      itemsSummary: String(body.itemsSummary || existing?.itemsSummary || "Rooh Vastr Order"),
      grandTotal: Number(body.grandTotal ?? existing?.grandTotal ?? 0),
      paymentMethod: String(body.paymentMethod || existing?.paymentMethod || "prepaid"),
      paymentStatus: String(body.paymentStatus || existing?.paymentStatus || "paid"),
      dispatchMode,
      readyToDeliver: true,
      assignedPartnerId: body.assignedPartnerId || existing?.assignedPartnerId,
      assignedPartnerName: riderName,
      assignedPartnerPhone: riderPhone,
      assignedPartnerEmail: body.assignedPartnerEmail || existing?.assignedPartnerEmail,
      booking,
      updatedAt: nowIso,
    };

    await saveDispatchOrder(dispatchRecord);

    if (hasLiveGps && dispatchRecord.assignedPartnerId) {
      await upsertDeliveryPartner({
        id: dispatchRecord.assignedPartnerId,
        name: riderName,
        lat: body.lat as number,
        lng: body.lng as number,
        isOnline: true,
      });
    }

    return NextResponse.json({ success: true, order: dispatchRecord, booking });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to update live location" },
      { status: 500 }
    );
  }
}
