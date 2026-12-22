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
  lastLocationAt: string;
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

async function writeSetting(key: string, value: unknown): Promise<void> {
  if (!supabaseServer) return;
  try {
    await supabaseServer.from("store_settings").upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
  } catch {
    // non-blocking
  }
}

export async function getDeliveryPartners(): Promise<DeliveryPartner[]> {
  if (supabaseServer) {
    try {
      const { data, error } = await supabaseServer
        .from("delivery_partners")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        if (data.length === 0) {
          // Seed initial partner cleanly once in fresh Supabase DB
          await saveDeliveryPartners([...DEFAULT_PARTNERS]);
          return [...DEFAULT_PARTNERS];
        }
        const mapped: DeliveryPartner[] = data.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          phone: row.phone,
          vehicleType: row.vehicle_type || "2-Wheeler Bike",
          vehicleNumber: row.vehicle_number || "DL 01 EV 0001",
          pinCodeAccess: row.pin_code_access || "",
          status: row.status || "active",
          isOnline: Boolean(row.is_online),
          lat: Number(row.lat ?? STUDIO_ORIGIN.lat),
          lng: Number(row.lng ?? STUDIO_ORIGIN.lng),
          lastLocationAt: row.last_location_at || new Date().toISOString(),
          createdAt: row.created_at || new Date().toISOString(),
        }));
        globalStore.__roohDeliveryPartners = mapped;
        return mapped;
      }
    } catch {
      // Fallback to memory below
    }
  }
  if (!globalStore.__roohDeliveryPartners) {
    globalStore.__roohDeliveryPartners = [...DEFAULT_PARTNERS];
  }
  return globalStore.__roohDeliveryPartners;
}

export async function saveDeliveryPartners(partners: DeliveryPartner[]): Promise<DeliveryPartner[]> {
  globalStore.__roohDeliveryPartners = partners;
  if (supabaseServer && partners.length > 0) {
    try {
      await supabaseServer.from("delivery_partners").upsert(
        partners.map((p) => ({
          id: p.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          vehicle_type: p.vehicleType,
          vehicle_number: p.vehicleNumber,
          pin_code_access: p.pinCodeAccess,
          status: p.status,
          is_online: p.isOnline,
          lat: p.lat,
          lng: p.lng,
          last_location_at: p.lastLocationAt,
          created_at: p.createdAt,
        })),
        { onConflict: "id" }
      );
    } catch {
      // non-blocking
    }
  }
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
      pinCodeAccess: input.pinCodeAccess ?? list[existingIdx].pinCodeAccess,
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
  globalStore.__roohDeliveryPartners = filtered;
  if (supabaseServer) {
    try {
      await supabaseServer.from("delivery_partners").delete().eq("id", id);
    } catch {
      // non-blocking
    }
  }
  await writeSetting(PARTNERS_KEY, filtered);
  return filtered;
}

function mapDispatchRow(row: Record<string, unknown>): DispatchOrderRecord {
  return {
    orderId: String(row.order_id),
    customerName: String(row.customer_name || "Valued Customer"),
    customerPhone: String(row.customer_phone || ""),
    shippingAddress: String(row.shipping_address || ""),
    pincode: row.pincode ? String(row.pincode) : undefined,
    itemsSummary: String(row.items_summary || "Rooh Vastr Order"),
    grandTotal: Number(row.grand_total || 0),
    paymentMethod: String(row.payment_method || "prepaid"),
    paymentStatus: String(row.payment_status || "paid"),
    dispatchMode: (row.dispatch_mode as DispatchOrderRecord["dispatchMode"]) || "partner",
    readyToDeliver: Boolean(row.ready_to_deliver),
    assignedPartnerId: row.assigned_partner_id ? String(row.assigned_partner_id) : undefined,
    assignedPartnerName: row.assigned_partner_name ? String(row.assigned_partner_name) : undefined,
    assignedPartnerPhone: row.assigned_partner_phone ? String(row.assigned_partner_phone) : undefined,
    assignedPartnerEmail: row.assigned_partner_email ? String(row.assigned_partner_email) : undefined,
    booking: row.booking as PorterBookingRecord,
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function getDispatchMap(): Map<string, DispatchOrderRecord> {
  if (!globalStore.__roohDispatchOrders) {
    globalStore.__roohDispatchOrders = new Map();
  }
  return globalStore.__roohDispatchOrders;
}

export async function getAllDispatchOrders(): Promise<DispatchOrderRecord[]> {
  if (supabaseServer) {
    try {
      const { data, error } = await supabaseServer
        .from("dispatch_orders")
        .select("*")
        .order("updated_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        const list = data.map((r) => mapDispatchRow(r as Record<string, unknown>));
        const map = getDispatchMap();
        list.forEach((rec) => map.set(rec.orderId.toUpperCase(), rec));
        return list;
      }
    } catch {
      // Fallback to memory below
    }
  }
  return Array.from(getDispatchMap().values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export async function getDispatchOrder(orderId: string): Promise<DispatchOrderRecord | null> {
  const key = (orderId || "").trim().toUpperCase();
  if (!key) return null;
  if (supabaseServer) {
    try {
      const { data, error } = await supabaseServer
        .from("dispatch_orders")
        .select("*")
        .ilike("order_id", key)
        .maybeSingle();
      if (!error && data) {
        const mapped = mapDispatchRow(data as Record<string, unknown>);
        getDispatchMap().set(key, mapped);
        return mapped;
      }
    } catch {
      // Fallback to memory below
    }
  }
  return getDispatchMap().get(key) || null;
}

export async function saveDispatchOrder(record: DispatchOrderRecord): Promise<DispatchOrderRecord> {
  const map = getDispatchMap();
  const normalized: DispatchOrderRecord = {
    ...record,
    updatedAt: new Date().toISOString(),
  };
  map.set(record.orderId.toUpperCase(), normalized);

  if (supabaseServer) {
    try {
      await supabaseServer.from("dispatch_orders").upsert(
        {
          order_id: normalized.orderId,
          customer_name: normalized.customerName,
          customer_phone: normalized.customerPhone,
          shipping_address: normalized.shippingAddress,
          pincode: normalized.pincode || null,
          items_summary: normalized.itemsSummary,
          grand_total: normalized.grandTotal,
          payment_method: normalized.paymentMethod,
          payment_status: normalized.paymentStatus,
          dispatch_mode: normalized.dispatchMode,
          ready_to_deliver: normalized.readyToDeliver,
          assigned_partner_id: normalized.assignedPartnerId || null,
          assigned_partner_name: normalized.assignedPartnerName || null,
          assigned_partner_phone: normalized.assignedPartnerPhone || null,
          assigned_partner_email: normalized.assignedPartnerEmail || null,
          booking: normalized.booking,
          updated_at: normalized.updatedAt,
        },
        { onConflict: "order_id" }
      );
    } catch {
      // non-blocking
    }
  }

  await writeSetting(ORDERS_KEY, Array.from(map.values()).slice(0, 100));
  return normalized;
}
