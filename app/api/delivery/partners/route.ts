import { NextRequest, NextResponse } from "next/server";
import {
  DeliveryPartner,
  getDeliveryPartners,
  upsertDeliveryPartner,
  removeDeliveryPartner,
} from "@/lib/delivery/partners-store";

function sanitizePartner(p: DeliveryPartner): Omit<DeliveryPartner, "pinCodeAccess"> {
  const { pinCodeAccess: _hiddenPin, ...rest } = p;
  void _hiddenPin;
  return rest;
}

export async function GET(req: NextRequest) {
  try {
    const partners = await getDeliveryPartners();
    const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const phone = (req.nextUrl.searchParams.get("phone") || "").replace(/[^\d]/g, "").slice(-10);

    if (email || phone) {
      const found = partners.find(
        (p) =>
          (email && p.email.toLowerCase() === email) ||
          (phone && p.phone === phone)
      );
      return NextResponse.json({
        success: true,
        partner: found ? sanitizePartner(found) : null,
        partners: partners.map(sanitizePartner),
      });
    }

    return NextResponse.json({ success: true, partners: partners.map(sanitizePartner) });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load partners" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Server-side Rider PIN verification (never exposes pinCodeAccess to browser)
    if (body.action === "login") {
      const rawId = String(body.identifier || "").trim();
      const rawPin = String(body.pin || "").trim();
      if (!rawId || !rawPin) {
        return NextResponse.json(
          { success: false, error: "Gmail/Mobile and Rider PIN are required." },
          { status: 400 }
        );
      }

      const partners = await getDeliveryPartners();
      const isEmail = rawId.includes("@");
      const cleanEmail = rawId.toLowerCase();
      const cleanPhone = rawId.replace(/[^\d]/g, "").slice(-10);
      const found = partners.find(
        (p) =>
          (isEmail && p.email.toLowerCase() === cleanEmail) ||
          (!isEmail && p.phone === cleanPhone)
      );

      if (!found) {
        return NextResponse.json(
          {
            success: false,
            error: "Partner account nahi mila. 'New Partner Join' tab se register karein.",
          },
          { status: 404 }
        );
      }
      if (found.status === "suspended") {
        return NextResponse.json(
          { success: false, error: "Aapka Delivery Partner account Admin dwara hold par hai." },
          { status: 403 }
        );
      }
      if (found.pinCodeAccess && rawPin !== found.pinCodeAccess) {
        return NextResponse.json(
          { success: false, error: "Galat Rider PIN. Apna PIN dobara check karein." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        partner: sanitizePartner(found),
      });
    }

    const name = String(body.name || "").trim();
    if (!name && !body.id && !body.email && !body.phone) {
      return NextResponse.json(
        { success: false, error: "Partner name, email, or phone is required." },
        { status: 400 }
      );
    }

    const partner = await upsertDeliveryPartner({
      id: body.id ? String(body.id) : undefined,
      name: name || (body.email ? String(body.email).split("@")[0] : "Delivery Partner"),
      email: body.email ? String(body.email) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
      vehicleType: body.vehicleType ? String(body.vehicleType) : undefined,
      vehicleNumber: body.vehicleNumber ? String(body.vehicleNumber) : undefined,
      pinCodeAccess: body.pinCodeAccess ? String(body.pinCodeAccess) : undefined,
      status:
        body.status === "pending" || body.status === "suspended" || body.status === "active"
          ? body.status
          : undefined,
      isOnline: typeof body.isOnline === "boolean" ? body.isOnline : undefined,
      lat: typeof body.lat === "number" ? body.lat : undefined,
      lng: typeof body.lng === "number" ? body.lng : undefined,
    });

    const partners = await getDeliveryPartners();
    return NextResponse.json({
      success: true,
      partner: sanitizePartner(partner),
      partners: partners.map(sanitizePartner),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to save partner" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ success: false, error: "Partner id is required." }, { status: 400 });
    }
    const partners = await removeDeliveryPartner(id);
    return NextResponse.json({ success: true, partners: partners.map(sanitizePartner) });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to delete partner" },
      { status: 500 }
    );
  }
}
