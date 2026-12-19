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

export interface DistanceSlab {
  maxKm: number;
  feeInr: number;
  label: string;
}

export interface DeliveryRuleConfig {
  enabled: boolean;
  pickupLat: number;
  pickupLng: number;
  pickupPincode: string;
  pickupLabel: string;
  freeRadiusKm: number;
  minOrderForFreeInr: number;
  under5KmUnder500FeeInr: number;
  surgeBufferPercent: number;
  standardCourierFeeInr: number;
  standardCourierFreeAboveInr: number;
  distanceSlabs: DistanceSlab[];
  adminWhatsappNumber: string;
  // Backwards-compatible legacy aliases
  absorbLimitInr: number;
  nonNcrFreeAboveInr: number;
}

export interface PorterQuoteResult {
  serviceable: boolean;
  isDelhiNcr: boolean;
  withinFreeRadius: boolean;
  deliveryMode: "porter_hyperlocal" | "standard_courier";
  providerMode: "live_api" | "sandbox_estimate";
  distanceSource: "gps_osrm" | "address_osrm" | "pincode_osrm" | "pincode_estimate";
  carrierName: string;
  vehicleType: string;
  pincode: string;
  zoneLabel: string;
  distanceKm: number;
  fareInr: number;
  baseSlabFeeInr: number;
  etaMins: number | null;
  etaLabel: string;
  quoteId: string;
  pickupPoint: GeoPoint;
  dropPoint: GeoPoint;
  note: string;
  standardFallbackOption?: {
    carrierName: string;
    fareInr: number;
    etaLabel: string;
  } | null;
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
  label: "Rooh Vastr Studio Hub (Hauz Khas, New Delhi)",
  pincode: "110016",
};

export const DEFAULT_DISTANCE_SLABS: DistanceSlab[] = [
  { maxKm: 8, feeInr: 110, label: "5–8 km Nearby NCR" },
  { maxKm: 12, feeInr: 165, label: "8–12 km Mid NCR" },
  { maxKm: 18, feeInr: 235, label: "12–18 km Extended NCR" },
  { maxKm: 35, feeInr: 320, label: "18–35 km Cross-NCR" },
];

export const DEFAULT_DELIVERY_RULE: DeliveryRuleConfig = {
  enabled: true,
  pickupLat: STUDIO_ORIGIN.lat,
  pickupLng: STUDIO_ORIGIN.lng,
  pickupPincode: STUDIO_ORIGIN.pincode || "110016",
  pickupLabel: STUDIO_ORIGIN.label,
  freeRadiusKm: 5,
  minOrderForFreeInr: 500,
  under5KmUnder500FeeInr: 60,
  surgeBufferPercent: 10,
  standardCourierFeeInr: 79,
  standardCourierFreeAboveInr: 999,
  distanceSlabs: DEFAULT_DISTANCE_SLABS,
  adminWhatsappNumber: "9654861504",
  absorbLimitInr: 100,
  nonNcrFreeAboveInr: 999,
};

export const DELIVERY_RULE_STORAGE_KEY = "rooh_delivery_rules";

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

