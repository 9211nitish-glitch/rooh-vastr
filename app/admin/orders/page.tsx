"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  Printer,
  ChevronRight,
  Phone,
  MessageCircle,
  X,
  Bike,
  Navigation,
  UserCheck,
  LocateFixed,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import {
  isDelhiNcrPincode,
  PorterBookingRecord,
  PorterTrackingStatus,
  getPorterStatusMeta,
  interpolateRiderPoint,
  DEFAULT_DELIVERY_RULE,
  DeliveryRuleConfig,
  getDeliveryRuleConfig,
  saveDeliveryRuleConfig,
  resolveNcrDropPoint,
  STUDIO_ORIGIN,
  haversineKm,
  type PorterQuoteResult,
} from "@/lib/shipping/porter";
import type { DeliveryPartner } from "@/lib/delivery/partners-store";

interface OrderItem {
  name: string;
  quantity: number;
  size?: string;
  color?: string;
  price: number;
  item_total?: number;
  product_type?: string;
  supplier_name?: string;
  supplier_whatsapp?: string;
  supplier_sku?: string;
  supplier_cost?: number;
}

interface Order {
  id: string;
  customer_name: string;
  customer_email?: string;
  customer_phone: string;
  shipping_address: string;
  items: OrderItem[];
  subtotal?: number;
  shipping_fee?: number;
  actual_porter_fare?: number;
  store_absorbed_shipping?: number;
  is_dropship_order?: boolean;
  supplier_cost_total?: number;
  estimated_profit?: number;
  grand_total: number;
  payment_method: "phonepe" | "razorpay" | "cod";
  payment_status: "paid" | "pending_cod" | "pending_verification" | "refunded" | "failed";
  status: "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  placed_at: string;
  pincode?: string;
  delivery_mode?: "porter_hyperlocal" | "standard_courier";
  dispatch_mode?: "self" | "partner" | "porter" | null;
  ready_to_deliver?: boolean;
  future_courier_enabled?: boolean;
  assigned_partner_id?: string;
  assigned_partner_name?: string;
  assigned_partner_phone?: string;
  courier_name?: string;
  porter_quote?: PorterQuoteResult | null;
  tracking_id?: string;
  porter_booking?: PorterBookingRecord | null;
  order_notes?: string;
}

