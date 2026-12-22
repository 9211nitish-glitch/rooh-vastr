import { NextRequest, NextResponse } from "next/server";
import { getServerDeliveryRules } from "@/lib/shipping/rules-store";
import { callWhatsAppWorker, resolveWorkerConfig } from "@/lib/whatsapp-worker";

interface OrderItemInput {
  name: string;
  quantity: number;
  size?: string;
  color?: string;
  price?: number;
  item_total?: number;
  product_type?: string;
  supplier_name?: string;
  supplier_whatsapp?: string;
  supplier_sku?: string;
  supplier_cost?: number;
}

const globalForNotified = globalThis as typeof globalThis & {
  __roohOrderWaNotified?: Set<string>;
  __roohOrderWaRate?: Map<string, { count: number; resetAt: number }>;
};

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 10;
  if (!globalForNotified.__roohOrderWaRate) {
    globalForNotified.__roohOrderWaRate = new Map();
  }
  const entry = globalForNotified.__roohOrderWaRate.get(ip);
  if (!entry || now > entry.resetAt) {
    globalForNotified.__roohOrderWaRate.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
}

function getNotifiedSet(): Set<string> {
  if (!globalForNotified.__roohOrderWaNotified) {
    globalForNotified.__roohOrderWaNotified = new Set<string>();
  }
  if (globalForNotified.__roohOrderWaNotified.size > 500) {
    globalForNotified.__roohOrderWaNotified.clear();
  }
  return globalForNotified.__roohOrderWaNotified;
}

function normalizeTenDigitPhone(raw: string): string {
  return String(raw || "")
    .replace(/[^\d]/g, "")
    .slice(-10);
}

