"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Truck,
  CheckCircle2,
  MessageCircle,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  MapPin,
  Clock,
} from "lucide-react";
import PorterLiveMap from "@/components/tracking/PorterLiveMap";
import {
  GeoPoint,
  PorterBookingRecord,
  PorterQuoteResult,
  STUDIO_ORIGIN,
  getDeliveryRuleConfig,
  getPorterStatusMeta,
  haversineKm,
  interpolateRiderPoint,
  isDelhiNcrPincode,
  resolveNcrDropPoint,
} from "@/lib/shipping/porter";

interface StoredOrder {
  id: string;
  customer_name?: string;
  customer_phone?: string;
  shipping_address?: string;
  pincode?: string;
  status?: string;
  courier_name?: string;
  tracking_id?: string;
  delivery_mode?: string;
  dispatch_mode?: "self" | "partner" | "porter" | null;
  ready_to_deliver?: boolean;
  assigned_partner_id?: string;
  assigned_partner_name?: string;
  assigned_partner_phone?: string;
  placed_at?: string;
  items?: Array<{ name: string; quantity?: number }>;
  porter_quote?: PorterQuoteResult | null;
  porter_booking?: PorterBookingRecord | null;
}

interface TrackedOrderView {
  id: string;
  type: "order" | "custom_order";
  customer_name?: string;
  product_name?: string;
  shipping_address?: string;
  placed_at: string;
  status: string;
  carrier?: string;
  tracking_number?: string;
  estimated_delivery: string;
  current_step: number;
  ready_to_deliver?: boolean;
  dispatch_mode?: "self" | "partner" | "porter" | null;
  assigned_partner_name?: string;
  assigned_partner_phone?: string;
  porter_booking?: PorterBookingRecord | null;
}

