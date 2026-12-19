import {
  PorterBookingRecord,
  PorterTrackingStatus,
  getPorterStatusMeta,
  interpolateRiderPoint,
} from "@/lib/shipping/porter";

const globalForTracking = globalThis as typeof globalThis & {
  __roohPorterBookings?: Map<string, PorterBookingRecord>;
};

function getStore(): Map<string, PorterBookingRecord> {
  if (!globalForTracking.__roohPorterBookings) {
    globalForTracking.__roohPorterBookings = new Map<string, PorterBookingRecord>();
  }
  return globalForTracking.__roohPorterBookings;
}

export function savePorterBooking(record: PorterBookingRecord): PorterBookingRecord {
  const store = getStore();
  store.set(record.orderId.toUpperCase(), record);
  if (record.porterOrderId) {
    store.set(record.porterOrderId.toUpperCase(), record);
  }
  return record;
}

export function getPorterBooking(orderOrPorterId: string): PorterBookingRecord | null {
  const key = (orderOrPorterId || "").trim().toUpperCase();
  if (!key) return null;
  return getStore().get(key) || null;
}

export function updatePorterBookingStatus(
  orderOrPorterId: string,
  newStatus: PorterTrackingStatus,
  opts?: {
    progressPercent?: number;
    riderLat?: number;
    riderLng?: number;
    riderName?: string;
    riderPhone?: string;
    riderVehicle?: string;
    note?: string;
  }
): PorterBookingRecord | null {
  const existing = getPorterBooking(orderOrPorterId);
  if (!existing) return null;

  const meta = getPorterStatusMeta(newStatus);
  const progress =
    typeof opts?.progressPercent === "number"
      ? Math.max(0, Math.min(100, opts.progressPercent))
      : meta.defaultProgress;

  const riderPoint =
    typeof opts?.riderLat === "number" && typeof opts?.riderLng === "number"
      ? {
          lat: opts.riderLat,
          lng: opts.riderLng,
          label: meta.label,
        }
      : interpolateRiderPoint(existing.pickupPoint, existing.dropPoint, progress);

  const nowIso = new Date().toISOString();
  const nextEvent = {
    status: newStatus,
    label: opts?.note || meta.label,
    timestamp: nowIso,
  };

  const remainingEta = Math.max(
    0,
    Math.round(((100 - progress) / 100) * Math.max(15, existing.etaMins || 35))
  );

  const updated: PorterBookingRecord = {
    ...existing,
    status: newStatus,
    statusLabel: meta.label,
    progressPercent: progress,
    etaMins: newStatus === "delivered" ? 0 : remainingEta,
    riderPoint,
    riderName: opts?.riderName || existing.riderName,
    riderPhone: opts?.riderPhone || existing.riderPhone,
    riderVehicle: opts?.riderVehicle || existing.riderVehicle,
    updatedAt: nowIso,
    events: [nextEvent, ...existing.events.filter((e) => e.status !== newStatus)],
  };

  return savePorterBooking(updated);
}