function extractPincode(order: { pincode?: string; shipping_address?: string }): string {
  if (order.pincode && /^\d{6}$/.test(order.pincode.trim())) {
    return order.pincode.trim();
  }
  const match = (order.shipping_address || "").match(/\b(\d{6})\b/);
  return match ? match[1] : "";
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [courierInput, setCourierInput] = useState("");
  const [trackingInput, setTrackingInput] = useState("");
  const [isBookingPorter, setIsBookingPorter] = useState(false);
  const [isSendingWa, setIsSendingWa] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [deliveryRule, setDeliveryRule] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_RULE);
  const [ruleSavedBanner, setRuleSavedBanner] = useState(false);
  const [isLocatingStudio, setIsLocatingStudio] = useState(false);
  const [testPin, setTestPin] = useState("110017");
  const [testAddress, setTestAddress] = useState("Malviya Nagar, New Delhi");
  const [testSubtotal, setTestSubtotal] = useState("799");
  const [testQuoteResult, setTestQuoteResult] = useState<PorterQuoteResult | null>(null);
  const [isTestingQuote, setIsTestingQuote] = useState(false);
  const [overrideDeliveryFee, setOverrideDeliveryFee] = useState("");
  const [partners, setPartners] = useState<DeliveryPartner[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [enableFutureCourier, setEnableFutureCourier] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [isSharingAdminGps, setIsSharingAdminGps] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDeliveryRule(getDeliveryRuleConfig());
      fetch("/api/delivery/partners")
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.partners)) {
            setPartners(d.partners);
            if (d.partners.length > 0) {
              setSelectedPartnerId((prev) => prev || d.partners[0].id);
            }
          }
        })
        .catch(() => {});
      fetch("/api/shipping/rules")
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && d?.rules) {
            setDeliveryRule(d.rules);
            saveDeliveryRuleConfig(d.rules);
          }
        })
        .catch(() => {
          // keep local rule
        });
      try {
        const stored = localStorage.getItem("rooh_orders");
        if (stored) {
          setOrders(JSON.parse(stored));
        } else {
          const demoOrders: Order[] = [
            {
              id: "RV-ORD-948201",
              customer_name: "Aarav Sharma",
              customer_email: "aarav.sharma@gmail.com",
              customer_phone: "+91 98234 11223",
              shipping_address: "B-402, Lotus Heights, Malviya Nagar, New Delhi, Delhi - 110017",
              pincode: "110017",
              delivery_mode: "porter_hyperlocal",
              items: [
                { name: "Customized Couple Heart T-Shirt", quantity: 2, size: "L", color: "Maroon", price: 999 },
              ],
              subtotal: 1998,
              shipping_fee: 65,
              grand_total: 2063,
              payment_method: "razorpay",
              payment_status: "paid",
              status: "processing",
              placed_at: new Date(Date.now() - 3600000 * 2).toISOString(),
              order_notes: "Please write 'Always Yours, Aarav' on the gift card.",
            },
            {
              id: "RV-ORD-948199",
              customer_name: "Pooja Deshmukh",
              customer_email: "pooja.d@yahoo.com",
              customer_phone: "+91 99881 22334",
              shipping_address: "Flat 12, Sector 18, Noida, Uttar Pradesh - 201301",
              pincode: "201301",
              delivery_mode: "porter_hyperlocal",
              items: [
                { name: "Personalized Magic Color Changing Mug", quantity: 1, size: "Standard", color: "Black", price: 449 },
              ],
              subtotal: 449,
              shipping_fee: 175,
              grand_total: 624,
              payment_method: "cod",
              payment_status: "pending_cod",
              status: "confirmed",
              placed_at: new Date(Date.now() - 3600000 * 5).toISOString(),
            },
            {
              id: "RV-ORD-948185",
              customer_name: "Vikram Singhania",
              customer_email: "vikram.singh@outlook.com",
              customer_phone: "+91 97110 55443",
              shipping_address: "C-14, Hauz Khas Enclave, New Delhi, Delhi - 110016",
              pincode: "110016",
              delivery_mode: "porter_hyperlocal",
              items: [
                { name: "Custom Spotify Song Plaque with Wooden Stand", quantity: 1, size: "A4", color: "Clear", price: 799 },
              ],
              subtotal: 799,
              shipping_fee: 45,
              grand_total: 844,
              payment_method: "razorpay",
              payment_status: "paid",
              status: "shipped",
              courier_name: "Porter Hyperlocal (2-Wheeler)",
              tracking_id: "PRT-NCR-4821",
              placed_at: new Date(Date.now() - 86400000).toISOString(),
            },
            {
              id: "RV-ORD-948150",
              customer_name: "Neha Sundaram",
              customer_email: "neha.sun@gmail.com",
              customer_phone: "+91 94441 88990",
              shipping_address: "18, 4th Cross, Indiranagar, Bengaluru, Karnataka - 560038",
              pincode: "560038",
              delivery_mode: "standard_courier",
              items: [
                { name: "Bespoke Memory Photo Collage Cushion", quantity: 2, size: "16x16 inch", color: "Off-White", price: 699 },
              ],
              subtotal: 1398,
              shipping_fee: 0,
              grand_total: 1398,
              payment_method: "razorpay",
              payment_status: "paid",
              status: "delivered",
              courier_name: "Delhivery Surface",
              tracking_id: "DLH-9921827",
              placed_at: new Date(Date.now() - 86400000 * 2).toISOString(),
            },
          ];
          setOrders(demoOrders);
          localStorage.setItem("rooh_orders", JSON.stringify(demoOrders));
        }
      } catch (e) {
        console.error(e);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const saveOrders = (updated: Order[]) => {
    setOrders(updated);
    try {
      localStorage.setItem("rooh_orders", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const notifyFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 4000);
  };

  const handleUpdateStatus = (orderId: string, newStatus: Order["status"]) => {
    const updated = orders.map((o) => {
      if (o.id === orderId) {
        return {
          ...o,
          status: newStatus,
          courier_name: courierInput.trim() || o.courier_name,
          tracking_id: trackingInput.trim() || o.tracking_id,
        };
      }
      return o;
    });
    saveOrders(updated);
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder({
        ...selectedOrder,
        status: newStatus,
        courier_name: courierInput.trim() || selectedOrder.courier_name,
        tracking_id: trackingInput.trim() || selectedOrder.tracking_id,
      });
    }
  };

  const handleAutoBookPorter = async (order: Order) => {
    setIsBookingPorter(true);
    try {
      const pin = extractPincode(order);
      const res = await fetch("/api/shipping/porter/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name,
          customerPhone: order.customer_phone,
          shippingAddress: order.shipping_address,
          pincode: pin,
          pickupPoint: order.porter_quote?.pickupPoint,
          dropPoint: order.porter_quote?.dropPoint,
          itemsSummary: order.items?.map((i) => `${i.name} x${i.quantity}`).join(", "),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.booking) {
        notifyFeedback(data.error || "Porter dispatch failed.");
        return;
      }

      const booking: PorterBookingRecord = data.booking;
      const updated = orders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: "shipped" as const,
              ready_to_deliver: true,
              dispatch_mode: "porter" as const,
              future_courier_enabled: true,
              courier_name: booking.carrierName,
              tracking_id: booking.porterOrderId,
              delivery_mode: "porter_hyperlocal" as const,
              porter_booking: booking,
            }
          : o
      );
      saveOrders(updated);
      setCourierInput(booking.carrierName);
      setTrackingInput(booking.porterOrderId);
      setSelectedOrder((prev) =>
        prev && prev.id === order.id
          ? {
              ...prev,
              status: "shipped",
              ready_to_deliver: true,
              dispatch_mode: "porter",
              future_courier_enabled: true,
              courier_name: booking.carrierName,
              tracking_id: booking.porterOrderId,
              delivery_mode: "porter_hyperlocal",
              porter_booking: booking,
            }
          : prev
      );
      notifyFeedback(`Order Ready! Porter booked (${booking.porterOrderId}).`);
    } catch {
      notifyFeedback("Network error while booking Porter.");
    } finally {
      setIsBookingPorter(false);
    }
  };

  const handleDispatchReadyToDeliver = async (
    order: Order,
    mode: "self" | "partner"
  ) => {
    const chosenPartner =
      mode === "partner" ? partners.find((p) => p.id === selectedPartnerId) || partners[0] : undefined;
    if (mode === "partner" && !chosenPartner) {
      notifyFeedback("Please add a Delivery Partner in Users & Roles or /delivery first.");
      return;
    }

    setIsDispatching(true);
    try {
      const pin = extractPincode(order) || "110016";
      const pickupPoint = order.porter_quote?.pickupPoint || {
        lat: deliveryRule.pickupLat || STUDIO_ORIGIN.lat,
        lng: deliveryRule.pickupLng || STUDIO_ORIGIN.lng,
        label: deliveryRule.pickupLabel || STUDIO_ORIGIN.label,
        pincode: deliveryRule.pickupPincode || STUDIO_ORIGIN.pincode,
      };
      const dropPoint =
        order.porter_quote?.dropPoint || {
          ...resolveNcrDropPoint(pin),
          label: order.shipping_address || resolveNcrDropPoint(pin).label,
          pincode: pin,
        };
      const carrierLabel =
        mode === "self"
          ? "Rooh Vastr Self Delivery (Admin Direct)"
          : `Delivery Partner · ${chosenPartner!.name}`;
      const trackingCode = `RV-DLV-${order.id.slice(-4)}`;
      const distKm =
        order.porter_quote?.distanceKm && order.porter_quote.distanceKm > 0
          ? order.porter_quote.distanceKm
          : haversineKm(pickupPoint, dropPoint);

      const booking: PorterBookingRecord = {
        orderId: order.id,
        porterOrderId: trackingCode,
        trackingId: trackingCode,
        providerMode: "sandbox",
        carrierName: carrierLabel,
        vehicleType: mode === "self" ? "Studio Direct" : chosenPartner!.vehicleType || "2-Wheeler Bike",
        status: "driver_assigned",
        statusLabel:
          mode === "self"
            ? "Ready to Deliver — Admin Self Dispatch"
            : `Ready to Deliver — Assigned to ${chosenPartner!.name}`,
        progressPercent: 25,
        fareInr: order.shipping_fee ?? order.porter_quote?.fareInr ?? 0,
        distanceKm: distKm,
        etaMins: Math.max(12, Math.round(distKm * 4 + 8)),
        pickupPoint,
        dropPoint,
        riderPoint: interpolateRiderPoint(pickupPoint, dropPoint, 25),
        riderName: mode === "self" ? "Studio Admin (Self)" : chosenPartner!.name,
        riderPhone: mode === "self" ? "+91 96548 61504" : chosenPartner!.phone,
        riderVehicle: mode === "self" ? "Direct Hand-Delivery" : chosenPartner!.vehicleNumber || "Rooh Partner",
        updatedAt: new Date().toISOString(),
        events: [
          {
            status: "driver_assigned",
            label:
              mode === "self"
                ? "Marked Ready to Deliver (Admin Self Delivery)"
                : `Marked Ready to Deliver — Sent to ${chosenPartner!.name} (/delivery)`,
            timestamp: new Date().toISOString(),
          },
        ],
      };

      const res = await fetch("/api/delivery/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          readyToDeliver: true,
          dispatchMode: mode,
          futureCourierEnabled: enableFutureCourier,
          assignedPartnerId: chosenPartner?.id,
          assignedPartnerName: chosenPartner?.name || "Studio Admin Direct",
          assignedPartnerPhone: chosenPartner?.phone || "+91 96548 61504",
          assignedPartnerEmail: chosenPartner?.email,
          customerName: order.customer_name,
          customerPhone: order.customer_phone,
          shippingAddress: order.shipping_address,
          pincode: pin,
          itemsSummary: order.items?.map((i) => `${i.name} x${i.quantity}`).join(", "),
          grandTotal: order.grand_total,
          paymentMethod: order.payment_method,
          paymentStatus: order.payment_status,
          status: "driver_assigned",
          lat: pickupPoint.lat,
          lng: pickupPoint.lng,
          pickupPoint,
          dropPoint,
        }),
      });
      const apiData = await res.json().catch(() => ({}));
      const finalBooking: PorterBookingRecord = apiData?.booking || booking;

      const updated = orders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: "shipped" as const,
              ready_to_deliver: true,
              dispatch_mode: mode,
              future_courier_enabled: enableFutureCourier,
              assigned_partner_id: chosenPartner?.id,
              assigned_partner_name: chosenPartner?.name,
              assigned_partner_phone: chosenPartner?.phone,
              courier_name: finalBooking.carrierName,
              tracking_id: finalBooking.porterOrderId,
              porter_booking: finalBooking,
            }
          : o
      );
      saveOrders(updated);
      setCourierInput(finalBooking.carrierName);
      setTrackingInput(finalBooking.porterOrderId);
      setSelectedOrder((prev) =>
        prev && prev.id === order.id
          ? {
              ...prev,
              status: "shipped",
              ready_to_deliver: true,
              dispatch_mode: mode,
              future_courier_enabled: enableFutureCourier,
              assigned_partner_id: chosenPartner?.id,
              assigned_partner_name: chosenPartner?.name,
              assigned_partner_phone: chosenPartner?.phone,
              courier_name: finalBooking.carrierName,
              tracking_id: finalBooking.porterOrderId,
              porter_booking: finalBooking,
            }
          : prev
      );
      notifyFeedback(
        mode === "self"
          ? "Marked Ready to Deliver (Self Delivery)! Live Map activated for customer."
          : `Assigned to ${chosenPartner!.name} & pushed to /delivery App!`
      );
    } catch {
      notifyFeedback("Failed to dispatch order.");
    } finally {
      setIsDispatching(false);
    }
  };

  const handleShareAdminGps = (order: Order) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      notifyFeedback("Browser GPS not available on this device.");
      return;
    }
    setIsSharingAdminGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          const res = await fetch("/api/delivery/location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: order.id,
              readyToDeliver: true,
              dispatchMode: order.dispatch_mode || "self",
              status: "on_the_way",
              lat,
              lng,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (data?.booking) {
            const updated = orders.map((o) =>
              o.id === order.id ? { ...o, porter_booking: data.booking, status: "shipped" as const } : o
            );
            saveOrders(updated);
            setSelectedOrder((prev) =>
              prev && prev.id === order.id ? { ...prev, porter_booking: data.booking, status: "shipped" } : prev
            );
          }
          notifyFeedback(`Admin GPS updated (${lat}, ${lng}) — customer live map synced!`);
        } catch {
          notifyFeedback("Could not send GPS ping.");
        } finally {
          setIsSharingAdminGps(false);
        }
      },
      () => {
        setIsSharingAdminGps(false);
        notifyFeedback("Location permission denied or unavailable.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePorterStatusStep = async (
    order: Order,
    nextStatus: PorterTrackingStatus
  ) => {
    if (!order.porter_booking) return;
    const meta = getPorterStatusMeta(nextStatus);
    const updatedBooking: PorterBookingRecord = {
      ...order.porter_booking,
      status: nextStatus,
      statusLabel: meta.label,
      progressPercent: meta.defaultProgress,
      riderPoint: interpolateRiderPoint(
        order.porter_booking.pickupPoint,
        order.porter_booking.dropPoint,
        meta.defaultProgress
      ),
      etaMins:
        nextStatus === "delivered"
          ? 0
          : Math.max(5, Math.round(((100 - meta.defaultProgress) / 100) * 35)),
      updatedAt: new Date().toISOString(),
      events: [
        {
          status: nextStatus,
          label: meta.label,
          timestamp: new Date().toISOString(),
        },
        ...(order.porter_booking.events || []).filter((e) => e.status !== nextStatus),
      ],
    };

    try {
      await fetch("/api/shipping/porter/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          status: nextStatus,
          progressPercent: meta.defaultProgress,
        }),
      });
    } catch {
      // Local order persistence continues
    }

    const mappedOrderStatus: Order["status"] =
      nextStatus === "delivered" ? "delivered" : "shipped";
    const updated = orders.map((o) =>
      o.id === order.id
        ? { ...o, status: mappedOrderStatus, porter_booking: updatedBooking }
        : o
    );
    saveOrders(updated);
    setSelectedOrder((prev) =>
      prev && prev.id === order.id
        ? { ...prev, status: mappedOrderStatus, porter_booking: updatedBooking }
        : prev
    );
    notifyFeedback(`Live tracking updated: ${meta.label}`);
  };

  const handleSaveDeliveryRules = async () => {
    saveDeliveryRuleConfig(deliveryRule);
    try {
      await fetch("/api/shipping/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules: deliveryRule }),
      });
    } catch {
      // localStorage already updated
    }
    setRuleSavedBanner(true);
    setTimeout(() => setRuleSavedBanner(false), 3000);
  };

  const handleLocateStudioGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setIsLocatingStudio(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDeliveryRule((prev) => ({
          ...prev,
          pickupLat: Number(pos.coords.latitude.toFixed(5)),
          pickupLng: Number(pos.coords.longitude.toFixed(5)),
          pickupLabel: "Rooh Vastr Studio (Verified GPS Location)",
        }));
        setIsLocatingStudio(false);
      },
      () => setIsLocatingStudio(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleTestDistanceQuote = async () => {
    setIsTestingQuote(true);
    try {
      const res = await fetch("/api/shipping/distance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pincode: testPin.trim(),
          addressLine: testAddress.trim(),
          subtotal: Number(testSubtotal) || 0,
          ruleOverride: deliveryRule,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.quote) {
        setTestQuoteResult(data.quote);
      }
    } finally {
      setIsTestingQuote(false);
    }
  };

  const handleApplyDeliveryOverride = async (order: Order, sendWhatsappAlert: boolean) => {
    const newFee = Math.max(0, Number(overrideDeliveryFee));
    if (Number.isNaN(newFee)) return;
    const baseSub =
      typeof order.subtotal === "number"
        ? order.subtotal
        : Math.max(0, order.grand_total - (order.shipping_fee || 0));
    const newGrandTotal = baseSub + newFee;

    const updated = orders.map((o) =>
      o.id === order.id
        ? {
            ...o,
            shipping_fee: newFee,
            grand_total: newGrandTotal,
          }
        : o
    );
    saveOrders(updated);
    setSelectedOrder((prev) =>
      prev && prev.id === order.id
        ? { ...prev, shipping_fee: newFee, grand_total: newGrandTotal }
        : prev
    );

    if (sendWhatsappAlert) {
      setIsSendingWa(true);
      const msg = `Namaste ${order.customer_name}! Update for your Rooh Vastr order *${order.id}*: Delivery charge for your address is *₹${newFee}* (Updated Total Payable: *₹${newGrandTotal}*). Please confirm or pay at checkout/WhatsApp.`;
      try {
        await fetch("/api/admin/whatsapp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: order.customer_phone,
            message: msg,
          }),
        });
        notifyFeedback(`Delivery charge ₹${newFee} updated & sent on WhatsApp!`);
      } catch {
        notifyFeedback(`Delivery charge updated to ₹${newFee}.`);
      } finally {
        setIsSendingWa(false);
      }
    } else {
      notifyFeedback(`Delivery charge updated to ₹${newFee} (Total ₹${newGrandTotal}).`);
    }
  };

  const handleSendWhatsAppTracking = async (order: Order) => {
    setIsSendingWa(true);
    const trackUrl = `${window.location.origin}/track-order?orderId=${order.id}`;
    const msg = `Namaste ${order.customer_name}! Your Rooh Vastr order ${order.id} is ready & dispatched via ${
      order.courier_name || "Porter Hyperlocal"
    } (${order.tracking_id || "Live Tracking"}). Track live rider location here: ${trackUrl}`;
    try {
      const res = await fetch("/api/admin/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: order.customer_phone,
          message: msg,
        }),
      });
      if (res.ok) {
        notifyFeedback("Tracking link sent via WhatsApp bot!");
      } else {
        window.open(
          `https://wa.me/${order.customer_phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(msg)}`,
          "_blank"
        );
      }
    } catch {
      window.open(
        `https://wa.me/${order.customer_phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(msg)}`,
        "_blank"
      );
    } finally {
      setIsSendingWa(false);
    }
  };

  const handleDispatchDropshipVendor = async (order: Order) => {
    const dropshipItems = (order.items || []).filter(
      (i) => i.product_type === "dropship" || Boolean(i.supplier_whatsapp)
    );
    if (dropshipItems.length === 0) {
      notifyFeedback("No dropship supplier items found in this order.");
      return;
    }

    setIsSendingWa(true);
    try {
      const res = await fetch("/api/fulfillment/dropship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name,
          customerPhone: order.customer_phone,
          shippingAddress: order.shipping_address,
          orderNotes: order.order_notes || "",
          items: dropshipItems,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        notifyFeedback(
          `Blind dispatch slip sent to ${data.whatsappVendorsSent || 0} supplier(s)!`
        );
      } else {
        notifyFeedback(data.error || "Failed to send vendor dispatch slip.");
      }
    } catch {
      notifyFeedback("Network error sending vendor dispatch slip.");
    } finally {
      setIsSendingWa(false);
    }
  };

  const handleUpdatePayment = (orderId: string, newPaymentStatus: Order["payment_status"]) => {
    const updated = orders.map((o) => (o.id === orderId ? { ...o, payment_status: newPaymentStatus } : o));
    saveOrders(updated);
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder({ ...selectedOrder, payment_status: newPaymentStatus });
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      o.id.toLowerCase().includes(query) ||
      o.customer_name.toLowerCase().includes(query) ||
      o.customer_phone.includes(query) ||
      o.shipping_address.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const statusColors: Record<string, string> = {
    confirmed: "bg-blue-50 text-blue-700 border-blue-200",
    processing: "bg-amber-50 text-amber-700 border-amber-200",
    shipped: "bg-purple-50 text-purple-700 border-purple-200",
    delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
    cancelled: "bg-rose-50 text-rose-700 border-rose-200",
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white p-6 rounded-3xl border border-stone-200/90 shadow-xs">
        <div>
          <span className="text-xs uppercase font-bold text-[#6D1835] tracking-widest">
            Fulfillment & Logistics
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#242124] mt-1">
            Order Management & Shipping
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Track customer orders, manage processing status, add courier tracking IDs, and handle payments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const csvContent =
                "data:text/csv;charset=utf-8," +
                ["Order ID,Customer,Phone,Total,Payment,Status,Placed At"]
                  .concat(
                    orders.map(
                      (o) =>
                        `"${o.id}","${o.customer_name}","${o.customer_phone}","${o.grand_total}","${o.payment_method}","${o.status}","${o.placed_at}"`
                    )
                  )
                  .join("\n");
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement("a");
              link.setAttribute("href", encodedUri);
              link.setAttribute("download", `rooh_vastr_orders_${new Date().toISOString().split("T")[0]}.csv`);
              document.body.appendChild(link);
              link.click();
            }}
            className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Admin 5 km Delivery Cost Rule, Pickup Hub, Slabs & WhatsApp Alert Control */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-stone-200/90 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                5 km Road Radius + WhatsApp Alerts
              </span>
              <h2 className="font-serif text-lg font-bold text-[#242124]">
                Smart Delivery Pricing &amp; Order Alert Settings
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              Location within <strong>{deliveryRule.freeRadiusKm} km</strong> + Order ≥{" "}
              <strong>₹{deliveryRule.minOrderForFreeInr}</strong> = <strong>FREE Delivery</strong>. Isse door hone par Admin slabs checkout par add honge &amp; har order aapke WhatsApp par aayega.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveDeliveryRules}
            className="px-5 py-2.5 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
          >
            {ruleSavedBanner ? "All Settings Saved & Synced ✓" : "Save All Settings"}
          </button>
        </div>

        {/* Row 1: Studio Pickup Hub + Admin WhatsApp Number */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#FAF7F2] p-4 rounded-2xl border border-stone-200/80">
          <div className="md:col-span-5 space-y-1">
            <label className="text-[11px] font-bold text-stone-600 uppercase">
              Studio Pickup Location Label
            </label>
            <input
              type="text"
              value={deliveryRule.pickupLabel}
              onChange={(e) =>
                setDeliveryRule((prev) => ({ ...prev, pickupLabel: e.target.value }))
              }
              className="w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white"
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-bold text-stone-600 uppercase">
              Pickup PIN
            </label>
            <input
              type="text"
              maxLength={6}
              value={deliveryRule.pickupPincode}
              onChange={(e) =>
                setDeliveryRule((prev) => ({ ...prev, pickupPincode: e.target.value }))
              }
              className="w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono"
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-bold text-stone-600 uppercase">
              Admin WhatsApp Alert #
            </label>
            <input
              type="text"
              maxLength={10}
              placeholder="9654861504"
              value={deliveryRule.adminWhatsappNumber}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  adminWhatsappNumber: e.target.value.replace(/[^\d]/g, "").slice(0, 10),
                }))
              }
              className="w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono font-bold text-[#6D1835]"
            />
          </div>
          <div className="md:col-span-3 flex flex-col justify-end gap-1">
            <button
              type="button"
              onClick={handleLocateStudioGps}
              disabled={isLocatingStudio}
              className="w-full px-3 py-2 rounded-xl bg-white hover:bg-[#6D1835] text-[#6D1835] hover:text-white border border-[#6D1835]/40 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isLocatingStudio ? "Detecting GPS..." : "Use My Current GPS"}</span>
            </button>
            <span className="text-[10px] text-stone-500 font-mono text-center">
              {deliveryRule.pickupLat}, {deliveryRule.pickupLng}
            </span>
          </div>
        </div>

        {/* Row 2: Thresholds & Distance Slabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#242124] bg-[#FAF7F2] px-3 py-2 rounded-xl border border-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={deliveryRule.enabled}
              onChange={(e) =>
                setDeliveryRule((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="w-4 h-4 accent-[#6D1835]"
            />
            <span>5 km Free Rule On</span>
          </label>

          <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block">Free Radius (km)</span>
            <input
              type="number"
              min={0}
              max={30}
              value={deliveryRule.freeRadiusKm}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  freeRadiusKm: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-xs font-bold text-[#6D1835] bg-transparent focus:outline-none"
            />
          </div>

          <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block">Min Order (₹)</span>
            <input
              type="number"
              min={0}
              value={deliveryRule.minOrderForFreeInr}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  minOrderForFreeInr: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-xs font-bold text-[#6D1835] bg-transparent focus:outline-none"
            />
          </div>

          <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block">&lt;5km &lt;₹500 Fee</span>
            <input
              type="number"
              min={0}
              value={deliveryRule.under5KmUnder500FeeInr}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  under5KmUnder500FeeInr: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-xs font-bold text-[#6D1835] bg-transparent focus:outline-none"
            />
          </div>

          <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block">Surge Buffer (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={deliveryRule.surgeBufferPercent}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  surgeBufferPercent: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-xs font-bold text-[#6D1835] bg-transparent focus:outline-none"
            />
          </div>

          <div className="bg-[#FAF7F2] px-3 py-1.5 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 block">2-Day Courier (₹)</span>
            <input
              type="number"
              min={0}
              value={deliveryRule.standardCourierFeeInr}
              onChange={(e) =>
                setDeliveryRule((prev) => ({
                  ...prev,
                  standardCourierFeeInr: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-full text-xs font-bold text-[#6D1835] bg-transparent focus:outline-none"
            />
          </div>
        </div>

        {/* Row 3: Editable Outside-5km Distance Slabs + Live Fee Preview Tester */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          <div className="lg:col-span-7 space-y-2">
            <span className="text-[11px] font-bold text-stone-600 uppercase">
              Outside {deliveryRule.freeRadiusKm} km Delivery Slabs (Customer Pays at Checkout)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {deliveryRule.distanceSlabs.map((slab, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-stone-200 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-stone-500 font-bold">
                    <span>Up to km</span>
                    <input
                      type="number"
                      min={1}
                      value={slab.maxKm}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setDeliveryRule((prev) => ({
                          ...prev,
                          distanceSlabs: prev.distanceSlabs.map((s, i) =>
                            i === idx ? { ...s, maxKm: val } : s
                          ),
                        }));
                      }}
                      className="w-10 text-right bg-white px-1 rounded border border-stone-300 text-[#242124]"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-stone-600">₹</span>
                    <input
                      type="number"
                      min={0}
                      value={slab.feeInr}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setDeliveryRule((prev) => ({
                          ...prev,
                          distanceSlabs: prev.distanceSlabs.map((s, i) =>
                            i === idx ? { ...s, feeInr: val } : s
                          ),
                        }));
                      }}
                      className="w-16 text-right bg-white px-1.5 py-0.5 rounded border border-stone-300 text-[#6D1835]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-stone-50 p-3.5 rounded-2xl border border-stone-200 space-y-2">
            <span className="text-[11px] font-bold text-[#242124] uppercase">
              Preview Distance &amp; Delivery Fee
            </span>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Customer Area"
                value={testAddress}
                onChange={(e) => setTestAddress(e.target.value)}
                className="flex-1 min-w-[110px] text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white"
              />
              <input
                type="text"
                maxLength={6}
                placeholder="PIN"
                value={testPin}
                onChange={(e) => setTestPin(e.target.value)}
                className="w-20 text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono"
              />
              <input
                type="number"
                placeholder="Cart ₹"
                value={testSubtotal}
                onChange={(e) => setTestSubtotal(e.target.value)}
                className="w-20 text-xs px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white"
              />
              <button
                type="button"
                onClick={handleTestDistanceQuote}
                disabled={isTestingQuote}
                className="px-3 py-1.5 rounded-lg bg-[#242124] text-white text-xs font-bold cursor-pointer"
              >
                {isTestingQuote ? "..." : "Test"}
              </button>
            </div>
            {testQuoteResult && (
              <div className="text-[11px] text-stone-700 bg-white p-2.5 rounded-xl border border-stone-200 flex items-center justify-between">
                <span>
                  <strong>{testQuoteResult.distanceKm} km</strong> ({testQuoteResult.withinFreeRadius ? "Inside Free Zone" : "Outside 5 km"})
                </span>
                <span className="font-bold text-[#6D1835]">
                  Customer Pays: {testQuoteResult.fareInr === 0 ? "FREE" : formatPrice(testQuoteResult.fareInr)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          {(["all", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const).map((tab) => {
            const count = tab === "all" ? orders.length : orders.filter((o) => o.status === tab).length;
            return (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  statusFilter === tab
                    ? "bg-[#6D1835] text-white shadow-xs"
                    : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    statusFilter === tab ? "bg-white/20 text-white" : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search order #, customer, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2 rounded-xl border border-stone-200 bg-[#FAF7F2]/40 focus:outline-none focus:border-[#6D1835] transition-all"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase tracking-wider font-semibold">
                <th className="py-3.5 px-4">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Fulfillment</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#6D1835]">
                      {order.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#242124]">{order.customer_name}</div>
                      <div className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-stone-400" /> {order.customer_phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-stone-500 whitespace-nowrap">
                      {new Date(order.placed_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      <div className="text-[10px] text-stone-400">
                        {new Date(order.placed_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 max-w-[200px] truncate">
                      {order.items?.map((i) => `${i.name} (x${i.quantity})`).join(", ")}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#242124]">
                      {formatPrice(order.grand_total)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider w-fit ${
                            order.payment_method !== "cod"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-stone-100 text-stone-700 border border-stone-200"
                          }`}
                        >
                          {order.payment_method === "phonepe"
                            ? "PhonePe PG"
                            : order.payment_method === "razorpay"
                            ? "Prepaid"
                            : "COD"}
                        </span>
                        <span
                          className={`text-[10px] font-semibold capitalize ${
                            order.payment_status === "paid" ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {order.payment_status === "paid" ? "● Paid" : "● Payment Pending"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          statusColors[order.status] || "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {order.status}
                      </span>
                      {order.tracking_id && (
                        <div className="text-[10px] text-purple-700 font-mono mt-1">
                          {order.tracking_id}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedOrder(order);
                          setCourierInput(order.courier_name || "");
                          setTrackingInput(order.tracking_id || "");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#6D1835]/10 hover:bg-[#6D1835] text-[#6D1835] hover:text-white transition-colors text-xs font-semibold inline-flex items-center gap-1"
                      >
                        Manage <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-stone-200 shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-[#6D1835]">
                  {selectedOrder.id}
                </span>
                <h3 className="font-serif text-xl font-bold text-[#242124]">
                  Order Fulfillment Details
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Address Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                  Customer
                </span>
                <div className="font-bold text-sm text-[#242124]">{selectedOrder.customer_name}</div>
                <div className="text-xs text-stone-600">{selectedOrder.customer_phone}</div>
                {selectedOrder.customer_email && (
                  <div className="text-xs text-stone-500">{selectedOrder.customer_email}</div>
                )}
                <a
                  href={`https://wa.me/${selectedOrder.customer_phone.replace(/[^0-9]/g, "")}?text=Hi%20${encodeURIComponent(
                    selectedOrder.customer_name
                  )},%20update%20regarding%20your%20Rooh%20Vastr%20order%20${selectedOrder.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline pt-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Customer
                </a>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">
                  Shipping Address
                </span>
                <div className="text-xs text-stone-700 leading-relaxed font-medium">
                  {selectedOrder.shipping_address}
                </div>
                {selectedOrder.order_notes && (
                  <div className="mt-2 text-[11px] bg-amber-50 border border-amber-200 text-amber-800 p-2 rounded-lg">
                    <strong>Note:</strong> {selectedOrder.order_notes}
                  </div>
                )}
              </div>
            </div>

            {/* Items List */}
            <div className="space-y-3">
              <h4 className="font-serif text-sm font-bold text-[#242124] uppercase tracking-wider">
                Order Items ({selectedOrder.items?.length || 0})
              </h4>
              <div className="border border-stone-200 rounded-2xl divide-y divide-stone-100 overflow-hidden">
                {selectedOrder.items?.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#242124]">{item.name}</div>
                      <div className="text-stone-500 text-[11px]">
                        Qty: {item.quantity} {item.size && `• Size: ${item.size}`}{" "}
                        {item.color && `• Color: ${item.color}`}
                      </div>
                    </div>
                    <div className="font-bold text-[#242124]">
                      {formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
                {(selectedOrder.shipping_fee !== undefined ||
                  selectedOrder.store_absorbed_shipping !== undefined) && (
                  <div className="p-3 bg-stone-50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
                    <span>
                      Customer Delivery Paid:{" "}
                      <strong className="text-[#242124]">
                        {selectedOrder.shipping_fee === 0
                          ? "FREE (₹0)"
                          : formatPrice(selectedOrder.shipping_fee || 0)}
                      </strong>
                    </span>
                    <span>
                      Store Absorbed (Porter Cost):{" "}
                      <strong className="text-emerald-700">
                        {formatPrice(selectedOrder.store_absorbed_shipping || 0)}
                      </strong>
                    </span>
                  </div>
                )}
                <div className="p-3.5 bg-stone-50 flex items-center justify-between text-xs font-bold text-[#242124]">
                  <span>Grand Total</span>
                  <span className="text-base font-serif text-[#6D1835]">
                    {formatPrice(selectedOrder.grand_total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Ready to Deliver & Live Dispatch Control (Self / Delivery Partner / Future Porter) */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-emerald-900 flex flex-wrap items-center gap-1.5">
                    <Bike className="w-4 h-4 text-emerald-700" />
                    <span>Ready to Deliver &amp; Live Tracking Control</span>
                    {selectedOrder.ready_to_deliver || selectedOrder.porter_booking ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold">
                        Live Map Active ({selectedOrder.dispatch_mode || "dispatched"})
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-bold">
                        Map Hidden Until Ready to Deliver
                      </span>
                    )}
                    {isDelhiNcrPincode(extractPincode(selectedOrder)) && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800 text-[9px] font-bold">
                        NCR Pin {extractPincode(selectedOrder)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-800/80 mt-0.5">
                    Choose Self Delivery, assign a registered Delivery Partner (/delivery app), or toggle Future Porter Courier. Customer Live Map activates only after Ready to Deliver.
                  </p>
                </div>

                <Link
                  href="/delivery"
                  target="_blank"
                  className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[11px] font-bold hover:bg-emerald-100 transition-colors"
                >
                  Open /delivery Partner App ↗
                </Link>
              </div>

              {/* 3-Mode Dispatch Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {/* Mode 1: Self Delivery */}
                <div className="bg-white rounded-xl border border-emerald-200 p-3 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#242124]">Option 1: Self Delivery</p>
                    <p className="text-[10px] text-stone-500">
                      Studio admin delivers personally &amp; shares live GPS.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={isDispatching}
                      onClick={() => handleDispatchReadyToDeliver(selectedOrder, "self")}
                      className="w-full px-3 py-2 rounded-lg bg-[#6D1835] hover:bg-[#521327] disabled:bg-stone-300 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {isDispatching ? "Activating..." : "Ready to Deliver (Self)"}
                    </button>
                    {selectedOrder.ready_to_deliver && selectedOrder.dispatch_mode === "self" && (
                      <button
                        type="button"
                        disabled={isSharingAdminGps}
                        onClick={() => handleShareAdminGps(selectedOrder)}
                        className="w-full px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>{isSharingAdminGps ? "Updating GPS..." : "Share My Live GPS"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Mode 2: Assign Delivery Partner */}
                <div className="bg-white rounded-xl border border-emerald-200 p-3 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#242124] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Option 2: Delivery Partner
                    </p>
                    <select
                      value={selectedPartnerId}
                      onChange={(e) => setSelectedPartnerId(e.target.value)}
                      className="mt-1.5 w-full px-2 py-1.5 rounded-lg border border-stone-300 text-[11px] bg-stone-50"
                    >
                      {partners.length === 0 ? (
                        <option value="">No partners yet (add in Users &amp; Roles)</option>
                      ) : (
                        partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.phone || p.email}) {p.isOnline ? "• Online" : ""}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={isDispatching || partners.length === 0}
                    onClick={() => handleDispatchReadyToDeliver(selectedOrder, "partner")}
                    className="w-full px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Assign Partner &amp; Ready
                  </button>
                </div>

                {/* Mode 3: Future Service / Porter Toggle */}
                <div className="bg-white rounded-xl border border-emerald-200 p-3 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#242124]">Option 3: External / Porter</p>
                    <label className="mt-1 flex items-center gap-2 text-[10px] text-stone-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableFutureCourier}
                        onChange={(e) => setEnableFutureCourier(e.target.checked)}
                        className="rounded border-stone-300 text-emerald-700"
                      />
                      <span>Enable Future Porter / Courier Service</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={
                      !enableFutureCourier ||
                      isBookingPorter ||
                      !isDelhiNcrPincode(extractPincode(selectedOrder))
                    }
                    onClick={() => handleAutoBookPorter(selectedOrder)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-900 disabled:bg-stone-300 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isBookingPorter ? "Booking Porter..." : "Order Ready → Book Porter"}
                  </button>
                </div>
              </div>

              {actionFeedback && (
                <div className="px-3 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800">
                  {actionFeedback}
                </div>
              )}

              {selectedOrder.porter_booking && (
                <div className="bg-white rounded-xl border border-emerald-200 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#6D1835]">
                        {selectedOrder.porter_booking.porterOrderId}
                      </span>{" "}
                      • <span className="font-semibold">{selectedOrder.porter_booking.statusLabel}</span>
                      <div className="text-[11px] text-stone-500">
                        Rider: {selectedOrder.porter_booking.riderName} ({selectedOrder.porter_booking.riderVehicle}) •{" "}
                        Progress: {selectedOrder.porter_booking.progressPercent}%
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/track-order?orderId=${selectedOrder.id}`}
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg bg-[#6D1835]/10 hover:bg-[#6D1835] text-[#6D1835] hover:text-white text-[11px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <Navigation className="w-3 h-3" /> Open Customer Live Map
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleSendWhatsAppTracking(selectedOrder)}
                        disabled={isSendingWa}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>{isSendingWa ? "Sending..." : "WhatsApp Track Link"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Rider Stepper Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100">
                    <span className="text-[10px] font-bold text-stone-500 uppercase mr-1">
                      Sync Live Step:
                    </span>
                    {(
                      [
                        { id: "driver_assigned", label: "Driver Assigned" },
                        { id: "order_picked_up", label: "Picked Up" },
                        { id: "on_the_way", label: "On The Way" },
                        { id: "delivered", label: "Delivered" },
                      ] as const
                    ).map((step) => (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => handlePorterStatusStep(selectedOrder, step.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                          selectedOrder.porter_booking?.status === step.id
                            ? "bg-emerald-600 text-white"
                            : "bg-stone-100 hover:bg-emerald-100 text-stone-700"
                        }`}
                      >
                        {step.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Per-Order Delivery Charge Display / Override */}
              <div className="bg-white rounded-xl border border-emerald-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[#242124]">Custom Delivery Surcharge (₹):</span>
                  <span className="text-[11px] text-stone-500 block">
                    Adjust delivery amount shown to customer &amp; notify via WhatsApp
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder={String(selectedOrder.shipping_fee ?? 0)}
                    value={overrideDeliveryFee}
                    onChange={(e) => setOverrideDeliveryFee(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-bold text-[#6D1835]"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyDeliveryOverride(selectedOrder, false)}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Update Fee
                  </button>
                  <button
                    type="button"
                    disabled={isSendingWa}
                    onClick={() => handleApplyDeliveryOverride(selectedOrder, true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Update &amp; WhatsApp
                  </button>
                </div>
              </div>

              {/* Dropship Partner Profit & Blind Dispatch Bar */}
              {(selectedOrder.is_dropship_order ||
                selectedOrder.items?.some(
                  (it) => it.product_type === "dropship" || Boolean(it.supplier_whatsapp)
                )) && (
                <div className="bg-indigo-50/80 rounded-xl border border-indigo-200 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-indigo-950">
                      Dropship Partner Fulfillment &amp; Profit
                    </div>
                    <div className="text-[11px] text-indigo-800">
                      Supplier Cost:{" "}
                      <strong>{formatPrice(selectedOrder.supplier_cost_total || 0)}</strong> • Est.
                      Profit:{" "}
                      <strong className="text-emerald-700">
                        {formatPrice(selectedOrder.estimated_profit || 0)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSendingWa}
                    onClick={() => handleDispatchDropshipVendor(selectedOrder)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isSendingWa ? "Sending..." : "Send Blind Slip to Vendor WhatsApp"}
                  </button>
                </div>
              )}
            </div>

            {/* Status & Courier Update Section */}
            <div className="bg-[#FAF7F2] p-5 rounded-2xl border border-stone-200 space-y-4">
              <h4 className="font-serif text-sm font-bold text-[#242124] uppercase tracking-wider">
                Update Fulfillment & Dispatch
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">
                    Courier Partner
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BlueDart / Delhivery / Shiprocket"
                    value={courierInput}
                    onChange={(e) => setCourierInput(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">
                    Tracking / AWB Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BLU-8829104"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white"
                  />
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => handleUpdateStatus(selectedOrder.id, "processing")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedOrder.status === "processing"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  Mark as Processing
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedOrder.id, "shipped")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedOrder.status === "shipped"
                      ? "bg-purple-600 text-white"
                      : "bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100"
                  }`}
                >
                  Mark as Shipped
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedOrder.id, "delivered")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedOrder.status === "delivered"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                  }`}
                >
                  Mark as Delivered
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedOrder.id, "cancelled")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedOrder.status === "cancelled"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
                  }`}
                >
                  Cancel Order
                </button>
              </div>

              {/* Payment Status Switcher */}
              <div className="pt-2 flex items-center justify-between border-t border-stone-200/80 text-xs">
                <span className="font-semibold text-stone-600">Payment Status:</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdatePayment(selectedOrder.id, "paid")}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                      selectedOrder.payment_status === "paid"
                        ? "bg-emerald-600 text-white"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    Paid
                  </button>
                  <button
                    onClick={() => handleUpdatePayment(selectedOrder.id, "pending_cod")}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                      selectedOrder.payment_status === "pending_cod"
                        ? "bg-amber-600 text-white"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    Pending COD
                  </button>
                  <button
                    onClick={() => handleUpdatePayment(selectedOrder.id, "refunded")}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                      selectedOrder.payment_status === "refunded"
                        ? "bg-rose-600 text-white"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    Refunded
                  </button>
                </div>
              </div>
            </div>

            {/* Print Slip & Close */}
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Invoice & Packing Slip
              </button>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