export function sanitizeDeliveryRuleConfig(
  raw: Partial<DeliveryRuleConfig> | null | undefined
): DeliveryRuleConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_DELIVERY_RULE;

  const slabs =
    Array.isArray(raw.distanceSlabs) && raw.distanceSlabs.length > 0
      ? raw.distanceSlabs
          .map((s) => ({
            maxKm: Math.max(1, Number(s.maxKm) || 8),
            feeInr: Math.max(0, Number(s.feeInr) || 0),
            label: String(s.label || "").trim() || `Up to ${s.maxKm} km`,
          }))
          .sort((a, b) => a.maxKm - b.maxKm)
      : DEFAULT_DISTANCE_SLABS;

  const cleanPhone = String(raw.adminWhatsappNumber || DEFAULT_DELIVERY_RULE.adminWhatsappNumber)
    .replace(/[^\d]/g, "")
    .slice(-10);

  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    pickupLat:
      typeof raw.pickupLat === "number" && Number.isFinite(raw.pickupLat)
        ? raw.pickupLat
        : DEFAULT_DELIVERY_RULE.pickupLat,
    pickupLng:
      typeof raw.pickupLng === "number" && Number.isFinite(raw.pickupLng)
        ? raw.pickupLng
        : DEFAULT_DELIVERY_RULE.pickupLng,
    pickupPincode:
      typeof raw.pickupPincode === "string" && /^\d{6}$/.test(raw.pickupPincode.trim())
        ? raw.pickupPincode.trim()
        : DEFAULT_DELIVERY_RULE.pickupPincode,
    pickupLabel:
      typeof raw.pickupLabel === "string" && raw.pickupLabel.trim()
        ? raw.pickupLabel.trim()
        : DEFAULT_DELIVERY_RULE.pickupLabel,
    freeRadiusKm:
      typeof raw.freeRadiusKm === "number" && raw.freeRadiusKm >= 0
        ? raw.freeRadiusKm
        : DEFAULT_DELIVERY_RULE.freeRadiusKm,
    minOrderForFreeInr:
      typeof raw.minOrderForFreeInr === "number" && raw.minOrderForFreeInr >= 0
        ? raw.minOrderForFreeInr
        : DEFAULT_DELIVERY_RULE.minOrderForFreeInr,
    under5KmUnder500FeeInr:
      typeof raw.under5KmUnder500FeeInr === "number" && raw.under5KmUnder500FeeInr >= 0
        ? raw.under5KmUnder500FeeInr
        : DEFAULT_DELIVERY_RULE.under5KmUnder500FeeInr,
    surgeBufferPercent:
      typeof raw.surgeBufferPercent === "number" && raw.surgeBufferPercent >= 0
        ? Math.min(100, raw.surgeBufferPercent)
        : DEFAULT_DELIVERY_RULE.surgeBufferPercent,
    standardCourierFeeInr:
      typeof raw.standardCourierFeeInr === "number" && raw.standardCourierFeeInr >= 0
        ? raw.standardCourierFeeInr
        : DEFAULT_DELIVERY_RULE.standardCourierFeeInr,
    standardCourierFreeAboveInr:
      typeof raw.standardCourierFreeAboveInr === "number" && raw.standardCourierFreeAboveInr >= 0
        ? raw.standardCourierFreeAboveInr
        : DEFAULT_DELIVERY_RULE.standardCourierFreeAboveInr,
    distanceSlabs: slabs,
    adminWhatsappNumber:
      cleanPhone.length === 10 ? cleanPhone : DEFAULT_DELIVERY_RULE.adminWhatsappNumber,
    absorbLimitInr:
      typeof raw.absorbLimitInr === "number" && raw.absorbLimitInr >= 0
        ? raw.absorbLimitInr
        : DEFAULT_DELIVERY_RULE.absorbLimitInr,
    nonNcrFreeAboveInr:
      typeof raw.nonNcrFreeAboveInr === "number" && raw.nonNcrFreeAboveInr >= 0
        ? raw.nonNcrFreeAboveInr
        : DEFAULT_DELIVERY_RULE.nonNcrFreeAboveInr,
  };
}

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
  // Multiply by road tortuosity factor 1.25 unless tiny (<0.4km)
  const adjusted = dist < 0.4 ? Math.max(0.5, dist) : dist * 1.25;
  return Number(adjusted.toFixed(1));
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

export function computeSlabFareForDistance(
  distanceKm: number,
  config: DeliveryRuleConfig
): { baseSlabFeeInr: number; finalFareInr: number; slabLabel: string } {
  const slabs =
    config.distanceSlabs && config.distanceSlabs.length > 0
      ? config.distanceSlabs
      : DEFAULT_DISTANCE_SLABS;

  const matched = slabs.find((s) => distanceKm <= s.maxKm);
  let baseSlabFeeInr = 0;
  let slabLabel = "";

  if (matched) {
    baseSlabFeeInr = matched.feeInr;
    slabLabel = matched.label;
  } else {
    const last = slabs[slabs.length - 1];
    const extraKm = Math.max(0, Math.ceil(distanceKm - last.maxKm));
    baseSlabFeeInr = last.feeInr + extraKm * 15;
    slabLabel = `${last.maxKm}+ km Extended`;
  }

  const finalFareInr = Math.round(
    baseSlabFeeInr * (1 + Math.max(0, config.surgeBufferPercent || 0) / 100)
  );
  return { baseSlabFeeInr, finalFareInr, slabLabel };
}

