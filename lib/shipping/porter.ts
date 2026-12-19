export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
  pincode?: string;
}

export type PorterTrackingStatus =
  | "order_ready"
  | "searching_rider"
  | "driver_assigned"
  | "arrived_at_pickup"
  | "order_picked_up"
  | "on_the_way"
  | "arrived_at_drop"
  | "delivered"
  | "cancelled";

export interface PorterQuoteResult {
  serviceable: boolean;
  isDelhiNcr: boolean;
  deliveryMode: "porter_hyperlocal" | "standard_courier";
  providerMode: "live_api" | "sandbox_estimate";
  carrierName: string;
  vehicleType: string;
  pincode: string;
  zoneLabel: string;
  distanceKm: number;
  fareInr: number;
  etaMins: number | null;
  etaLabel: string;
  quoteId: string;
  pickupPoint: GeoPoint;
  dropPoint: GeoPoint;
  note: string;
}

export interface PorterBookingEvent {
  status: PorterTrackingStatus;
  label: string;
  timestamp: string;
}

export interface PorterBookingRecord {
  orderId: string;
  porterOrderId: string;
  trackingId: string;
  providerMode: "live_api" | "sandbox";
  carrierName: string;
  vehicleType: string;
  status: PorterTrackingStatus;
  statusLabel: string;
  progressPercent: number;
  fareInr: number;
  distanceKm: number;
  etaMins: number;
  trackingUrl?: string;
  pickupPoint: GeoPoint;
  dropPoint: GeoPoint;
  riderPoint: GeoPoint;
  riderName: string;
  riderPhone: string;
  riderVehicle: string;
  updatedAt: string;
  events: PorterBookingEvent[];
}

export const STUDIO_ORIGIN: GeoPoint = {
  lat: 28.5494,
  lng: 77.2001,
  label: "Rooh Vastr Studio Hub (Hauz Khas, South Delhi)",
  pincode: "110016",
};

const NCR_PINCODE_ZONES: Record<string, { lat: number; lng: number; label: string }> = {
  "110001": { lat: 28.6315, lng: 77.2167, label: "Connaught Place, New Delhi" },
  "110016": { lat: 28.5494, lng: 77.2065, label: "Hauz Khas, New Delhi" },
  "110017": { lat: 28.5355, lng: 77.2102, label: "Malviya Nagar / Saket, New Delhi" },
  "110024": { lat: 28.5677, lng: 77.2433, label: "Lajpat Nagar, New Delhi" },
  "110048": { lat: 28.5499, lng: 77.2416, label: "Greater Kailash, New Delhi" },
  "110070": { lat: 28.5293, lng: 77.1526, label: "Vasant Kunj, New Delhi" },
  "110075": { lat: 28.5921, lng: 77.0460, label: "Dwarka Sector 10, New Delhi" },
  "110085": { lat: 28.7041, lng: 77.1025, label: "Rohini, North West Delhi" },
  "110092": { lat: 28.6328, lng: 77.2917, label: "Preet Vihar, East Delhi" },
  "122001": { lat: 28.4595, lng: 77.0266, label: "Gurugram Sector 14 / Civil Lines" },
  "122002": { lat: 28.4950, lng: 77.0895, label: "DLF Cyber City / Phase 2, Gurugram" },
  "122018": { lat: 28.4126, lng: 77.0439, label: "Sohna Road / Sector 49, Gurugram" },
  "121001": { lat: 28.4089, lng: 77.3178, label: "Faridabad NIT / Central" },
  "121002": { lat: 28.4211, lng: 77.3077, label: "Faridabad Sector 15–16" },
  "201301": { lat: 28.5706, lng: 77.3260, label: "Noida Sector 18 / Atta Market" },
  "201309": { lat: 28.6279, lng: 77.3649, label: "Noida Sector 62" },
  "201310": { lat: 28.4744, lng: 77.5040, label: "Greater Noida Knowledge Park" },
  "201014": { lat: 28.6415, lng: 77.3714, label: "Indirapuram, Ghaziabad" },
  "201001": { lat: 28.6692, lng: 77.4538, label: "Ghaziabad Central" },
};

export function isDelhiNcrPincode(rawPincode: string): boolean {
  const clean = (rawPincode || "").trim();
  if (!/^\d{6}$/.test(clean)) return false;
  return (
    clean.startsWith("110") ||
    clean.startsWith("121") ||
    clean.startsWith("122") ||
    clean.startsWith("124") ||
    clean.startsWith("201")
  );
}

