"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Truck,
  MessageCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/lib/context/CartContext";

interface StoredOrder {
  id: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  shipping_address: string;
  distance_km?: number;
  delivery_mode?: string;
  shipping_fee?: number;
  items: Array<{
    name: string;
    quantity: number;
    size?: string;
    color?: string;
    price: number;
    item_total: number;
    product_type?: string;
    supplier_name?: string;
    supplier_whatsapp?: string;
    supplier_sku?: string;
    supplier_cost?: number;
  }>;
  grand_total: number;
  order_notes?: string;
  payment_method: string;
  payment_status: string;
  payment_transaction_id?: string;
  status: string;
  placed_at: string;
}

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "RV-ORD-928194";
  const gateway = searchParams.get("gateway") || "";
  const { clearCart } = useCart();
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [gatewayState, setGatewayState] = useState<"VERIFYING" | "COMPLETED" | "FAILED" | "NONE">(
    gateway === "phonepe" ? "VERIFYING" : "NONE"
  );
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [waStatus, setWaStatus] = useState<{
    sent: boolean;
    adminNotified: boolean;
    customerNotified: boolean;
    vendorNotifiedCount: number;
    adminChatUrl: string;
  }>({
    sent: false,
    adminNotified: false,
    customerNotified: false,
    vendorNotifiedCount: 0,
    adminChatUrl: `https://wa.me/919654861504?text=${encodeURIComponent(
      `Hi Rooh Vastr Studio! I just placed order ${orderId}.`
    )}`,
  });

  useEffect(() => {
    let cancelled = false;

    const triggerWhatsAppAlerts = async (ord: StoredOrder, paymentStatusOverride?: string) => {
      try {
        const res = await fetch("/api/orders/notify-whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: ord.id,
            customerName: ord.customer_name,
            customerPhone: ord.customer_phone,
            shippingAddress: ord.shipping_address,
            distanceKm: ord.distance_km || 0,
            deliveryMode: ord.delivery_mode || "standard_courier",
            deliveryFee: ord.shipping_fee || 0,
            items: ord.items,
            grandTotal: ord.grand_total,
            paymentMethod: ord.payment_method,
            paymentStatus: paymentStatusOverride || ord.payment_status,
            orderNotes: ord.order_notes || "",
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok && data.success) {
          setWaStatus({
            sent: true,
            adminNotified: Boolean(data.adminNotified),
            customerNotified: Boolean(data.customerNotified),
            vendorNotifiedCount: Number(data.vendorNotifiedCount || 0),
            adminChatUrl: data.adminChatUrl || waStatus.adminChatUrl,
          });
        }
      } catch {
        // Keep manual direct chat link fallback ready
      }
    };

    const loadAndVerify = async () => {
      let currentOrders: StoredOrder[] = [];
      let foundOrder: StoredOrder | null = null;
      try {
        currentOrders = JSON.parse(localStorage.getItem("rooh_orders") || "[]");
        foundOrder = currentOrders.find((o: StoredOrder) => o.id === orderId) || null;
        if (foundOrder && !cancelled) {
          setOrder(foundOrder);
          if (foundOrder.payment_transaction_id) {
            setTransactionId(foundOrder.payment_transaction_id);
          }
        }
      } catch (e) {
        console.error(e);
      }

      if (gateway === "phonepe") {
        try {
          const res = await fetch(
            `/api/payments/phonepe/status?orderId=${encodeURIComponent(orderId)}`
          );
          const data = await res.json();
          const verifiedState = String(data?.payment?.state || "PENDING").toUpperCase();
          if (!cancelled) {
            if (verifiedState === "COMPLETED") {
              setGatewayState("COMPLETED");
              const txId = data.payment?.transactionId || data.payment?.phonepeOrderId || null;
              setTransactionId(txId);
              clearCart();

              const updated = currentOrders.map((o) =>
                o.id === orderId
                  ? {
                      ...o,
                      payment_status: "paid",
                      payment_transaction_id: txId || o.payment_transaction_id,
                    }
                  : o
              );
              try {
                localStorage.setItem("rooh_orders", JSON.stringify(updated));
              } catch {
                // ignore storage write error
              }
              const updatedFound = updated.find((o) => o.id === orderId) || foundOrder;
              if (updatedFound) {
                setOrder(updatedFound);
                void triggerWhatsAppAlerts(updatedFound, "paid");
              }
            } else if (verifiedState === "FAILED") {
              setGatewayState("FAILED");
              const updated = currentOrders.map((o) =>
                o.id === orderId ? { ...o, payment_status: "failed" } : o
              );
              try {
                localStorage.setItem("rooh_orders", JSON.stringify(updated));
              } catch {
                // ignore
              }
            } else {
              setGatewayState("VERIFYING");
            }
          }
        } catch {
          if (!cancelled) setGatewayState("FAILED");
        }
      } else if (foundOrder) {
        void triggerWhatsAppAlerts(foundOrder);
      }
    };

    const t = setTimeout(() => {
      void loadAndVerify();
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [orderId, gateway, clearCart, waStatus.adminChatUrl]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-12 md:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Success / Status Card Header */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-stone-200/80 shadow-xs space-y-4">
          {gatewayState === "FAILED" ? (
            <>
              <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <AlertCircle className="w-12 h-12" />
              </div>
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-widest text-rose-600 font-bold">
                  PhonePe Payment Not Completed
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#242124]">
                  Payment Failed or Cancelled
                </h1>
                <p className="text-xs sm:text-sm text-stone-500 max-w-lg mx-auto leading-relaxed pt-1">
                  Your shopping bag is still saved safely. You can retry PhonePe UPI payment or choose Cash on Delivery.
                </p>
              </div>
              <div className="pt-2 flex justify-center gap-3">
                <Link
                  href="/checkout"
                  className="py-3 px-6 rounded-2xl bg-[#6D1835] hover:bg-[#521327] text-white font-bold text-xs shadow-md"
                >
                  Retry Checkout
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                {gatewayState === "VERIFYING" ? (
                  <RefreshCw className="w-10 h-10 animate-spin text-[#5F259F]" />
                ) : (
                  <CheckCircle2 className="w-12 h-12" />
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs uppercase tracking-widest text-[#6D1835] font-bold">
                  {gatewayState === "VERIFYING"
                    ? "Verifying PhonePe Transaction..."
                    : gatewayState === "COMPLETED"
                    ? "Payment Verified via PhonePe PG"
                    : "Order Confirmed & Secured"}
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#242124]">
                  Thank You for Your Order!
                </h1>
                <p className="text-xs sm:text-sm text-stone-500 max-w-lg mx-auto leading-relaxed pt-1">
                  Your garments are being prepared with care in our studio. Wear your story, gift your feelings.
                </p>
              </div>
            </>
          )}

          <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl max-w-sm mx-auto space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-500">Order Reference:</span>
              <span className="font-mono text-sm font-bold text-[#6D1835]">{orderId}</span>
            </div>
            {transactionId && (
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-200">
                <span className="text-stone-500">PhonePe Txn ID:</span>
                <span className="font-mono font-bold text-[#5F259F]">{transactionId}</span>
              </div>
            )}
          </div>
        </div>

        {/* Order Details Breakdown */}
        {order && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <h2 className="font-serif text-lg font-bold text-[#242124] border-b border-stone-100 pb-3">
              Order Breakdown
            </h2>

            <div className="divide-y divide-stone-100">
              {order.items.map((it, idx) => (
                <div key={idx} className="py-3 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-[#242124]">{it.name}</p>
                    <p className="text-stone-400">
                      Qty: {it.quantity} {it.size ? `· Size ${it.size}` : ""} {it.color ? `· ${it.color}` : ""}
                    </p>
                  </div>
                  <span className="font-bold text-stone-900">{formatPrice(it.item_total)}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-stone-200 space-y-2 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Shipping Destination:</span>
                <span className="font-medium text-stone-900 text-right max-w-xs">{order.shipping_address}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Method:</span>
                <span className="font-semibold uppercase text-[#6D1835]">
                  {order.payment_method === "cod"
                    ? "Cash on Delivery"
                    : order.payment_method === "phonepe"
                    ? "PhonePe Payment Gateway"
                    : "Online Prepaid"}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#242124] pt-2 border-t border-stone-100">
                <span>Total Paid / Due:</span>
                <span className="text-xl text-[#6D1835] font-serif">{formatPrice(order.grand_total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* WhatsApp Bot Notification Status & Direct Admin Chat */}
        {gatewayState !== "FAILED" && (
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span>
                  {waStatus.adminNotified || waStatus.customerNotified
                    ? "Order Details Sent Automatically on WhatsApp!"
                    : "Direct Studio Admin WhatsApp Connected"}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800/90">
                {waStatus.customerNotified && waStatus.adminNotified
                  ? "Bot ne aapke WhatsApp aur Studio Admin dono ko complete order details bhej di hain. Aap neeche click karke seedhe Admin se chat bhi kar sakte hain."
                  : "Kisi bhi customization ya instant delivery update ke liye neeche click karke seedhe Studio Admin ke WhatsApp par chat karein."}
              </p>
            </div>
            <a
              href={waStatus.adminChatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2 shrink-0"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>Chat Directly with Admin</span>
            </a>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/track-order?orderId=${orderId}`}
            className="py-3.5 px-6 rounded-2xl bg-[#6D1835] hover:bg-[#521327] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Truck className="w-4 h-4" />
            <span>Track Order Status</span>
          </Link>

          <a
            href={waStatus.adminChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>Open Admin WhatsApp Chat</span>
          </a>

          <Link
            href="/shop"
            className="py-3.5 px-6 rounded-2xl border border-stone-300 text-stone-700 font-bold text-xs hover:bg-stone-50 transition-all flex items-center justify-center gap-2"
          >
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6D1835]" />
        </div>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
