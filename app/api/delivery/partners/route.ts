import { NextRequest, NextResponse } from "next/server";
import {
  getDeliveryPartners,
  upsertDeliveryPartner,
  removeDeliveryPartner,
} from "@/lib/delivery/partners-store";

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
      return NextResponse.json({ success: true, partner: found || null, partners });
    }

    return NextResponse.json({ success: true, partners });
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
    return NextResponse.json({ success: true, partner, partners });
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
    return NextResponse.json({ success: true, partners });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to delete partner" },
      { status: 500 }
    );
  }
}