export function resolveNcrDropPoint(pincode: string, city?: string): GeoPoint {
  const clean = (pincode || "").trim();
  if (NCR_PINCODE_ZONES[clean]) {
    return {
      ...NCR_PINCODE_ZONES[clean],
      pincode: clean,
    };
  }

  // Deterministic coordinate spread inside Delhi NCR by prefix + last 3 digits
  const suffix = Number(clean.slice(3)) || 10;
  const latJitter = ((suffix % 23) - 11) * 0.0045;
  const lngJitter = ((suffix % 19) - 9) * 0.0055;

  if (clean.startsWith("122")) {
    return {
      lat: 28.4595 + latJitter,
      lng: 77.0566 + lngJitter,
      label: city ? `${city}, Gurugram NCR` : `Gurugram (${clean})`,
      pincode: clean,
    };
  }
  if (clean.startsWith("121")) {
    return {
      lat: 28.4089 + latJitter,
      lng: 77.3178 + lngJitter,
      label: city ? `${city}, Faridabad NCR` : `Faridabad (${clean})`,
      pincode: clean,
    };
  }
  if (clean.startsWith("2013")) {
    return {
      lat: 28.5672 + latJitter,
      lng: 77.3510 + lngJitter,
      label: city ? `${city}, Noida NCR` : `Noida (${clean})`,
      pincode: clean,
    };
  }
  if (clean.startsWith("201")) {
    return {
      lat: 28.6550 + latJitter,
      lng: 77.3920 + lngJitter,
      label: city ? `${city}, Ghaziabad NCR` : `Ghaziabad (${clean})`,
      pincode: clean,
    };
  }
  if (clean.startsWith("124")) {
    return {
      lat: 28.6901 + latJitter,
      lng: 76.9255 + lngJitter,
      label: city ? `${city}, West NCR` : `NCR West (${clean})`,
      pincode: clean,
    };
  }

  return {
    lat: 28.6139 + latJitter,
    lng: 77.2090 + lngJitter,
    label: city ? `${city}, Delhi NCR` : `New Delhi (${clean})`,
    pincode: clean,
  };
}

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const dist = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  // Multiply by ~1.25 road tortuosity factor, min 1.8km
  return Number(Math.max(1.8, dist * 1.25).toFixed(1));
}

export function interpolateRiderPoint(
  pickup: GeoPoint,
  drop: GeoPoint,
  progressPercent: number
): GeoPoint {
  const t = Math.max(0, Math.min(1, progressPercent / 100));
  return {
    lat: Number((pickup.lat + (drop.lat - pickup.lat) * t).toFixed(5)),
    lng: Number((pickup.lng + (drop.lng - pickup.lng) * t).toFixed(5)),
    label:
      t === 0
        ? pickup.label
        : t >= 1
        ? drop.label
        : "Rider En Route (Live GPS)",
  };
}

export function buildEstimatedNcrQuote(
  pincode: string,
  orderSubtotal: number,
  city?: string
): PorterQuoteResult {
  const cleanPin = (pincode || "").trim();
  const ncr = isDelhiNcrPincode(cleanPin);

  if (!ncr) {
    const standardFee = orderSubtotal >= 999 || orderSubtotal === 0 ? 0 : 99;
    return {
      serviceable: /^\d{6}$/.test(cleanPin),
      isDelhiNcr: false,
      deliveryMode: "standard_courier",
      providerMode: "sandbox_estimate",
      carrierName: "Pan-India Express Air",
      vehicleType: "Standard Surface / Air",
      pincode: cleanPin,
      zoneLabel: city ? `${city} (${cleanPin})` : `Pin ${cleanPin}`,
      distanceKm: 0,
      fareInr: standardFee,
      etaMins: null,
      etaLabel: "3–5 Business Days",
      quoteId: `STD-${cleanPin || "000000"}`,
      pickupPoint: STUDIO_ORIGIN,
      dropPoint: { lat: 28.6139, lng: 77.209, label: city || cleanPin, pincode: cleanPin },
      note: "Outside Delhi NCR: Standard Pan-India courier selected (Free above ₹999).",
    };
  }

  const dropPoint = resolveNcrDropPoint(cleanPin, city);
  const distanceKm = haversineKm(STUDIO_ORIGIN, dropPoint);
  // Realistic Delhi NCR Porter 2-Wheeler slab: ₹45 base (up to 2km) + ₹11/km
  const fareInr = Math.round(45 + Math.max(0, distanceKm - 2) * 11);
  const etaMins = Math.round(22 + distanceKm * 2.4);

  return {
    serviceable: true,
    isDelhiNcr: true,
    deliveryMode: "porter_hyperlocal",
    providerMode: "sandbox_estimate",
    carrierName: "Porter Hyperlocal",
    vehicleType: "2-Wheeler Bike",
    pincode: cleanPin,
    zoneLabel: dropPoint.label,
    distanceKm,
    fareInr,
    etaMins,
    etaLabel: `${etaMins}–${etaMins + 15} mins (Same-Day NCR)`,
    quoteId: `PRT-EST-${cleanPin}-${Math.round(distanceKm * 10)}`,
    pickupPoint: STUDIO_ORIGIN,
    dropPoint,
    note: "Estimated Porter NCR 2-Wheeler fare shown (configure PORTER_API_KEY in env for live API rate).",
  };
}

export interface DeliveryRuleConfig {
  enabled: boolean;
  absorbLimitInr: number;
  minOrderForFreeInr: number;
  nonNcrFreeAboveInr: number;
}

export const DEFAULT_DELIVERY_RULE: DeliveryRuleConfig = {
  enabled: true,
  absorbLimitInr: 100,
  minOrderForFreeInr: 500,
  nonNcrFreeAboveInr: 999,
};

