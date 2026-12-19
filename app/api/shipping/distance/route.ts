import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import {
  GeoPoint,
  PorterQuoteResult,
  calculateRadiusDeliveryQuote,
  haversineKm,
  isDelhiNcrPincode,
  resolveNcrDropPoint,
  sanitizeDeliveryRuleConfig,
} from "@/lib/shipping/porter";
import { getServerDeliveryRules } from "@/lib/shipping/rules-store";

async function geocodeAddressNominatim(
  query: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  if (!query.trim()) return null;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "RoohVastr-Storefront/1.0 (delivery-distance-check)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
    }>;
    const first = rows?.[0];
    if (!first?.lat || !first?.lon) return null;
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return {
      lat,
      lng,
      label: String(first.display_name || query)
        .split(",")
        .slice(0, 3)
        .join(", "),
    };
  } catch {
    return null;
  }
}

async function fetchOsrmRoadDistanceKm(
  pickup: GeoPoint,
  drop: GeoPoint
): Promise<number | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=false`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      code?: string;
      routes?: Array<{ distance?: number }>;
    };
    const meters = data?.routes?.[0]?.distance;
    if (typeof meters !== "number" || !Number.isFinite(meters) || meters <= 0) {
      return null;
    }
    return Number((meters / 1000).toFixed(1));
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const pincode = String(body.pincode || "").trim();
    const addressLine = String(body.addressLine || "").trim();
    const city = String(body.city || "").trim();
    const stateName = String(body.stateName || "").trim();
    const subtotal = Math.max(0, Number(body.subtotal || 0));
    const customerLat = Number(body.customerLat);
    const customerLng = Number(body.customerLng);
    const hasGps =
      body.customerLat !== undefined &&
      body.customerLng !== undefined &&
      Number.isFinite(customerLat) &&
      Number.isFinite(customerLng) &&
      Math.abs(customerLat) > 0 &&
      Math.abs(customerLng) > 0;

    if (!hasGps && !/^\d{6}$/.test(pincode) && !addressLine) {
      return NextResponse.json(
        { success: false, error: "Provide a valid 6-digit PIN code or GPS coordinates." },
        { status: 400 }
      );
    }

    const serverRules = await getServerDeliveryRules();
    const rules =
      body.ruleOverride && isAuthorizedAdmin(req)
        ? sanitizeDeliveryRuleConfig(body.ruleOverride)
        : serverRules;

    const pickupPoint: GeoPoint = {
      lat: rules.pickupLat,
      lng: rules.pickupLng,
      label: rules.pickupLabel,
      pincode: rules.pickupPincode,
    };

    const ncrByPin = /^\d{6}$/.test(pincode) ? isDelhiNcrPincode(pincode) : false;

    let dropPoint: GeoPoint | null = null;
    let coordTier: "gps" | "address" | "pincode" | "estimate" = "estimate";

    if (hasGps) {
      dropPoint = {
        lat: customerLat,
        lng: customerLng,
        label: city ? `${city} (Exact GPS)` : "Verified Customer GPS Location",
        pincode: pincode || undefined,
      };
      coordTier = "gps";
    } else {
      if (addressLine) {
        const streetQuery = [addressLine, city, stateName, pincode, "India"]
          .filter(Boolean)
          .join(", ");
        const geo = await geocodeAddressNominatim(streetQuery);
        if (geo) {
          dropPoint = { ...geo, pincode: pincode || undefined };
          coordTier = "address";
        }
      }
      if (!dropPoint && /^\d{6}$/.test(pincode)) {
        const pinGeo = await geocodeAddressNominatim(`${pincode}, ${city || "India"}`);
        if (pinGeo) {
          dropPoint = { ...pinGeo, pincode };
          coordTier = "pincode";
        }
      }
      if (!dropPoint) {
        dropPoint = ncrByPin
          ? resolveNcrDropPoint(pincode, city)
          : {
              lat: 28.6139,
              lng: 77.209,
              label: city ? `${city} (${pincode})` : `Pin ${pincode}`,
              pincode,
            };
        coordTier = "estimate";
      }
    }

    // Check if coordinates fall inside the greater Delhi NCR bounding box when GPS is used without PIN
    const inNcrBox =
      dropPoint.lat >= 28.25 &&
      dropPoint.lat <= 28.95 &&
      dropPoint.lng >= 76.75 &&
      dropPoint.lng <= 77.65;
    const isDelhiNcr = ncrByPin || (!/^\d{6}$/.test(pincode) && inNcrBox) || (hasGps && inNcrBox);

    let distanceKm = 0;
    let distanceSource: PorterQuoteResult["distanceSource"] = "pincode_estimate";

    if (isDelhiNcr) {
      const roadKm = await fetchOsrmRoadDistanceKm(pickupPoint, dropPoint);
      if (roadKm !== null) {
        distanceKm = roadKm;
        distanceSource =
          coordTier === "gps"
            ? "gps_osrm"
            : coordTier === "address"
            ? "address_osrm"
            : "pincode_osrm";
      } else {
        distanceKm = haversineKm(pickupPoint, dropPoint);
        distanceSource = "pincode_estimate";
      }
    }

    const quote = calculateRadiusDeliveryQuote({
      pincode: pincode || rules.pickupPincode,
      orderSubtotal: subtotal,
      dropPoint,
      distanceKm,
      distanceSource,
      isDelhiNcr,
      config: rules,
    });

    return NextResponse.json({
      success: true,
      quote,
      rulesSummary: {
        freeRadiusKm: rules.freeRadiusKm,
        minOrderForFreeInr: rules.minOrderForFreeInr,
        pickupLabel: rules.pickupLabel,
        pickupPincode: rules.pickupPincode,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to calculate location distance quote." },
      { status: 500 }
    );
  }
}
