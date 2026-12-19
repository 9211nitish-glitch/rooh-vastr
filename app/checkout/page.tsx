"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/context/CartContext";
import { formatPrice } from "@/lib/utils";
import {
  applyDeliveryAbsorptionRule,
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
} from "lucide-react";

export default function CheckoutPage() {
  const router = useRouter();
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

  // Live Porter / Courier Delivery Quote State
  const [deliveryQuote, setDeliveryQuote] = useState<PorterQuoteResult | null>(null);
  const [isCheckingQuote, setIsCheckingQuote] = useState(false);
  const [deliveryRule, setDeliveryRule] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_RULE);

  useEffect(() => {
    const syncRule = () => setDeliveryRule(getDeliveryRuleConfig());
    const t = setTimeout(syncRule, 0);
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

  useEffect(() => {
    const cleanPin = pincode.trim();
    if (!/^\d{6}$/.test(cleanPin)) {
      const t = setTimeout(() => setDeliveryQuote(null), 0);
      return () => clearTimeout(t);
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      setIsCheckingQuote(true);
      try {
        const res = await fetch("/api/shipping/porter/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pincode: cleanPin,
            subtotal,
            city,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.success && data.quote) {
          setDeliveryQuote(data.quote);
        }
      } catch {
        // Keep standard fallback if offline
      } finally {
        if (!cancelled) setIsCheckingQuote(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [pincode, subtotal, city]);

  // Dynamic Delivery Fee with Admin Absorption Threshold Rule
  const fallbackShippingFee =
    subtotal >= deliveryRule.nonNcrFreeAboveInr || subtotal === 0 ? 0 : 99;
  const absorption = deliveryQuote
    ? applyDeliveryAbsorptionRule(
        deliveryQuote.fareInr,
        deliveryQuote.isDelhiNcr,
        subtotal,
        deliveryRule
      )
    : null;
  const shippingFee = absorption ? absorption.customerPaysInr : fallbackShippingFee;
  const grandTotal = subtotal + shippingFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !addressLine || !city || !pincode) {
      alert("Please fill in all mandatory shipping address fields.");
      return;
    }

    setIsProcessing(true);
    setPaymentError(null);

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
      })),
      raw_subtotal: rawSubtotal,
      bundle_discount: bundleDiscount,
      bundle_label: bundleLabel,
      subtotal,
      shipping_fee: shippingFee,
      actual_porter_fare: deliveryQuote?.fareInr ?? shippingFee,
      store_absorbed_shipping: absorption?.storeBearsInr ?? 0,
      delivery_mode: deliveryQuote?.deliveryMode || "standard_courier",
      courier_name: deliveryQuote?.carrierName || "Pan-India Express Air",
      porter_quote: deliveryQuote || null,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      payment_status: paymentMethod === "phonepe" ? "pending_verification" : "pending_cod",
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

    if (paymentMethod === "phonepe") {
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

                {/* Live PIN Code Delivery & Porter Hyperlocal Fare Box */}
                {(isCheckingQuote || deliveryQuote) && (
                  <div
                    className={`rounded-2xl p-4 border text-xs space-y-1.5 ${
                      deliveryQuote?.isDelhiNcr
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-stone-50 border-stone-200"
                    }`}
                  >
                    {isCheckingQuote ? (
                      <div className="flex items-center gap-2 font-semibold text-stone-600">
                        <Truck className="w-4 h-4 animate-pulse text-[#6D1835]" />
                        <span>Calculating live Porter NCR delivery fare for PIN {pincode}...</span>
                      </div>
                    ) : deliveryQuote ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#242124] flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-emerald-700" />
                            {deliveryQuote.carrierName} ({deliveryQuote.vehicleType})
                          </span>
                          <span className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                            {absorption?.absorbedByStore && (
                              <span className="text-xs text-stone-400 line-through font-normal">
                                {formatPrice(deliveryQuote.fareInr)}
                              </span>
                            )}
                            <span>
                              {shippingFee === 0 ? "FREE" : formatPrice(shippingFee)}
                            </span>
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600 flex flex-wrap items-center justify-between gap-2">
                          <span>Zone: {deliveryQuote.zoneLabel}</span>
                          <span className="font-semibold text-[#6D1835]">
                            ETA: {deliveryQuote.etaLabel}
                          </span>
                        </div>
                        <p className="text-[10px] text-emerald-700 font-semibold">
                          {absorption?.ruleSummary || deliveryQuote.note}
                        </p>
                      </>
                    ) : null}
                  </div>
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
                    checked={paymentMethod === "phonepe"}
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
                  onClick={() => setPaymentMethod("cod")}
                  className={`flex items-start gap-3.5 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    paymentMethod === "cod"
                      ? "border-[#6D1835] bg-[#6D1835]/5 ring-1 ring-[#6D1835]"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1 accent-[#6D1835]"
                  />
                  <div className="flex-1 space-y-1">
                    <span className="text-xs font-bold text-[#242124] flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-[#6D1835]" /> Cash on Delivery (COD)
                    </span>
                    <p className="text-[11px] text-stone-500">
                      Pay with cash when the package arrives at your doorstep. Verified via SMS.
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
