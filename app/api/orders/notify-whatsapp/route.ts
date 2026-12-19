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
}

const globalForNotified = globalThis as typeof globalThis & {
  __roohOrderWaNotified?: Set<string>;
};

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
    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "").trim();
    const customerName = String(body.customerName || "Valued Customer").trim();
    const customerPhone = normalizeTenDigitPhone(String(body.customerPhone || ""));
    const shippingAddress = String(body.shippingAddress || "").trim();
    const distanceKm = Number(body.distanceKm || 0);
    const deliveryMode = String(body.deliveryMode || "standard_courier");
    const deliveryFee = Number(body.deliveryFee || 0);
    const bundleDiscount = Number(body.bundleDiscount || 0);
    const grandTotal = Number(body.grandTotal || 0);
    const paymentMethod = String(body.paymentMethod || "cod").toUpperCase();
    const paymentStatus = String(body.paymentStatus || "pending").toUpperCase();
    const orderNotes = String(body.orderNotes || "").trim();
    const items: OrderItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (!orderId || customerPhone.length < 10) {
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

    const adminMessage = [
      `🛍️ *NEW ROOH VASTR ORDER!*`,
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
    }

    if (adminNotified || customerNotified) {
      notifiedSet.add(orderId.toUpperCase());
    }

    return NextResponse.json({
      success: true,
      workerOnline,
      adminNotified,
      customerNotified,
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