export function calculateRadiusDeliveryQuote(params: {
  pincode: string;
  orderSubtotal: number;
  dropPoint: GeoPoint;
  distanceKm: number;
  distanceSource: PorterQuoteResult["distanceSource"];
  isDelhiNcr: boolean;
  config?: DeliveryRuleConfig;
}): PorterQuoteResult {
  const config = params.config || DEFAULT_DELIVERY_RULE;
  const pickupPoint: GeoPoint = {
    lat: config.pickupLat,
    lng: config.pickupLng,
    label: config.pickupLabel,
    pincode: config.pickupPincode,
  };

  const standardCourierFare =
    params.orderSubtotal >= config.standardCourierFreeAboveInr || params.orderSubtotal === 0
      ? 0
      : config.standardCourierFeeInr;

  if (!params.isDelhiNcr) {
    return {
      serviceable: /^\d{6}$/.test(params.pincode),
      isDelhiNcr: false,
      withinFreeRadius: false,
      deliveryMode: "standard_courier",
      providerMode: "sandbox_estimate",
      distanceSource: params.distanceSource,
      carrierName: "Pan-India Express Air",
      vehicleType: "Standard Surface / Air",
      pincode: params.pincode,
      zoneLabel: params.dropPoint.label,
      distanceKm: params.distanceKm,
      fareInr: standardCourierFare,
      baseSlabFeeInr: standardCourierFare,
      etaMins: null,
      etaLabel: "3–5 Business Days",
      quoteId: `STD-${params.pincode || "000000"}`,
      pickupPoint,
      dropPoint: params.dropPoint,
      note: `Outside Delhi NCR: Standard Pan-India courier (Free above ₹${config.standardCourierFreeAboveInr}).`,
      standardFallbackOption: null,
    };
  }

  const withinFreeRadius = params.distanceKm <= config.freeRadiusKm;
  const etaMins = Math.round(20 + params.distanceKm * 2.5);

  if (withinFreeRadius) {
    const meetsMinOrder = params.orderSubtotal >= config.minOrderForFreeInr;
    const isFree = config.enabled && meetsMinOrder;
    const fee = isFree ? 0 : config.under5KmUnder500FeeInr;
    const needed = Math.max(0, config.minOrderForFreeInr - params.orderSubtotal);

    return {
      serviceable: true,
      isDelhiNcr: true,
      withinFreeRadius: true,
      deliveryMode: "porter_hyperlocal",
      providerMode: "sandbox_estimate",
      distanceSource: params.distanceSource,
      carrierName: "Porter Hyperlocal",
      vehicleType: "2-Wheeler Bike",
      pincode: params.pincode,
      zoneLabel: params.dropPoint.label,
      distanceKm: params.distanceKm,
      fareInr: fee,
      baseSlabFeeInr: config.under5KmUnder500FeeInr,
      etaMins,
      etaLabel: `${etaMins}–${etaMins + 15} mins (Same-Day)`,
      quoteId: `PRT-5KM-${params.pincode}-${Math.round(params.distanceKm * 10)}`,
      pickupPoint,
      dropPoint: params.dropPoint,
      note: isFree
        ? `FREE Delivery! Location is ${params.distanceKm} km away (within ${config.freeRadiusKm} km) & order ≥ ₹${config.minOrderForFreeInr}.`
        : `Within ${config.freeRadiusKm} km (${params.distanceKm} km) — Add ₹${needed} more (min ₹${config.minOrderForFreeInr}) to unlock FREE delivery!`,
      standardFallbackOption: null,
    };
  }

  // Outside 5 km inside NCR -> use Admin Distance Slabs + Surge Buffer, plus offer cheaper 2-day courier option
  const slab = computeSlabFareForDistance(params.distanceKm, config);

  return {
    serviceable: true,
    isDelhiNcr: true,
    withinFreeRadius: false,
    deliveryMode: "porter_hyperlocal",
    providerMode: "sandbox_estimate",
    distanceSource: params.distanceSource,
    carrierName: "Porter Hyperlocal",
    vehicleType: "2-Wheeler Bike",
    pincode: params.pincode,
    zoneLabel: params.dropPoint.label,
    distanceKm: params.distanceKm,
    fareInr: slab.finalFareInr,
    baseSlabFeeInr: slab.baseSlabFeeInr,
    etaMins,
    etaLabel: `${etaMins}–${etaMins + 20} mins (Same-Day NCR)`,
    quoteId: `PRT-SLAB-${params.pincode}-${Math.round(params.distanceKm * 10)}`,
    pickupPoint,
    dropPoint: params.dropPoint,
    note: `${params.distanceKm} km from studio (outside ${config.freeRadiusKm} km free zone) • ${slab.slabLabel} rate applied.`,
    standardFallbackOption: {
      carrierName: "Standard 2-Day Courier",
      fareInr: standardCourierFare,
      etaLabel: "2–3 Business Days",
    },
  };
}

