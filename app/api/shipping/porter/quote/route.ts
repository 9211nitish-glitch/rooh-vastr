import { NextRequest, NextResponse } from "next/server";
import {
  buildEstimatedNcrQuote,
  PorterQuoteResult,
} from "@/lib/shipping/porter";
import { getServerDeliveryRules } from "@/lib/shipping/rules-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pincode = String(body.pincode || "").trim();
    const subtotal = Number(body.subtotal || 0);
    const city = String(body.city || "").trim();

    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 6-digit PIN code." },
        { status: 400 }
      );
    }

    const rules = await getServerDeliveryRules();
    const estimated = buildEstimatedNcrQuote(pincode, subtotal, city, rules);

    const apiKey = process.env.PORTER_API_KEY?.trim();
    const baseUrl = (process.env.PORTER_BASE_URL || "https://pfe-apigw.porter.in").replace(/\/+$/, "");

    if (estimated.isDelhiNcr && apiKey) {
      try {
        const res = await fetch(`${baseUrl}/v1/get_quote`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-KEY": apiKey,
          },
          body: JSON.stringify({
            pickup_details: {
              lat: rules.pickupLat,
              lng: rules.pickupLng,
            },
            drop_details: {
              lat: estimated.dropPoint.lat,
              lng: estimated.dropPoint.lng,
            },
            customer: {
              name: "Rooh Vastr Customer",
              mobile: {
                country_code: "+91",
                number:
                  (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || rules.adminWhatsappNumber || "9654861504").slice(-10),
              },
            },
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const twoWheeler = Array.isArray(data.vehicles)
            ? data.vehicles.find((v: { type?: string }) =>
                String(v.type || "").toLowerCase().includes("2") ||
                String(v.type || "").toLowerCase().includes("bike")
              ) || data.vehicles[0]
            : null;

          const minorAmount = Number(twoWheeler?.fare?.minor_amount || 0);
          const liveFare = minorAmount > 0 ? Math.round(minorAmount / 100) : estimated.fareInr;
          const liveEtaMins = Number(twoWheeler?.eta?.value || estimated.etaMins || 45);

          const liveQuote: PorterQuoteResult = {
            ...estimated,
            providerMode: "live_api",
            fareInr: estimated.withinFreeRadius && subtotal >= rules.minOrderForFreeInr ? 0 : liveFare,
            etaMins: liveEtaMins,
            etaLabel: `${liveEtaMins}–${liveEtaMins + 15} mins (Live Porter API)`,
            vehicleType: twoWheeler?.type || estimated.vehicleType,
            note: "Live hyperlocal fare fetched directly from Porter API.",
          };

          return NextResponse.json({ success: true, quote: liveQuote });
        }
      } catch (err) {
        console.warn("[Porter Quote] Live API failed, falling back to NCR estimate:", err);
      }
    }

    return NextResponse.json({ success: true, quote: estimated });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid quote request." },
      { status: 400 }
    );
  }
}