export async function POST(req: NextRequest) {
  try {
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { success: false, error: "Too many notification requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "").trim();
    const customerName = String(body.customerName || "Valued Customer").trim().slice(0, 80);
    const customerPhone = normalizeTenDigitPhone(String(body.customerPhone || ""));
    const shippingAddress = String(body.shippingAddress || "").trim().slice(0, 300);
    const distanceKm = Number(body.distanceKm || 0);
    const deliveryMode = String(body.deliveryMode || "standard_courier");
    const deliveryFee = Number(body.deliveryFee || 0);
    const bundleDiscount = Number(body.bundleDiscount || 0);
    const grandTotal = Number(body.grandTotal || 0);
    const paymentMethod = String(body.paymentMethod || "cod").toUpperCase();
    const paymentStatus = String(body.paymentStatus || "pending").toUpperCase();
    const orderNotes = String(body.orderNotes || "").trim().slice(0, 250);
    const items: OrderItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (!/^[A-Za-z0-9_-]{3,40}$/.test(orderId) || customerPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: "Valid orderId and 10-digit customerPhone are required." },
        { status: 400 }
      );
    }

    const rules = await getServerDeliveryRules();
    const adminNumber = normalizeTenDigitPhone(
      rules.adminWhatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "9654861504"
    );

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
      req.nextUrl.origin ||
      "https://roohvastr.vercel.app";

    const trackUrl = `${origin}/track-order?orderId=${encodeURIComponent(orderId)}`;
    const customerReplyText = encodeURIComponent(
      `Hi Rooh Vastr Studio! I placed order *${orderId}* (₹${grandTotal}). Looking forward to updates.`
    );
    const adminChatUrl = `https://wa.me/91${adminNumber}?text=${customerReplyText}`;

    const notifiedSet = getNotifiedSet();
    if (notifiedSet.has(orderId.toUpperCase())) {
      return NextResponse.json({
        success: true,
        alreadyNotified: true,
        adminWhatsappNumber: adminNumber,
        adminChatUrl,
      });
    }

    const itemsLines =
      items.length > 0
        ? items
            .map(
              (i, idx) =>
                `${idx + 1}. ${i.name} x${i.quantity}${i.size ? ` (${i.size})` : ""}${
                  i.color ? ` [${i.color}]` : ""
                } — ₹${i.item_total ?? (i.price || 0) * i.quantity}`
            )
            .join("\n")
        : "Personalized Rooh Vastr Order";

    const deliverySummary =
      deliveryFee === 0
        ? `FREE Delivery (${distanceKm > 0 ? `${distanceKm} km from Hub` : "Eligible"})`
        : `₹${deliveryFee} (${
            deliveryMode === "porter_hyperlocal" ? "Porter Express" : "Standard Courier"
          }${distanceKm > 0 ? ` • ${distanceKm} km` : ""})`;

    const supplierCostTotal = items.reduce(
      (sum, it) =>
        sum +
        (it.product_type === "dropship" && typeof it.supplier_cost === "number"
          ? it.supplier_cost * Math.max(1, it.quantity || 1)
          : 0),
      0
    );
    const hasDropship = items.some((it) => it.product_type === "dropship");
    const estimatedProfit =
      hasDropship && supplierCostTotal > 0
        ? Math.max(0, grandTotal - deliveryFee - supplierCostTotal)
        : null;

    const adminMessage = [
      `🛍️ *NEW ROOH VASTR ORDER!*${hasDropship ? " *(HYBRID/DROPSHIP)*" : ""}`,
      `Order ID: *${orderId}*`,
      `Customer: *${customerName}* (+91 ${customerPhone})`,
      `Chat Customer: https://wa.me/91${customerPhone}`,
      ``,
      `*Items:*`,
      itemsLines,
      ``,
      bundleDiscount > 0 ? `Bundle Savings: -₹${bundleDiscount}` : null,
      `Delivery: ${deliverySummary}`,
      `Total Payable: *₹${grandTotal}*`,
      estimatedProfit !== null
        ? `Supplier Cost: ₹${supplierCostTotal} • Est. Profit: *₹${estimatedProfit}*`
        : null,
      `Payment: ${paymentMethod} (${paymentStatus})`,
      `Address: ${shippingAddress}`,
      orderNotes ? `Note: _${orderNotes}_` : null,
    ]
      .filter((line) => line !== null)
      .join("\n");

    const customerMessage = [
      `Namaste *${customerName}*! 🙏`,
      `Thank you for shopping with *ROOH VASTR*. Your order *${orderId}* is confirmed!`,
      ``,
      `*Order Summary:*`,
      itemsLines,
      ``,
      `Delivery: ${deliverySummary}`,
      `Total: *₹${grandTotal}* (${paymentMethod})`,
      ``,
      `📍 Track Live Status: ${trackUrl}`,
      `💬 Need help or want to customize? Chat directly with our Studio Admin here:`,
      adminChatUrl,
    ].join("\n");

    const workerConfig = resolveWorkerConfig(req);
    let adminNotified = false;
    let customerNotified = false;
    let vendorNotifiedCount = 0;
    let workerOnline = false;

    if (workerConfig.isConfigured) {
      const [adminRes, custRes] = await Promise.all([
        callWhatsAppWorker(workerConfig, "/send", {
          method: "POST",
          body: JSON.stringify({
            phone: adminNumber,
            message: adminMessage,
            defaultCountryCode: "91",
            simulateTyping: false,
          }),
        }),
        callWhatsAppWorker(workerConfig, "/send", {
          method: "POST",
          body: JSON.stringify({
            phone: customerPhone,
            message: customerMessage,
            defaultCountryCode: "91",
            simulateTyping: false,
          }),
        }),
      ]);

      adminNotified = adminRes.ok;
      customerNotified = custRes.ok;
      workerOnline = adminRes.workerOnline || custRes.workerOnline;

      // Blind-shipping WhatsApp dispatch slips for Dropship Vendors
      const vendorMap = new Map<string, OrderItemInput[]>();
      for (const it of items) {
        if (it.product_type === "dropship" && it.supplier_whatsapp) {
          const vendorPhone = normalizeTenDigitPhone(it.supplier_whatsapp);
          if (vendorPhone.length === 10) {
            const list = vendorMap.get(vendorPhone) || [];
            list.push(it);
            vendorMap.set(vendorPhone, list);
          }
        }
      }

      for (const [vendorPhone, vItems] of vendorMap.entries()) {
        const vLines = vItems
          .map(
            (vi, idx) =>
              `${idx + 1}. *${vi.name}*${vi.supplier_sku ? ` (SKU: ${vi.supplier_sku})` : ""} x${vi.quantity}${
                vi.size ? ` • Size: ${vi.size}` : ""
              }${vi.color ? ` • Color: ${vi.color}` : ""}`
          )
          .join("\n");

        const vendorMessage = [
          `📦 *ROOH VASTR — BLIND DROPSHIP ORDER*`,
          `Order Ref: *${orderId}*`,
          `_(Ship under ROOH VASTR label — do not include selling price invoice)_`,
          ``,
          `*Items:*`,
          vLines,
          ``,
          `*Customer Delivery Address:*`,
          `${customerName} (+91 ${customerPhone})`,
          `${shippingAddress}`,
          orderNotes ? `Note: _${orderNotes}_` : null,
          ``,
          `Please reply with Tracking ID once shipped.`,
        ]
          .filter((l) => l !== null)
          .join("\n");

        const vRes = await callWhatsAppWorker(workerConfig, "/send", {
          method: "POST",
          body: JSON.stringify({
            phone: vendorPhone,
            message: vendorMessage,
            defaultCountryCode: "91",
            simulateTyping: false,
          }),
        });
        if (vRes.ok) vendorNotifiedCount += 1;
      }
    }

    if (adminNotified || customerNotified || vendorNotifiedCount > 0) {
      notifiedSet.add(orderId.toUpperCase());
    }

    return NextResponse.json({
      success: true,
      workerOnline,
      adminNotified,
      customerNotified,
      vendorNotifiedCount,
      adminWhatsappNumber: adminNumber,
      adminChatUrl,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to dispatch WhatsApp order notifications." },
      { status: 500 }
    );
  }
}