export const DELIVERY_RULE_STORAGE_KEY = "rooh_delivery_rules";

export function getDeliveryRuleConfig(): DeliveryRuleConfig {
  if (typeof window === "undefined") return DEFAULT_DELIVERY_RULE;
  try {
    const raw = localStorage.getItem(DELIVERY_RULE_STORAGE_KEY);
    if (!raw) return DEFAULT_DELIVERY_RULE;
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
      absorbLimitInr:
        typeof parsed.absorbLimitInr === "number" && parsed.absorbLimitInr >= 0
          ? parsed.absorbLimitInr
          : 100,
      minOrderForFreeInr:
        typeof parsed.minOrderForFreeInr === "number" && parsed.minOrderForFreeInr >= 0
          ? parsed.minOrderForFreeInr
          : 500,
      nonNcrFreeAboveInr:
        typeof parsed.nonNcrFreeAboveInr === "number" && parsed.nonNcrFreeAboveInr >= 0
          ? parsed.nonNcrFreeAboveInr
          : 999,
    };
  } catch {
    return DEFAULT_DELIVERY_RULE;
  }
}

export function saveDeliveryRuleConfig(config: DeliveryRuleConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DELIVERY_RULE_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event("rooh_delivery_rules_updated"));
  } catch (err) {
    console.error("Failed to save delivery rule config:", err);
  }
}

export function applyDeliveryAbsorptionRule(
  actualFareInr: number,
  isDelhiNcr: boolean,
  orderSubtotal: number,
  config: DeliveryRuleConfig = DEFAULT_DELIVERY_RULE
): {
  customerPaysInr: number;
  storeBearsInr: number;
  absorbedByStore: boolean;
  ruleSummary: string;
} {
  if (!isDelhiNcr) {
    const standardCustomerPays =
      orderSubtotal >= config.nonNcrFreeAboveInr || orderSubtotal === 0 ? 0 : 99;
    return {
      customerPaysInr: standardCustomerPays,
      storeBearsInr: standardCustomerPays === 0 && orderSubtotal > 0 ? 99 : 0,
      absorbedByStore: standardCustomerPays === 0 && orderSubtotal > 0,
      ruleSummary:
        standardCustomerPays === 0
          ? `Free Pan-India delivery above ₹${config.nonNcrFreeAboveInr}`
          : "Standard Pan-India courier charge",
    };
  }

  const meetsMinOrder = orderSubtotal >= config.minOrderForFreeInr;
  if (config.enabled && meetsMinOrder && actualFareInr <= config.absorbLimitInr) {
    return {
      customerPaysInr: 0,
      storeBearsInr: actualFareInr,
      absorbedByStore: true,
      ruleSummary: `Free for customer (Order ≥ ₹${config.minOrderForFreeInr} & Porter ₹${actualFareInr} ≤ ₹${config.absorbLimitInr} covered by Rooh Vastr)`,
    };
  }

  if (config.enabled && !meetsMinOrder && actualFareInr <= config.absorbLimitInr) {
    const needed = Math.max(0, config.minOrderForFreeInr - orderSubtotal);
    return {
      customerPaysInr: actualFareInr,
      storeBearsInr: 0,
      absorbedByStore: false,
      ruleSummary: `Shop ₹${needed} more (min ₹${config.minOrderForFreeInr}) to unlock FREE Porter delivery (₹${actualFareInr} value)`,
    };
  }

  return {
    customerPaysInr: actualFareInr,
    storeBearsInr: 0,
    absorbedByStore: false,
    ruleSummary: config.enabled
      ? `Porter fare ₹${actualFareInr} > ₹${config.absorbLimitInr} threshold (charged to customer)`
      : `Customer pays actual Porter fare ₹${actualFareInr}`,
  };
}

export function generateRoohOrderId(): string {
  return `RV-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
}

export function getPorterStatusMeta(status: PorterTrackingStatus): {
  label: string;
  step: number;
  defaultProgress: number;
} {
  switch (status) {
    case "order_ready":
      return { label: "Order Ready at Studio", step: 2, defaultProgress: 5 };
    case "searching_rider":
      return { label: "Searching Nearby Porter Rider", step: 2, defaultProgress: 10 };
    case "driver_assigned":
      return { label: "Porter Rider Assigned", step: 2, defaultProgress: 20 };
    case "arrived_at_pickup":
      return { label: "Rider Arrived at Studio Hub", step: 2, defaultProgress: 30 };
    case "order_picked_up":
      return { label: "Package Picked Up by Rider", step: 3, defaultProgress: 45 };
    case "on_the_way":
      return { label: "Rider On The Way to You", step: 3, defaultProgress: 72 };
    case "arrived_at_drop":
      return { label: "Rider Reached Your Location", step: 3, defaultProgress: 95 };
    case "delivered":
      return { label: "Delivered Successfully", step: 4, defaultProgress: 100 };
    case "cancelled":
      return { label: "Dispatch Cancelled", step: 1, defaultProgress: 0 };
  }
}
