"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, AlertCircle, Bike } from "lucide-react";

export default function AdminLoginPage() {
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get("authError");
    if (authErr) {
      const t = setTimeout(() => setError(authErr), 0);
      return () => clearTimeout(t);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-stone-200/80 p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#4F1026]/10 mb-4 border border-[#4F1026]/20">
            <Shield className="w-8 h-8 text-[#4F1026]" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#242124] tracking-wide">
            ROOH VASTR
          </h1>
          <p className="text-xs uppercase tracking-widest text-[#8A4D56] font-semibold mt-1">
            Staff &amp; Admin Portal
          </p>
          <p className="text-xs text-stone-500 mt-2">
            Sign in with your authorized Admin Gmail account to access the store console.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <a
            href="/api/auth/google?intent=admin"
            className="w-full py-3.5 px-4 rounded-xl bg-[#4F1026] hover:bg-[#3D0C1D] text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition shadow-md hover:shadow-lg"
          >
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-white text-rose-600 font-extrabold text-xs">
              G
            </span>
            <span>Continue with Admin Gmail</span>
          </a>

          <Link
            href="/delivery"
            className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Bike className="w-4 h-4" />
            <span>Delivery Partner Login / Join (/delivery)</span>
          </Link>
        </div>

        <div className="mt-6 pt-5 border-t border-stone-100 text-center text-[11px] text-stone-400">
          Protected by verified Google OAuth &amp; HMAC-signed session cookies.
        </div>
      </div>
    </div>
  );
}
