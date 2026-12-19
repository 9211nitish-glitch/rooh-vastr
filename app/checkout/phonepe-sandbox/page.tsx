"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, QrCode, CheckCircle2, XCircle, Smartphone } from "lucide-react";
import { formatPrice } from "@/lib/utils";

function PhonePeSandboxContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "RV-ORD-000000";
  const amount = Number(searchParams.get("amount") || 0);
  const redirectUrl =
    searchParams.get("redirectUrl") || `/order-success?orderId=${orderId}&gateway=phonepe`;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleComplete = async (outcome: "COMPLETED" | "FAILED") => {
    setIsSubmitting(true);
    try {
      await fetch("/api/payments/phonepe/sandbox-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          amountInr: amount,
          outcome,
        }),
      });
    } finally {
      if (redirectUrl.startsWith("http")) {
        window.location.assign(redirectUrl);
      } else {
        router.push(redirectUrl);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2FA] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#5F259F]/20 shadow-xl overflow-hidden">
        <div className="bg-[#5F259F] text-white px-6 py-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-purple-200 block">
              PhonePe Payment Gateway • Sandbox
            </span>
            <h1 className="font-serif text-xl font-bold mt-0.5">Rooh Vastr Checkout</h1>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-purple-200 block">Payable Amount</span>
            <span className="text-xl font-bold">{formatPrice(amount)}</span>
          </div>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 text-left">
            <strong>Sandbox Test Mode:</strong> Add{" "}
            <code className="font-mono font-bold">PHONEPE_CLIENT_ID</code> &amp;{" "}
            <code className="font-mono font-bold">PHONEPE_CLIENT_SECRET</code> in Vercel env to open live PhonePe UPI Checkout.
          </div>

          <div className="mx-auto w-44 h-44 rounded-2xl border-2 border-dashed border-[#5F259F]/40 bg-[#FAF7FD] flex flex-col items-center justify-center gap-2">
            <QrCode className="w-20 h-20 text-[#5F259F]" />
            <span className="text-[10px] font-bold text-[#5F259F] uppercase tracking-wider">
              Test UPI QR ({orderId})
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-stone-600">
            <Smartphone className="w-4 h-4 text-[#5F259F]" />
            <span>Supports PhonePe, Google Pay, Paytm, BHIM &amp; Cards</span>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleComplete("COMPLETED")}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#5F259F] hover:bg-[#4b1c80] text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isSubmitting ? "Verifying with Server..." : `Complete Test Payment (${formatPrice(amount)})`}
              </span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleComplete("FAILED")}
              className="w-full py-3 px-5 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Simulate Cancelled / Failed Payment</span>
            </button>
          </div>

          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Server-to-Server Order Status Verification Enabled</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PhonePeSandboxPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5F2FA] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#5F259F]" />
        </div>
      }
    >
      <PhonePeSandboxContent />
    </Suspense>
  );
}
