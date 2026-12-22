import { NextRequest, NextResponse } from "next/server";
import {
  GeoPoint,
  PorterBookingRecord,
  haversineKm,
  interpolateRiderPoint,
  resolveNcrDropPoint,
  isDelhiNcrPincode,
} from "@/lib/shipping/porter";
import { getServerDeliveryRules } from "@/lib/shipping/rules-store";
import { savePorterBooking } from "@/lib/shipping/tracking-store";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Admin credentials required to book Porter dispatch." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const customerName = String(body.customerName || "Valued Customer").trim();
    const customerPhone = String(body.customerPhone || "").replace(/[^\d]/g, "").slice(-10);
    const shippingAddress = String(body.shippingAddress || "").trim();
    const pincodeMatch = shippingAddress.match(/\b(\d{6})\b/);
    const pincode = String(body.pincode || pincodeMatch?.[1] || "110016").trim();
    const city = String(body.city || "").trim();
    const itemsSummary = String(body.itemsSummary || "Rooh Vastr Personalized Order").trim();

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId is required." },
        { status: 400 }
      );
    }

    if (!isDelhiNcrPincode(pincode)) {
      return NextResponse.json(
        {
          success: false,
          error: `PIN ${pincode} is outside Delhi NCR Porter hyperlocal zone. Use Pan-India courier instead.`,
        },
        { status: 400 }
      );
    }

    const rules = await getServerDeliveryRules();
    const bodyPickup = body.pickupPoint as GeoPoint | undefined;
    const pickupOrigin: GeoPoint =
      bodyPickup && Number.isFinite(bodyPickup.lat) && Number.isFinite(bodyPickup.lng)
        ? bodyPickup
        : {
            lat: rules.pickupLat,
            lng: rules.pickupLng,
            label: rules.pickupLabel,
            pincode: rules.pickupPincode,
          };

    const bodyDrop = body.dropPoint as GeoPoint | undefined;
    const dropPoint: GeoPoint =
      bodyDrop && Number.isFinite(bodyDrop.lat) && Number.isFinite(bodyDrop.lng)
        ? {
            ...bodyDrop,
            label: shippingAddress || bodyDrop.label,
            pincode,
          }
        : {
            ...resolveNcrDropPoint(pincode, city),
            label: shippingAddress || resolveNcrDropPoint(pincode, city).label,
          };
    const distanceKm = haversineKm(pickupOrigin, dropPoint);
    const estFare = Math.round(45 + Math.max(0, distanceKm - 2) * 11);
    const estEta = Math.round(25 + distanceKm * 2.4);
    const nowIso = new Date().toISOString();

    const apiKey = process.env.PORTER_API_KEY?.trim();
    const baseUrl = (process.env.PORTER_BASE_URL || "https://pfe-apigw.porter.in").replace(/\/+$/, "");
    const studioPhone = (
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
      rules.adminWhatsappNumber ||
      "9654861504"
    ).slice(-10);

    if (apiKey) {
      try {
        const res = await fetch(`${baseUrl}/v1/orders/create`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-KEY": apiKey,
          },
          body: JSON.stringify({
            request_id: `${orderId}-${Date.now()}`,
            delivery_instructions: {
              instructions_list: [
                {
                  type: "text",
                  description: `Handle with care: ${itemsSummary}`,
                },
              ],
            },
            pickup_details: {
              address: {
                apartment_address: "Rooh Vastr Fulfillment Studio",
                street_address1: pickupOrigin.label,
                city: "New Delhi",
                state: "Delhi",
                pincode: pickupOrigin.pincode,
                country: "India",
                lat: pickupOrigin.lat,
                lng: pickupOrigin.lng,
                contact_details: {
                  name: "Rooh Vastr Studio",
                  phone_number: `+91${studioPhone}`,
                },
              },
            },
            drop_details: {
              address: {
                street_address1: shippingAddress || dropPoint.label,
                city: city || "Delhi NCR",
                pincode,
                country: "India",
                lat: dropPoint.lat,
                lng: dropPoint.lng,
                contact_details: {
                  name: customerName,
                  phone_number: `+91${customerPhone || "9999999999"}`,
                },
              },
            },
            additional_comments: `Order ${orderId} • ${itemsSummary}`,
          }),
        });

        const data = await res.json();
        if (res.ok && data.order_id) {
          const liveBooking: PorterBookingRecord = {
            orderId,
            porterOrderId: String(data.order_id),
            trackingId: String(data.order_id),
            providerMode: "live_api",
            carrierName: "Porter Hyperlocal (Live API)",
            vehicleType: "2-Wheeler",
            status: "searching_rider",
            statusLabel: "Porter Rider Requested",
            progressPercent: 12,
            fareInr:
              data.estimated_fare_details?.minor_amount
                ? Math.round(Number(data.estimated_fare_details.minor_amount) / 100)
                : estFare,
            distanceKm,
            etaMins: estEta,
            trackingUrl: data.tracking_url || undefined,
            pickupPoint: pickupOrigin,
            dropPoint,
            riderPoint: interpolateRiderPoint(pickupOrigin, dropPoint, 12),
            riderName: "Assigning nearby Porter partner...",
            riderPhone: "Via Porter Live Link",
            riderVehicle: "Porter 2-Wheeler",
            updatedAt: nowIso,
            events: [
              {
                status: "searching_rider",
                label: `Porter live dispatch created (${data.order_id})`,
                timestamp: nowIso,
              },
              {
                status: "order_ready",
                label: "Order marked ready at Rooh Vastr Studio",
                timestamp: nowIso,
              },
            ],
          };

          savePorterBooking(liveBooking);
          return NextResponse.json({ success: true, booking: liveBooking });
        }
      } catch (err) {
        console.warn("[Porter Book] Live API call failed, using Sandbox mode:", err);
      }
    }

    const suffix = Math.floor(1000 + Math.random() * 9000);
    const sandboxPorterId = `PRT-NCR-${suffix}`;

    const sandboxBooking: PorterBookingRecord = {
      orderId,
      porterOrderId: sandboxPorterId,
      trackingId: sandboxPorterId,
      providerMode: "sandbox",
      carrierName: "Porter Hyperlocal (2-Wheeler)",
      vehicleType: "2-Wheeler Bike",
      status: "driver_assigned",
      statusLabel: "Porter Rider Assigned (Sandbox)",
      progressPercent: 22,
      fareInr: estFare,
      distanceKm,
      etaMins: estEta,
      pickupPoint: pickupOrigin,
      dropPoint,
      riderPoint: interpolateRiderPoint(pickupOrigin, dropPoint, 22),
      riderName: "Rajesh Kumar",
      riderPhone: "+91 98110 44210",
      riderVehicle: "DL 3S CR 4821",
      updatedAt: nowIso,
      events: [
        {
          status: "driver_assigned",
          label: `Porter rider Rajesh Kumar assigned (${sandboxPorterId})`,
          timestamp: nowIso,
        },
        {
          status: "order_ready",
          label: "Order packed & marked ready by Admin",
          timestamp: nowIso,
        },
      ],
    };

    savePorterBooking(sandboxBooking);
    return NextResponse.json({ success: true, booking: sandboxBooking });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to book Porter dispatch." },
      { status: 500 }
    );
  }
}
