import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import { callWhatsAppWorker, resolveWorkerConfig } from "@/lib/whatsapp-worker";

interface DropshipDispatchItem {
  name: string;
  quantity: number;
  size?: string;
  color?: string;
  supplier_name?: string;
  supplier_whatsapp?: string;
  supplier_sku?: string;
  supplier_cost?: number;
  dropship_provider?: string;
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "").trim();
    const customerName = String(body.customerName || "Customer").trim();
    const customerPhone = String(body.customerPhone || "")
      .replace(/[^\d]/g, "")
      .slice(-10);
    const shippingAddress = String(body.shippingAddress || "").trim();
    const orderNotes = String(body.orderNotes || "").trim();
    const items: DropshipDispatchItem[] = Array.isArray(body.items) ? body.items : [];

    if (!orderId || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "orderId and dropship items are required." },
        { status: 400 }
      );
    }

    // 1. Optional external supplier API push (Qikink / Printrove / Custom Partner)
    const externalUrl = process.env.DROPSHIP_SUPPLIER_API_URL?.trim();
    const externalKey = process.env.DROPSHIP_SUPPLIER_API_KEY?.trim();
    let apiDispatched = false;

    if (externalUrl && externalKey) {
      try {
        const res = await fetch(externalUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${externalKey}`,
          },
          body: JSON.stringify({
            external_order_id: orderId,
            brand_name: "ROOH VASTR",
            blind_shipping: true,
            recipient: {
              name: customerName,
              phone: customerPhone,
              address: shippingAddress,
            },
            items: items.map((i) => ({
              sku: i.supplier_sku || i.name,
              name: i.name,
              quantity: i.quantity,
              size: i.size,
              color: i.color,
            })),
            notes: orderNotes,
          }),
          signal: AbortSignal.timeout(8000),
        });
        apiDispatched = res.ok;
      } catch {
        apiDispatched = false;
      }
    }

    // 2. Send blind dispatch slip to every vendor WhatsApp number
    const byVendor = new Map<string, DropshipDispatchItem[]>();
    for (const item of items) {
      const cleanVendor = String(item.supplier_whatsapp || "")
        .replace(/[^\d]/g, "")
        .slice(-10);
      if (cleanVendor.length === 10) {
        const list = byVendor.get(cleanVendor) || [];
        list.push(item);
        byVendor.set(cleanVendor, list);
      }
    }

    const workerConfig = resolveWorkerConfig(req);
    let whatsappVendorsSent = 0;

    if (workerConfig.isConfigured && byVendor.size > 0) {
      for (const [vendorPhone, vendorItems] of byVendor.entries()) {
        const itemLines = vendorItems
          .map(
            (it, idx) =>
              `${idx + 1}. *${it.name}*${it.supplier_sku ? ` (SKU: ${it.supplier_sku})` : ""} x${it.quantity}${
                it.size ? ` • Size: ${it.size}` : ""
              }${it.color ? ` • Color: ${it.color}` : ""}`
          )
          .join("\n");

        const blindSlip = [
          `📦 *ROOH VASTR — BLIND DROPSHIP DISPATCH*`,
          `Order Ref: *${orderId}*`,
          `*(Please ship under ROOH VASTR brand label — DO NOT include invoice/price)*`,
          ``,
          `*Items to Pack:*`,
          itemLines,
          ``,
          `*Ship To Customer:*`,
          `${customerName} (+91 ${customerPhone})`,
          `${shippingAddress}`,
          orderNotes ? `Custom Note: _${orderNotes}_` : null,
          ``,
          `Please reply with Courier Name & Tracking ID once dispatched.`,
        ]
          .filter((l) => l !== null)
          .join("\n");

        const sendRes = await callWhatsAppWorker(workerConfig, "/send", {
          method: "POST",
          body: JSON.stringify({
            phone: vendorPhone,
            message: blindSlip,
            defaultCountryCode: "91",
            simulateTyping: false,
          }),
        });
        if (sendRes.ok) whatsappVendorsSent += 1;
      }
    }

    return NextResponse.json({
      success: true,
      apiDispatched,
      whatsappVendorsSent,
      vendorCount: byVendor.size,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to dispatch dropship order." },
      { status: 500 }
    );
  }
}
