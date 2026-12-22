"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/context/CartContext";
import { useMarket } from "@/lib/context/MarketContext";
import { formatPrice } from "@/lib/utils";
import {
  DEFAULT_DELIVERY_RULE,
  DeliveryRuleConfig,
  generateRoohOrderId,
  getDeliveryRuleConfig,
  type PorterQuoteResult,
} from "@/lib/shipping/porter";
import {
  ShieldCheck,
  CreditCard,
  Banknote,
  Truck,
  Lock,
  ChevronRight,
  ShoppingBag,
  MapPin,
  Navigation,
  LogIn,
  CheckCircle2,
} from "lucide-react";

const CHECKOUT_DRAFT_KEY = "rooh_checkout_draft_v1";

function readActiveCustomerSession(): { name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const gmailRaw = localStorage.getItem("rooh_gmail_user_v1");
    if (gmailRaw) {
      const g = JSON.parse(gmailRaw);
      if (g?.email) return { name: g.name || g.email, email: g.email };
    }
    const patronRaw = localStorage.getItem("rooh_patron_user_v1");
    if (patronRaw) {
      const p = JSON.parse(patronRaw);
      if (p?.email) return { name: p.name || p.email, email: p.email };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { market, formatMarketAmount } = useMarket();
  const isIntlMarket = market === "international";
  const {
    items,
    rawSubtotal,
    bundleDiscount,
    bundlePercent,
    bundleLabel,
    subtotal,
    clearCart,
  } = useCart();

  // Contact & Shipping Form
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [apartment, setApartment] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Delhi");
  const [pincode, setPincode] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // Live Porter / Road-Distance Delivery Quote State
  const [deliveryQuote, setDeliveryQuote] = useState<PorterQuoteResult | null>(null);
  const [isCheckingQuote, setIsCheckingQuote] = useState(false);
  const [deliveryRule, setDeliveryRule] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_RULE);
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [selectedDeliveryOption, setSelectedDeliveryOption] = useState<"porter" | "standard">("porter");
  const [loggedCustomer, setLoggedCustomer] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    const syncRuleAndAuth = async () => {
      setDeliveryRule(getDeliveryRuleConfig());
      try {
        const draftRaw = localStorage.getItem(CHECKOUT_DRAFT_KEY);
        if (draftRaw) {
          const draft = JSON.parse(draftRaw);
          if (draft.email) setEmail(draft.email);
          if (draft.phone) setPhone(draft.phone);
          if (draft.fullName) setFullName(draft.fullName);
          if (draft.addressLine) setAddressLine(draft.addressLine);
          if (draft.apartment) setApartment(draft.apartment);
          if (draft.city) setCity(draft.city);
          if (draft.stateName) setStateName(draft.stateName);
          if (draft.pincode) setPincode(draft.pincode);
          if (draft.orderNotes) setOrderNotes(draft.orderNotes);
        }
      } catch {
        // ignore draft restore errors
      }

      let active = readActiveCustomerSession();
      if (!active) {
        try {
          const res = await fetch("/api/auth/session", { cache: "no-store" });
          const data = await res.json();
          if (data?.authenticated && data?.user?.email) {
            active = {
              name: data.user.name || data.user.email.split("@")[0],
              email: String(data.user.email).toLowerCase(),
            };
            localStorage.setItem(
              "rooh_gmail_user_v1",
              JSON.stringify({ ...active, provider: data.user.provider || "google" })
            );
          }
        } catch {
          // ignore network errors
        }
      }
      setLoggedCustomer(active);
      if (active) {
        setEmail((prev) => prev || active!.email);
        setFullName((prev) => prev || active!.name);
      }
    };
    const syncRule = () => setDeliveryRule(getDeliveryRuleConfig());
    const t = setTimeout(() => void syncRuleAndAuth(), 0);
    fetch("/api/shipping/rules")
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.rules) {
          setDeliveryRule(d.rules);
        }
      })
      .catch(() => {
        // fallback to localStorage
      });
    window.addEventListener("rooh_delivery_rules_updated", syncRule);
    window.addEventListener("storage", syncRule);
    return () => {
      clearTimeout(t);
      window.removeEventListener("rooh_delivery_rules_updated", syncRule);
      window.removeEventListener("storage", syncRule);
    };
  }, []);

  // Payment method: "phonepe" | "cod"
  const [paymentMethod, setPaymentMethod] = useState<"phonepe" | "cod">("phonepe");
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handleUseMyGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("Browser GPS unavailable — enter PIN code & address below.");
      return;
    }
    setIsLocatingGps(true);
    setGpsStatus("Detecting exact GPS location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGpsStatus("Exact GPS verified! Calculating road distance...");
        setIsLocatingGps(false);
      },
      () => {
        setGpsStatus("Location permission denied — using Address & PIN code check.");
        setIsLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    const cleanPin = pincode.trim();
    if (!customerCoords && !/^\d{6}$/.test(cleanPin)) {
      const t = setTimeout(() => setDeliveryQuote(null), 0);
      return () => clearTimeout(t);
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      setIsCheckingQuote(true);
      try {
        const res = await fetch("/api/shipping/distance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pincode: cleanPin,
            addressLine,
            city,
            stateName,
            subtotal,
            customerLat: customerCoords?.lat,
            customerLng: customerCoords?.lng,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.success && data.quote) {
          setDeliveryQuote(data.quote);
          if (customerCoords) {
            setGpsStatus(`Exact GPS verified (${data.quote.distanceKm} km by road)`);
          }
        }
      } catch {
        // Keep standard fallback if offline
      } finally {
        if (!cancelled) setIsCheckingQuote(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [pincode, addressLine, city, stateName, subtotal, customerCoords]);

  // Hybrid Dropship & International Market Fulfillment Guardrails
  const hasDropshipItems = items.some((i) => i.product.product_type === "dropship");
  const requiresPrepaid =
    isIntlMarket ||
    items.some(
      (i) => i.product.product_type === "dropship" && i.product.dropship_prepaid_only !== false
    );
  const dropshipEtaWindow =
    items.find((i) => i.product.product_type === "dropship")?.product.dropship_dispatch_days ||
    "3–5 Business Days";

  // Dynamic Delivery Fee from 5 km OSRM Distance Engine + Dual Choice (Bypassed for Dropship / International)
  const intlShippingInr = subtotal >= 5000 || subtotal === 0 ? 0 : 999;
  const fallbackShippingFee =
    subtotal >= deliveryRule.standardCourierFreeAboveInr || subtotal === 0
      ? 0
      : deliveryRule.standardCourierFeeInr;
  const hasDualStandardOption =
    !isIntlMarket && !hasDropshipItems && Boolean(deliveryQuote?.standardFallbackOption);
  const effectiveDeliveryOption =
    isIntlMarket || hasDropshipItems
      ? "standard"
      : hasDualStandardOption && selectedDeliveryOption === "standard"
      ? "standard"
      : "porter";
  const shippingFee = isIntlMarket
    ? intlShippingInr
    : hasDropshipItems
    ? fallbackShippingFee
    : deliveryQuote
    ? effectiveDeliveryOption === "standard" && deliveryQuote.standardFallbackOption
      ? deliveryQuote.standardFallbackOption.fareInr
      : deliveryQuote.fareInr
    : fallbackShippingFee;
  const grandTotal = subtotal + shippingFee;
  const activePaymentMethod = requiresPrepaid ? "phonepe" : paymentMethod;

  const persistDraftAndRedirectLogin = () => {
    try {
      localStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          email,
          phone,
          fullName,
          addressLine,
          apartment,
          city,
          stateName,
          pincode,
          orderNotes,
        })
      );
    } catch {
      // ignore storage errors
    }
    router.push("/login?redirect=/checkout");
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !addressLine || !city || !pincode) {
      alert("Please fill in all mandatory shipping address fields.");
      return;
    }

    // Verify customer is logged in before finalizing order; redirect to dedicated /login if not
    let verifiedUser = loggedCustomer || readActiveCustomerSession();
    if (!verifiedUser) {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (data?.authenticated && data?.user?.email) {
          verifiedUser = {
            name: data.user.name || data.user.email,
            email: String(data.user.email).toLowerCase(),
          };
        }
      } catch {
        // ignore network errors
      }
    }
    if (!verifiedUser) {
      setPaymentError("Sign in required before placing order — redirecting to Login page...");
      persistDraftAndRedirectLogin();
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);
    localStorage.removeItem(CHECKOUT_DRAFT_KEY);

    const generatedOrderId = generateRoohOrderId();

    const orderRecord = {
      id: generatedOrderId,
      customer_name: fullName,
      customer_email: email,
      customer_phone: phone,
      shipping_address: `${addressLine}, ${apartment ? apartment + ", " : ""}${city}, ${stateName} - ${pincode}`,
      pincode: pincode.trim(),
      city: city.trim(),
      items: items.map((i) => ({
        name: i.product.name,
        quantity: i.quantity,
        size: i.selected_size,
        color: i.selected_color,
        price: i.unit_price,
        item_total: i.item_total,
        product_type: i.product.product_type,
        supplier_name: i.product.supplier_name,
        supplier_whatsapp: i.product.supplier_whatsapp,
        supplier_sku: i.product.supplier_sku,
        supplier_cost: i.product.supplier_cost,
      })),
      is_dropship_order: hasDropshipItems,
      supplier_cost_total: items.reduce(
        (sum, i) =>
          sum +
          (i.product.product_type === "dropship" && typeof i.product.supplier_cost === "number"
            ? i.product.supplier_cost * i.quantity
            : 0),
        0
      ),
      estimated_profit: hasDropshipItems
        ? Math.max(
            0,
            subtotal -
              items.reduce(
                (sum, i) =>
                  sum +
                  (i.product.product_type === "dropship" &&
                  typeof i.product.supplier_cost === "number"
                    ? i.product.supplier_cost * i.quantity
                    : 0),
                0
              )
          )
        : undefined,
      raw_subtotal: rawSubtotal,
      bundle_discount: bundleDiscount,
      bundle_label: bundleLabel,
      subtotal,
      shipping_fee: shippingFee,
      actual_porter_fare: hasDropshipItems ? shippingFee : deliveryQuote?.fareInr ?? shippingFee,
      store_absorbed_shipping:
        !hasDropshipItems && deliveryQuote?.withinFreeRadius && shippingFee === 0
          ? deliveryRule.under5KmUnder500FeeInr
          : 0,
      distance_km: hasDropshipItems ? 0 : deliveryQuote?.distanceKm ?? 0,
      within_free_radius: !hasDropshipItems && Boolean(deliveryQuote?.withinFreeRadius),
      delivery_mode:
        hasDropshipItems
          ? "dropship_partner"
          : effectiveDeliveryOption === "standard"
          ? "standard_courier"
          : deliveryQuote?.deliveryMode || "standard_courier",
      courier_name:
        hasDropshipItems
          ? "Partner Dropship Express"
          : effectiveDeliveryOption === "standard" && deliveryQuote?.standardFallbackOption
          ? deliveryQuote.standardFallbackOption.carrierName
          : deliveryQuote?.carrierName || "Pan-India Express Air",
      porter_quote: hasDropshipItems ? null : deliveryQuote || null,
      grand_total: grandTotal,
      payment_method: activePaymentMethod,
      payment_status: activePaymentMethod === "phonepe" ? "pending_verification" : "pending_cod",
      status: "confirmed",
      order_notes: orderNotes,
      placed_at: new Date().toISOString(),
    };

    // Save to localStorage
    try {
      const existingOrders = JSON.parse(localStorage.getItem("rooh_orders") || "[]");
      existingOrders.unshift(orderRecord);
      localStorage.setItem("rooh_orders", JSON.stringify(existingOrders));
    } catch (err) {
      console.error(err);
    }

    if (activePaymentMethod === "phonepe") {
      try {
        const redirectUrl = `${window.location.origin}/order-success?orderId=${generatedOrderId}&gateway=phonepe`;
        const res = await fetch("/api/payments/phonepe/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: generatedOrderId,
            amountInr: grandTotal,
            redirectUrl,
            customerName: fullName,
            customerPhone: phone,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success || !data.redirectUrl) {
          setPaymentError(data.error || "Unable to initiate PhonePe payment.");
          setIsProcessing(false);
          return;
        }

        if (String(data.redirectUrl).startsWith("http")) {
          window.location.assign(String(data.redirectUrl));
        } else {
          router.push(String(data.redirectUrl));
        }
        return;
      } catch {
        setPaymentError("Network error while connecting to PhonePe Gateway.");
        setIsProcessing(false);
        return;
      }
    }

    setTimeout(() => {
      clearCart();
      setIsProcessing(false);
      router.push(`/order-success?orderId=${generatedOrderId}`);
    }, 800);
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] bg-[#FAF7F2] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 text-center border border-stone-200/80 shadow-xs space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#6D1835] mx-auto" />
          <h1 className="font-serif text-2xl font-bold text-[#242124]">
            Your Bag is Empty
          </h1>
          <p className="text-xs text-stone-500">
            Please add items from our shop before checking out.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex px-6 py-3 rounded-2xl bg-[#6D1835] text-white font-bold text-xs shadow-md"
            >
              Return to Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-8 md:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <div className="text-xs text-gray-500 flex items-center gap-2">
          <Link href="/cart" className="hover:text-[#6D1835]">Bag</Link>
          <ChevronRight className="w-3 h-3 text-gray-400" />
          <span className="text-[#242124] font-medium">Express Checkout</span>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Checkout Fields (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Account Sign-In Status Gate */}
            <div
              className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
                loggedCustomer
                  ? "bg-emerald-50/70 border-emerald-200"
                  : "bg-amber-50/80 border-amber-200"
              }`}
            >
              {loggedCustomer ? (
                <div className="flex items-center gap-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Signed in as <strong>{loggedCustomer.name}</strong> ({loggedCustomer.email})
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-xs text-amber-950">
                  <LogIn className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>Login Required at Order Placement:</strong> Sign in with Gmail or ID &amp; Password to confirm your order.
                  </span>
                </div>
              )}

              {!loggedCustomer ? (
                <button
                  type="button"
                  onClick={persistDraftAndRedirectLogin}
                  className="px-4 py-2 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Login with Gmail / ID
                </button>
              ) : (
                <Link
                  href="/account"
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  Switch / Logout
                </Link>
              )}
            </div>

            {/* 1. Contact Information */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#242124] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#6D1835] text-white text-xs flex items-center justify-center font-sans font-bold">
                  1
                </span>
                Contact Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com (For invoice & receipt)"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210 (For courier updates)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#242124] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#6D1835] text-white text-xs flex items-center justify-center font-sans font-bold">
                  2
                </span>
                Delivery Address
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Recipient's Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Flat, House no., Building, Company, Apartment *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Flat 402, Royal Residency"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Area, Street, Sector, Village (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MG Road, Near Central Park"
                    value={apartment}
                    onChange={(e) => setApartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Town / City *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Jaipur"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      State *
                    </label>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                    >
                      <option>Rajasthan</option>
                      <option>Delhi NCR</option>
                      <option>Maharashtra</option>
                      <option>Karnataka</option>
                      <option>Gujarat</option>
                      <option>Uttar Pradesh</option>
                      <option>West Bengal</option>
                      <option>Tamil Nadu</option>
                      <option>Telangana</option>
                      <option>Other State</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="6 digits"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Special Gift Note / Delivery Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Please pack in discreet luxury gift box, or leave package at front security."
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-stone-300 rounded-xl text-xs text-[#242124] focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                  />
                </div>

                {/* International / Dropship Partner Notice OR Exact 5 km Road-Distance & GPS Check Bar */}
                {isIntlMarket ? (
                  <div className="rounded-2xl p-4 border border-sky-200 bg-sky-50/70 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-sky-950">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-sky-700" />
                        International Express Air Shipping
                      </span>
                      <span className="text-emerald-800">
                        {shippingFee === 0 ? "FREE" : formatMarketAmount(shippingFee)}
                      </span>
                    </div>
                    <p className="text-[11px] text-sky-800">
                      Worldwide tracked air delivery (6–10 Business Days). Free global shipping on orders above {formatMarketAmount(5000)}.
                    </p>
                  </div>
                ) : hasDropshipItems ? (
                  <div className="rounded-2xl p-4 border border-indigo-200 bg-indigo-50/70 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 font-bold text-indigo-950">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-indigo-700" />
                        Partner Dropship Dispatch (Pan-India)
                      </span>
                      <span className="text-emerald-800">
                        {shippingFee === 0 ? "FREE" : formatPrice(shippingFee)}
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-800">
                      Your bag contains a partner-fulfilled dropship item. Estimated delivery: <strong>{dropshipEtaWindow}</strong> (Free shipping above ₹{deliveryRule.standardCourierFreeAboveInr}).
                    </p>
                  </div>
                ) : (
                  <>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleUseMyGps}
                    disabled={isLocatingGps}
                    className="px-3.5 py-2 rounded-xl bg-[#6D1835]/10 hover:bg-[#6D1835] text-[#6D1835] hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>
                      {isLocatingGps
                        ? "Checking GPS..."
                        : customerCoords
                        ? "Re-Verify Exact GPS (5 km Check)"
                        : "Verify Exact Location (GPS 5 km Free Check)"}
                    </span>
                  </button>
                  {gpsStatus && (
                    <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {gpsStatus}
                    </span>
                  )}
                </div>

                {/* Live PIN Code & 5 km Road-Distance Delivery Box */}
                {(isCheckingQuote || deliveryQuote) && (
                  <div
                    className={`rounded-2xl p-4 border text-xs space-y-2.5 ${
                      deliveryQuote?.withinFreeRadius && shippingFee === 0
                        ? "bg-emerald-50/80 border-emerald-300"
                        : deliveryQuote?.isDelhiNcr
                        ? "bg-amber-50/50 border-amber-200"
                        : "bg-stone-50 border-stone-200"
                    }`}
                  >
                    {isCheckingQuote ? (
                      <div className="flex items-center gap-2 font-semibold text-stone-600">
                        <Truck className="w-4 h-4 animate-pulse text-[#6D1835]" />
                        <span>Checking actual road distance from Studio Hub...</span>
                      </div>
                    ) : deliveryQuote ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#242124] flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-emerald-700" />
                            {deliveryQuote.isDelhiNcr
                              ? `Distance: ${deliveryQuote.distanceKm} km (${
                                  deliveryQuote.withinFreeRadius
                                    ? `Inside ${deliveryRule.freeRadiusKm} km Free Zone`
                                    : `Outside ${deliveryRule.freeRadiusKm} km Zone`
                                })`
                              : `${deliveryQuote.carrierName} (${deliveryQuote.vehicleType})`}
                          </span>
                          <span className="font-bold text-emerald-800 text-sm">
                            {shippingFee === 0 ? "FREE" : formatPrice(shippingFee)}
                          </span>
                        </div>

                        <div className="text-[11px] text-stone-600 flex flex-wrap items-center justify-between gap-2">
                          <span>Drop: {deliveryQuote.zoneLabel}</span>
                          <span className="font-semibold text-[#6D1835]">
                            ETA:{" "}
                            {effectiveDeliveryOption === "standard" &&
                            deliveryQuote.standardFallbackOption
                              ? deliveryQuote.standardFallbackOption.etaLabel
                              : deliveryQuote.etaLabel}
                          </span>
                        </div>

                        <p className="text-[11px] font-semibold text-emerald-800">
                          {deliveryQuote.note}
                        </p>

                        {/* Dual Delivery Choice when Outside 5 km inside NCR */}
                        {deliveryQuote.standardFallbackOption && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setSelectedDeliveryOption("porter")}
                              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                effectiveDeliveryOption === "porter"
                                  ? "border-2 border-[#6D1835] bg-white shadow-xs"
                                  : "border-stone-200 bg-white/70"
                              }`}
                            >
                              <div className="flex justify-between font-bold text-[#242124]">
                                <span>Same-Day Porter Express</span>
                                <span className="text-[#6D1835]">
                                  {formatPrice(deliveryQuote.fareInr)}
                                </span>
                              </div>
                              <div className="text-[10px] text-stone-500">
                                {deliveryQuote.etaLabel} • Live Map
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedDeliveryOption("standard")}
                              className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                effectiveDeliveryOption === "standard"
                                  ? "border-2 border-[#6D1835] bg-white shadow-xs"
                                  : "border-stone-200 bg-white/70"
                              }`}
                            >
                              <div className="flex justify-between font-bold text-[#242124]">
                                <span>{deliveryQuote.standardFallbackOption.carrierName}</span>
                                <span className="text-emerald-700">
                                  {deliveryQuote.standardFallbackOption.fareInr === 0
                                    ? "FREE"
                                    : formatPrice(deliveryQuote.standardFallbackOption.fareInr)}
                                </span>
                              </div>
                              <div className="text-[10px] text-stone-500">
                                {deliveryQuote.standardFallbackOption.etaLabel} • Budget Saver
                              </div>
                            </button>
                          </div>
                        )}
                      </>
                    ) : null}
                  </div>
                )}
                  </>
                )}
              </div>
            </div>

            {/* 3. Payment Method */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#242124] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#6D1835] text-white text-xs flex items-center justify-center font-sans font-bold">
                  3
                </span>
                Payment Method
              </h2>

              <div className="space-y-3">
                {/* PhonePe Payment Gateway Online */}
                <label
                  onClick={() => setPaymentMethod("phonepe")}
                  className={`flex items-start gap-3.5 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    paymentMethod === "phonepe"
                      ? "border-[#5F259F] bg-[#5F259F]/5 ring-1 ring-[#5F259F]"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={activePaymentMethod === "phonepe"}
                    onChange={() => setPaymentMethod("phonepe")}
                    className="mt-1 accent-[#5F259F]"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-[#5F259F]" /> PhonePe Payment Gateway (UPI / Cards / NetBanking)
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full shrink-0">
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Instant UPI QR (PhonePe, GPay, Paytm, BHIM), Debit/Credit Cards &amp; NetBanking with instant auto-confirmation.
                    </p>
                  </div>
                </label>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                    {paymentError}
                  </div>
                )}

                {/* Cash on Delivery */}
                <label
                  onClick={() => {
                    if (!requiresPrepaid) setPaymentMethod("cod");
                  }}
                  className={`flex items-start gap-3.5 p-4 rounded-2xl border-2 transition-all ${
                    requiresPrepaid
                      ? "border-stone-200 bg-stone-50 opacity-60 cursor-not-allowed"
                      : activePaymentMethod === "cod"
                      ? "border-[#6D1835] bg-[#6D1835]/5 ring-1 ring-[#6D1835] cursor-pointer"
                      : "border-stone-200 hover:border-stone-300 cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    disabled={requiresPrepaid}
                    checked={activePaymentMethod === "cod"}
                    onChange={() => {
                      if (!requiresPrepaid) setPaymentMethod("cod");
                    }}
                    className="mt-1 accent-[#6D1835]"
                  />
                  <div className="flex-1 space-y-1">
                    <span className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-[#6D1835]" /> Cash on Delivery (COD)
                      {requiresPrepaid && (
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                          Prepaid Required
                        </span>
                      )}
                    </span>
                    <p className="text-[11px] text-stone-500">
                      {requiresPrepaid
                        ? "COD is disabled for partner dropship items to ensure guaranteed direct fulfillment."
                        : "Pay with cash when the package arrives at your doorstep. Verified via SMS."}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Order Summary Sidebar (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-5 sticky top-24">
              <h3 className="font-serif text-lg font-bold text-[#242124] border-b border-stone-100 pb-3 flex items-center justify-between">
                <span>Summary ({items.length} items)</span>
                <Link href="/cart" className="text-xs text-[#6D1835] font-normal hover:underline">
                  Edit Bag
                </Link>
              </h3>

              {/* Items Compact List */}
              <div className="max-h-60 overflow-y-auto space-y-3 pr-1 divide-y divide-stone-100">
                {items.map((item) => (
                  <div key={item.id} className="pt-2 first:pt-0 flex gap-3 items-center">
                    <div className="relative w-12 h-14 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0 border border-stone-200">
                      <Image
                        src={item.product.primary_image || item.product.images?.[0]?.image_url || "/placeholder.jpg"}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#242124] truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Qty: {item.quantity} {item.selected_size ? `· Size ${item.selected_size}` : ""}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#242124]">
                      {formatPrice(item.item_total)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Calculation */}
              <div className="space-y-2 pt-3 border-t border-stone-100 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Items Total</span>
                  <span className={bundleDiscount > 0 ? "line-through text-stone-400" : "font-semibold text-stone-900"}>
                    {formatPrice(rawSubtotal)}
                  </span>
                </div>
                {bundleDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>{bundleLabel || `Bundle Savings (${bundlePercent}% OFF)`}</span>
                    <span>-{formatPrice(bundleDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {deliveryQuote?.isDelhiNcr
                      ? `Porter Hyperlocal (${deliveryQuote.distanceKm} km)`
                      : "Delivery"}
                  </span>
                  <span>
                    {shippingFee === 0 ? (
                      <span className="text-emerald-700 font-semibold uppercase">Free</span>
                    ) : (
                      formatPrice(shippingFee)
                    )}
                  </span>
                </div>
                <div className="pt-3 border-t border-stone-200 flex justify-between items-baseline text-sm font-bold text-[#242124]">
                  <span>Total Payable</span>
                  <span className="text-2xl text-[#6D1835] font-serif">
                    {formatPrice(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-4 px-6 rounded-2xl bg-[#6D1835] hover:bg-[#521327] disabled:bg-stone-300 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <span>Securing Order...</span>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Place Order · {formatPrice(grandTotal)}</span>
                  </>
                )}
              </button>

              <div className="text-center">
                <p className="text-[11px] text-stone-400 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Encrypted 256-bit bank-grade checkout
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