function deriveOrderStep(order: StoredOrder): { step: number; statusLabel: string } {
  if (order.porter_booking) {
    const meta = getPorterStatusMeta(order.porter_booking.status);
    return { step: meta.step, statusLabel: meta.label };
  }
  switch (order.status) {
    case "processing":
      return { step: 2, statusLabel: "Packed & Quality Inspection Complete" };
    case "shipped":
      return { step: 3, statusLabel: "Out for Delivery / On The Way" };
    case "delivered":
      return { step: 4, statusLabel: "Delivered Successfully" };
    default:
      return { step: 1, statusLabel: "Order Confirmed at Studio" };
  }
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("orderId") || searchParams.get("awb") || "";

  const [query, setQuery] = useState(initialQuery);
  const [trackedResult, setTrackedResult] = useState<TrackedOrderView | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isRefreshingMap, setIsRefreshingMap] = useState(false);

  const runLookup = useCallback(async (rawInput: string) => {
    const q = rawInput.trim().toUpperCase();
    if (!q) return;
    setHasSearched(true);

    // 1. Check live Porter tracking endpoint first
    let serverBooking: PorterBookingRecord | null = null;
    try {
      const res = await fetch(`/api/shipping/porter/status?orderId=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.found && data.booking) {
          serverBooking = data.booking;
        }
      }
    } catch {
      // Fall back cleanly to localStorage
    }

    // 2. Check localStorage orders
    try {
      const orders: StoredOrder[] = JSON.parse(localStorage.getItem("rooh_orders") || "[]");
      const foundOrder = orders.find(
        (o) =>
          o.id.toUpperCase() === q ||
          (o.customer_phone && o.customer_phone.toUpperCase().includes(q)) ||
          (o.tracking_id && o.tracking_id.toUpperCase() === q)
      );

      if (foundOrder) {
        const isDispatched =
          Boolean(serverBooking) ||
          foundOrder.ready_to_deliver === true ||
          foundOrder.status === "shipped" ||
          foundOrder.status === "delivered";

        const activeBooking = isDispatched
          ? serverBooking || foundOrder.porter_booking || null
          : null;
        const mergedOrder: StoredOrder = { ...foundOrder, porter_booking: activeBooking };
        const derived = deriveOrderStep(mergedOrder);
        const itemCount = foundOrder.items?.length || 0;
        const pinMatch = (foundOrder.shipping_address || "").match(/\b(\d{6})\b/);
        const pin = foundOrder.pincode || pinMatch?.[1] || "";

        // Use exact Checkout quote pickupPoint & dropPoint whenever available so location never drifts
        let resolvedBooking = activeBooking;
        const rule = getDeliveryRuleConfig();
        const originPoint: GeoPoint = foundOrder.porter_quote?.pickupPoint || {
          lat: rule.pickupLat || STUDIO_ORIGIN.lat,
          lng: rule.pickupLng || STUDIO_ORIGIN.lng,
          label: rule.pickupLabel || STUDIO_ORIGIN.label,
          pincode: rule.pickupPincode || STUDIO_ORIGIN.pincode,
        };
        const dropPoint: GeoPoint | null =
          foundOrder.porter_quote?.dropPoint ||
          (pin
            ? {
                ...resolveNcrDropPoint(pin),
                label: foundOrder.shipping_address || resolveNcrDropPoint(pin).label,
                pincode: pin,
              }
            : null);

        // Gate Live Map: only show once Admin marks Ready to Deliver / Dispatched
        if (
          isDispatched &&
          !resolvedBooking &&
          dropPoint &&
          (foundOrder.delivery_mode === "porter_hyperlocal" ||
            foundOrder.dispatch_mode === "self" ||
            foundOrder.dispatch_mode === "partner" ||
            foundOrder.dispatch_mode === "porter" ||
            foundOrder.courier_name?.toLowerCase().includes("porter") ||
            Boolean(foundOrder.porter_quote) ||
            isDelhiNcrPincode(pin))
        ) {
          const progress =
            foundOrder.status === "delivered"
              ? 100
              : foundOrder.status === "shipped"
              ? 62
              : 24;
          const distKm =
            foundOrder.porter_quote?.distanceKm && foundOrder.porter_quote.distanceKm > 0
              ? foundOrder.porter_quote.distanceKm
              : haversineKm(originPoint, dropPoint);
          const carrierLabel =
            foundOrder.dispatch_mode === "self"
              ? "Rooh Vastr Self Delivery (Studio Direct)"
              : foundOrder.dispatch_mode === "partner"
              ? `Delivery Partner (${foundOrder.assigned_partner_name || "Assigned Rider"})`
              : foundOrder.courier_name || "Porter Hyperlocal (2-Wheeler)";

          resolvedBooking = {
            orderId: foundOrder.id,
            porterOrderId: foundOrder.tracking_id || `RV-TRK-${foundOrder.id.slice(-4)}`,
            trackingId: foundOrder.tracking_id || `RV-TRK-${foundOrder.id.slice(-4)}`,
            providerMode: "sandbox",
            carrierName: carrierLabel,
            vehicleType: "2-Wheeler Bike",
            status:
              foundOrder.status === "delivered"
                ? "delivered"
                : foundOrder.status === "shipped"
                ? "on_the_way"
                : "driver_assigned",
            statusLabel:
              foundOrder.status === "delivered"
                ? "Delivered Successfully"
                : foundOrder.status === "shipped"
                ? "Rider On The Way (Live Route)"
                : "Ready to Deliver — Rider Assigned",
            progressPercent: progress,
            fareInr: foundOrder.porter_quote?.fareInr ?? 65,
            distanceKm: distKm,
            etaMins:
              foundOrder.status === "delivered"
                ? 0
                : foundOrder.porter_quote?.etaMins ?? 22,
            pickupPoint: originPoint,
            dropPoint: {
              ...dropPoint,
              label: foundOrder.shipping_address || dropPoint.label,
            },
            riderPoint: interpolateRiderPoint(originPoint, dropPoint, progress),
            riderName:
              foundOrder.assigned_partner_name ||
              (foundOrder.dispatch_mode === "self" ? "Studio Admin Direct" : "Assigned Rider"),
            riderPhone: foundOrder.assigned_partner_phone || "+91 96548 61504",
            riderVehicle:
              foundOrder.dispatch_mode === "self" ? "Studio Express" : "DL 3S CR 4821",
            updatedAt: new Date().toISOString(),
            events: [
              {
                status:
                  foundOrder.status === "delivered"
                    ? "delivered"
                    : foundOrder.status === "shipped"
                    ? "on_the_way"
                    : "driver_assigned",
                label:
                  foundOrder.status === "delivered"
                    ? "Delivered at doorstep"
                    : foundOrder.status === "shipped"
                    ? "Rider picked up package & is en route"
                    : `Ready to Deliver — assigned to ${foundOrder.assigned_partner_name || carrierLabel}`,
                timestamp: new Date().toISOString(),
              },
            ],
          };
        }

        setTrackedResult({
          id: foundOrder.id,
          type: "order",
          customer_name: foundOrder.customer_name,
          product_name: `${foundOrder.items?.[0]?.name || "Rooh Vastr Order"}${
            itemCount > 1 ? ` (+${itemCount - 1} more)` : ""
          }`,
          shipping_address: foundOrder.shipping_address,
          placed_at: new Date(foundOrder.placed_at || Date.now()).toLocaleDateString("en-IN"),
          status: isDispatched
            ? resolvedBooking?.statusLabel || derived.statusLabel
            : "Order Confirmed — Preparing at Studio",
          carrier:
            resolvedBooking?.carrierName ||
            foundOrder.courier_name ||
            (isDispatched ? "Express Delivery" : "Pending Admin Ready-to-Deliver"),
          tracking_number:
            resolvedBooking?.porterOrderId ||
            foundOrder.tracking_id ||
            (isDispatched ? "Assigned" : "Activates on Ready to Deliver"),
          estimated_delivery: resolvedBooking
            ? resolvedBooking.status === "delivered"
              ? "Delivered Today"
              : `~${resolvedBooking.etaMins} mins (Live Route)`
            : isDispatched
            ? "Dispatch Active"
            : "Awaiting Studio Dispatch",
          current_step: isDispatched
            ? resolvedBooking
              ? getPorterStatusMeta(resolvedBooking.status).step
              : derived.step
            : derived.step,
          ready_to_deliver: isDispatched,
          dispatch_mode: foundOrder.dispatch_mode || null,
          assigned_partner_name: foundOrder.assigned_partner_name,
          assigned_partner_phone: foundOrder.assigned_partner_phone,
          porter_booking: isDispatched ? resolvedBooking : null,
        });
        return;
      }

      // Check custom POD orders
      const podOrders = JSON.parse(localStorage.getItem("rooh_custom_orders") || "[]");
      const foundPod = podOrders.find(
        (p: { id: string; customer_phone?: string }) =>
          p.id.toUpperCase() === q || (p.customer_phone && p.customer_phone.includes(q))
      );

      if (foundPod) {
        setTrackedResult({
          id: foundPod.id,
          type: "custom_order",
          customer_name: foundPod.customer_name || "Valued Patron",
          product_name: foundPod.product_name,
          placed_at: foundPod.date || "Today",
          status: "2D Mockup Preview in Preparation",
          carrier: "Express Direct Delivery",
          estimated_delivery: "Awaiting Mockup Approval",
          current_step: 1,
        });
        return;
      }
    } catch (err) {
      console.error(err);
    }

    if (serverBooking) {
      const meta = getPorterStatusMeta(serverBooking.status);
      setTrackedResult({
        id: serverBooking.orderId,
        type: "order",
        customer_name: serverBooking.dropPoint.label,
        product_name: "Rooh Vastr Hyperlocal Order",
        placed_at: new Date(serverBooking.updatedAt).toLocaleDateString("en-IN"),
        status: serverBooking.statusLabel,
        carrier: serverBooking.carrierName,
        tracking_number: serverBooking.porterOrderId,
        estimated_delivery:
          serverBooking.status === "delivered"
            ? "Delivered"
            : `~${serverBooking.etaMins} mins (Porter NCR)`,
        current_step: meta.step,
        porter_booking: serverBooking,
      });
      return;
    }

    // Demo fallback query
    if (q.startsWith("RV-ORD")) {
      const drop = resolveNcrDropPoint("110016", "New Delhi");
      const progress = 68;
      const demoBooking: PorterBookingRecord = {
        orderId: q,
        porterOrderId: `PRT-NCR-${q.slice(-4)}`,
        trackingId: `PRT-NCR-${q.slice(-4)}`,
        providerMode: "sandbox",
        carrierName: "Porter Hyperlocal (2-Wheeler)",
        vehicleType: "2-Wheeler Bike",
        status: "on_the_way",
        statusLabel: "Rider On The Way to You",
        progressPercent: progress,
        fareInr: 45,
        distanceKm: haversineKm(STUDIO_ORIGIN, drop),
        etaMins: 14,
        pickupPoint: STUDIO_ORIGIN,
        dropPoint: drop,
        riderPoint: interpolateRiderPoint(STUDIO_ORIGIN, drop, progress),
        riderName: "Rajesh Kumar",
        riderPhone: "+91 98110 44210",
        riderVehicle: "DL 3S CR 4821",
        updatedAt: new Date().toISOString(),
        events: [
          {
            status: "on_the_way",
            label: "Porter rider en route across South Delhi",
            timestamp: new Date().toISOString(),
          },
          {
            status: "order_picked_up",
            label: "Picked up from Rooh Vastr Studio Hub",
            timestamp: new Date(Date.now() - 600000).toISOString(),
          },
        ],
      };

      setTrackedResult({
        id: q,
        type: "order",
        customer_name: "Valued Patron",
        product_name: "Signature Rooh Vastr Apparel",
        placed_at: "Recent",
        status: demoBooking.statusLabel,
        carrier: demoBooking.carrierName,
        tracking_number: demoBooking.porterOrderId,
        estimated_delivery: "~14 mins (Porter NCR)",
        current_step: 3,
        porter_booking: demoBooking,
      });
    } else if (q.startsWith("RV-POD")) {
      setTrackedResult({
        id: q,
        type: "custom_order",
        customer_name: "Valued Patron",
        product_name: "Bespoke Custom Print Canvas",
        placed_at: "Recent",
        status: "Designer Reviewing Artwork",
        carrier: "Handcrafted Studio Dispatch",
        estimated_delivery: "Proof in 4 hours",
        current_step: 1,
      });
    } else {
      setTrackedResult(null);
    }
  }, []);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    void runLookup(query);
  };

  const handleRefreshLiveTracking = useCallback(async () => {
    if (!trackedResult?.id) return;
    setIsRefreshingMap(true);
    try {
      await runLookup(trackedResult.id);
    } finally {
      setIsRefreshingMap(false);
    }
  }, [trackedResult?.id, runLookup]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (initialQuery) {
        void runLookup(initialQuery);
        return;
      }
      // Auto-load the latest placed order from Order History if opened directly
      try {
        const stored: StoredOrder[] = JSON.parse(localStorage.getItem("rooh_orders") || "[]");
        if (Array.isArray(stored) && stored.length > 0 && stored[0]?.id) {
          setQuery(stored[0].id);
          void runLookup(stored[0].id);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(t);
  }, [initialQuery, runLookup]);

  // Auto-poll live Porter GPS every 8 seconds while active
  useEffect(() => {
    if (!trackedResult?.porter_booking || trackedResult.porter_booking.status === "delivered") {
      return;
    }
    const interval = setInterval(() => {
      void runLookup(trackedResult.id);
    }, 8000);
    return () => clearInterval(interval);
  }, [trackedResult?.id, trackedResult?.porter_booking, runLookup]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-10 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <div className="text-xs text-gray-500 flex items-center gap-2">
          <Link href="/" className="hover:text-[#6D1835]">Home</Link>
          <ChevronRight className="w-3 h-3 text-gray-400" />
          <span className="text-[#242124] font-medium">Track Order & Live Map</span>
        </div>

        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6D1835]/10 text-[#6D1835] text-xs font-semibold">
            <Truck className="w-3.5 h-3.5" /> Live Porter NCR Map &amp; Courier Tracking
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#242124]">
            Track Your Rooh Vastr Journey
          </h1>
          <p className="text-stone-500 text-xs sm:text-sm">
            Enter your Order Number (e.g., <code className="bg-stone-200 px-1 py-0.5 rounded text-stone-800">RV-ORD-948185</code>) or Phone Number to view live status and Delhi NCR Porter rider location.
          </p>
        </div>

        {/* Search Bar Form */}
        <div className="bg-white p-4 sm:p-6 rounded-3xl border border-stone-200/80 shadow-xs max-w-xl mx-auto">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Enter Order ID (e.g. RV-ORD-948185) or Phone"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-[#FAF7F2] border border-stone-300 rounded-2xl text-xs font-mono font-bold text-[#242124] focus:outline-none focus:ring-2 focus:ring-[#6D1835]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold rounded-2xl shadow-sm transition-all cursor-pointer"
            >
              Track Live
            </button>
          </form>
        </div>

        {/* Results Container */}
        {hasSearched && (
          <div>
            {trackedResult ? (
              <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/80 shadow-xs space-y-8">
                {/* Status Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-100 pb-6">
                  <div>
                    <span className="text-xs uppercase font-bold text-[#6D1835] tracking-widest">
                      {trackedResult.type === "custom_order" ? "Custom POD Request" : "Order Details & Live Status"}
                    </span>
                    <h2 className="font-serif text-2xl font-bold text-[#242124]">
                      {trackedResult.id}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1">
                      {trackedResult.product_name} · Ordered on {trackedResult.placed_at}
                    </p>
                    {trackedResult.shipping_address && (
                      <p className="text-[11px] text-stone-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#6D1835] shrink-0" />
                        <span>{trackedResult.shipping_address}</span>
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-stone-400 uppercase tracking-wide block">
                      Current Status / ETA
                    </span>
                    <span className="text-sm font-bold text-emerald-700 block">
                      {trackedResult.status}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      ETA: {trackedResult.estimated_delivery}
                    </span>
                  </div>
                </div>

                {/* Live Porter / Delivery Partner Map (Gated: only active after Ready-to-Deliver) */}
                {trackedResult.porter_booking ? (
                  <PorterLiveMap
                    booking={trackedResult.porter_booking}
                    onRefresh={handleRefreshLiveTracking}
                    isRefreshing={isRefreshingMap}
                  />
                ) : trackedResult.type === "order" ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-amber-950">
                          Live Route Map Activates When Order is Ready to Deliver
                        </p>
                        <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                          Your order is currently being packed &amp; inspected at Rooh Vastr Studio. As soon as Admin marks it <strong>Ready to Deliver</strong> (via Self Delivery, assigned Delivery Partner, or Porter), live street tracking will appear right here.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshLiveTracking}
                      disabled={isRefreshingMap}
                      className="shrink-0 px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      {isRefreshingMap ? "Checking..." : "Refresh Status"}
                    </button>
                  </div>
                ) : null}

                {/* Stepper Timeline */}
                <div className="py-2">
                  {trackedResult.type === "custom_order" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      {[
                        { step: 1, title: "Request Received", desc: "Studio team assigned" },
                        { step: 2, title: "2D Proof Prepared", desc: "Design sent for review" },
                        { step: 3, title: "Patron Approved", desc: "Ready for printing" },
                        { step: 4, title: "Printed & Shipped", desc: "Express delivery" },
                      ].map((s) => (
                        <div key={s.step} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                              trackedResult.current_step >= s.step
                                ? "bg-[#6D1835] text-white"
                                : "bg-stone-100 text-stone-400"
                            }`}
                          >
                            {trackedResult.current_step > s.step ? (
                              <CheckCircle2 className="w-5 h-5 text-white" />
                            ) : (
                              s.step
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#242124]">{s.title}</p>
                            <p className="text-[11px] text-stone-400">{s.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      {[
                        { step: 1, title: "Order Confirmed", desc: "Payment / order received" },
                        { step: 2, title: "Order Ready", desc: "Packed & rider assigned" },
                        { step: 3, title: "On The Way", desc: trackedResult.carrier || "Porter / Courier" },
                        { step: 4, title: "Delivered", desc: "Handed over safely" },
                      ].map((s) => (
                        <div key={s.step} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs ${
                              trackedResult.current_step >= s.step
                                ? "bg-[#6D1835] text-white"
                                : "bg-stone-100 text-stone-400"
                            }`}
                          >
                            {trackedResult.current_step >= 4 || trackedResult.current_step > s.step ? (
                              <CheckCircle2 className="w-5 h-5 text-white" />
                            ) : (
                              s.step
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#242124]">{s.title}</p>
                            <p className="text-[11px] text-stone-400">{s.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Courier / Support Info */}
                <div className="p-4 bg-stone-50 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
                  <div className="flex items-center gap-2 text-stone-600">
                    <ShieldCheck className="w-4 h-4 text-[#6D1835]" />
                    <span>
                      Courier / Tracking ID:{" "}
                      <strong className="font-mono">{trackedResult.tracking_number || "Pending dispatch"}</strong>
                    </span>
                  </div>

                  <a
                    href={`https://wa.me/919654861504?text=${encodeURIComponent(
                      `Hi Rooh Vastr Support! I am checking tracking for ${trackedResult.id}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-700 font-bold hover:underline"
                  >
                    <MessageCircle className="w-4 h-4" /> Chat with Concierge
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-8 text-center border border-stone-200/80 shadow-xs max-w-md mx-auto space-y-3">
                <HelpCircle className="w-10 h-10 text-stone-400 mx-auto" />
                <h3 className="font-serif text-lg font-bold text-[#242124]">
                  No Record Found
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  We couldn&apos;t find an active order matching &quot;{query}&quot;. Please verify your ID or reach out to our studio on WhatsApp for instant manual lookup.
                </p>
                <div className="pt-2">
                  <a
                    href="https://wa.me/919654861504"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp Support
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6D1835]" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