export function buildEstimatedNcrQuote(
  pincode: string,
  orderSubtotal: number,
  city?: string,
  config: DeliveryRuleConfig = DEFAULT_DELIVERY_RULE
): PorterQuoteResult {
  const cleanPin = (pincode || "").trim();
  const ncr = isDelhiNcrPincode(cleanPin);
  const pickup: GeoPoint = {
    lat: config.pickupLat,
    lng: config.pickupLng,
    label: config.pickupLabel,
    pincode: config.pickupPincode,
  };
  const dropPoint = ncr
    ? resolveNcrDropPoint(cleanPin, city)
    : { lat: 28.6139, lng: 77.209, label: city ? `${city} (${cleanPin})` : `Pin ${cleanPin}`, pincode: cleanPin };
  const distanceKm = ncr ? haversineKm(pickup, dropPoint) : 0;

  return calculateRadiusDeliveryQuote({
    pincode: cleanPin,
    orderSubtotal,
    dropPoint,
    distanceKm,
    distanceSource: "pincode_estimate",
    isDelhiNcr: ncr,
    config,
  });
}

export function getDeliveryRuleConfig(): DeliveryRuleConfig {
  if (typeof window === "undefined") return DEFAULT_DELIVERY_RULE;
  try {
    const raw = localStorage.getItem(DELIVERY_RULE_STORAGE_KEY);
    if (!raw) return DEFAULT_DELIVERY_RULE;
    return sanitizeDeliveryRuleConfig(JSON.parse(raw));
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
  config: DeliveryRuleConfig = DEFAULT_DELIVERY_RULE,
  distanceKm?: number
): {
  customerPaysInr: number;
  storeBearsInr: number;
  absorbedByStore: boolean;
  ruleSummary: string;
} {
  if (!isDelhiNcr) {
    const standardCustomerPays =
      orderSubtotal >= config.standardCourierFreeAboveInr || orderSubtotal === 0 ? 0 : config.standardCourierFeeInr;
    return {
      customerPaysInr: standardCustomerPays,
      storeBearsInr: standardCustomerPays === 0 && orderSubtotal > 0 ? config.standardCourierFeeInr : 0,
      absorbedByStore: standardCustomerPays === 0 && orderSubtotal > 0,
      ruleSummary:
        standardCustomerPays === 0
          ? `Free Pan-India delivery above ₹${config.standardCourierFreeAboveInr}`
          : "Standard Pan-India courier charge",
    };
  }

  const meetsMinOrder = orderSubtotal >= config.minOrderForFreeInr;
  const withinKm =
    typeof distanceKm === "number"
      ? distanceKm <= config.freeRadiusKm
      : actualFareInr <= config.absorbLimitInr;

  if (config.enabled && meetsMinOrder && withinKm) {
    return {
      customerPaysInr: 0,
      storeBearsInr: actualFareInr > 0 ? actualFareInr : 60,
      absorbedByStore: true,
      ruleSummary: `FREE Delivery (Within ${config.freeRadiusKm} km & Order ≥ ₹${config.minOrderForFreeInr})`,
    };
  }

  return {
    customerPaysInr: actualFareInr,
    storeBearsInr: 0,
    absorbedByStore: false,
    ruleSummary: withinKm
      ? `Add ₹${Math.max(0, config.minOrderForFreeInr - orderSubtotal)} more (min ₹${config.minOrderForFreeInr}) for FREE delivery within ${config.freeRadiusKm} km`
      : `Outside ${config.freeRadiusKm} km free zone — distance slab charge applied`,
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
