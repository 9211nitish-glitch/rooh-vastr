import { PorterBookingRecord, STUDIO_ORIGIN } from "@/lib/shipping/porter";
import { supabaseServer } from "@/lib/supabase/server";

export interface DeliveryPartner {
  id: string;
  name: string;
  email: string;
  phone: string;
  vehicleType: string;
  vehicleNumber: string;
  pinCodeAccess: string;
  status: "active" | "pending" | "suspended";
  isOnline: boolean;
  lat: number;
  lng: number;
  lastLocationAt?: string;
  createdAt: string;
}

export interface DispatchOrderRecord {
  orderId: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  pincode?: string;
  itemsSummary: string;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: string;
  dispatchMode: "self" | "partner" | "porter";
  readyToDeliver: boolean;
  assignedPartnerId?: string;
  assignedPartnerName?: string;
  assignedPartnerPhone?: string;
  assignedPartnerEmail?: string;
  booking: PorterBookingRecord;
  updatedAt: string;
}

const PARTNERS_KEY = "rooh_delivery_partners_v1";
const ORDERS_KEY = "rooh_dispatch_orders_v1";

const DEFAULT_PARTNERS: DeliveryPartner[] = [
  {
    id: "dp-rohit-1",
    name: "Rohit Kumar (Rooh Partner)",
    email: "rohit.delivery@roohvastr.in",
    phone: "9811044210",
    vehicleType: "2-Wheeler Bike",
    vehicleNumber: "DL 3S CR 4821",
    pinCodeAccess: "1234",
    status: "active",
    isOnline: true,
    lat: STUDIO_ORIGIN.lat,
    lng: STUDIO_ORIGIN.lng,
    lastLocationAt: new Date().toISOString(),
    createdAt: "2026-10-01T09:00:00.000Z",
  },
];

const globalStore = globalThis as typeof globalThis & {
  __roohDeliveryPartners?: DeliveryPartner[];
  __roohDispatchOrders?: Map<string, DispatchOrderRecord>;
};

async function readSetting<T>(key: string): Promise<T | null> {
  if (!supabaseServer) return null;
  try {
    const { data } = await supabaseServer
      .from("store_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    return (data?.value as T) || null;
  } catch {
    return null;
  }
}

async function writeSetting(key: string, value: unknown): Promise<void> {
  if (!supabaseServer) return;
  try {
    await supabaseServer.from("store_settings").upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
  } catch {
    // Keep memory store cleanly if table missing
  }
}

export async function getDeliveryPartners(): Promise<DeliveryPartner[]> {
  if (globalStore.__roohDeliveryPartners) {
    return globalStore.__roohDeliveryPartners;
  }
  const fromDb = await readSetting<DeliveryPartner[]>(PARTNERS_KEY);
  if (Array.isArray(fromDb) && fromDb.length > 0) {
    globalStore.__roohDeliveryPartners = fromDb;
    return fromDb;
  }
  globalStore.__roohDeliveryPartners = [...DEFAULT_PARTNERS];
  return globalStore.__roohDeliveryPartners;
}

export async function saveDeliveryPartners(partners: DeliveryPartner[]): Promise<DeliveryPartner[]> {
  globalStore.__roohDeliveryPartners = partners;
  await writeSetting(PARTNERS_KEY, partners);
  return partners;
}

export async function upsertDeliveryPartner(
  input: Partial<DeliveryPartner> & { name: string }
): Promise<DeliveryPartner> {
  const list = await getDeliveryPartners();
  const cleanEmail = (input.email || "").trim().toLowerCase();
  const cleanPhone = (input.phone || "").replace(/[^\d]/g, "").slice(-10);

  const existingIdx = list.findIndex(
    (p) =>
      (input.id && p.id === input.id) ||
      (cleanEmail && p.email.toLowerCase() === cleanEmail) ||
      (cleanPhone && p.phone === cleanPhone)
  );

  const nowIso = new Date().toISOString();
  if (existingIdx >= 0) {
    const merged: DeliveryPartner = {
      ...list[existingIdx],
      ...input,
      email: cleanEmail || list[existingIdx].email,
      phone: cleanPhone || list[existingIdx].phone,
      lastLocationAt:
        typeof input.lat === "number" ? nowIso : list[existingIdx].lastLocationAt,
    };
    const next = list.map((p, i) => (i === existingIdx ? merged : p));
    await saveDeliveryPartners(next);
    return merged;
  }

  const created: DeliveryPartner = {
    id: input.id || `dp-${Date.now()}`,
    name: input.name.trim(),
    email: cleanEmail || `partner-${Date.now().toString().slice(-4)}@gmail.com`,
    phone: cleanPhone || "9654861504",
    vehicleType: input.vehicleType || "2-Wheeler Bike",
    vehicleNumber: input.vehicleNumber || "DL 01 EV 0001",
    pinCodeAccess: input.pinCodeAccess || "1234",
    status: input.status || "active",
    isOnline: input.isOnline ?? true,
    lat: typeof input.lat === "number" ? input.lat : STUDIO_ORIGIN.lat,
    lng: typeof input.lng === "number" ? input.lng : STUDIO_ORIGIN.lng,
    lastLocationAt: nowIso,
    createdAt: nowIso,
  };
  await saveDeliveryPartners([created, ...list]);
  return created;
}

export async function removeDeliveryPartner(id: string): Promise<DeliveryPartner[]> {
  const list = await getDeliveryPartners();
  const filtered = list.filter((p) => p.id !== id);
  return saveDeliveryPartners(filtered);
}

async function getDispatchMap(): Promise<Map<string, DispatchOrderRecord>> {
  if (!globalStore.__roohDispatchOrders) {
    const list = await readSetting<DispatchOrderRecord[]>(ORDERS_KEY);
    const map = new Map<string, DispatchOrderRecord>();
    if (Array.isArray(list)) {
      list.forEach((rec) => {
        if (rec?.orderId) map.set(rec.orderId.toUpperCase(), rec);
      });
    }
    globalStore.__roohDispatchOrders = map;
  }
  return globalStore.__roohDispatchOrders;
}

export async function getAllDispatchOrders(): Promise<DispatchOrderRecord[]> {
  const map = await getDispatchMap();
  return Array.from(map.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export async function getDispatchOrder(orderId: string): Promise<DispatchOrderRecord | null> {
  const map = await getDispatchMap();
  return map.get((orderId || "").trim().toUpperCase()) || null;
}

export async function saveDispatchOrder(
  record: DispatchOrderRecord
): Promise<DispatchOrderRecord> {
  const map = await getDispatchMap();
  map.set(record.orderId.toUpperCase(), record);
  await writeSetting(ORDERS_KEY, Array.from(map.values()));
  return record;
}
