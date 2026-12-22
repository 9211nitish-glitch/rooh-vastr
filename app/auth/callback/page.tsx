"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

const GMAIL_SESSION_KEY = "rooh_gmail_user_v1";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/account";
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";
  const [status, setStatus] = useState("Completing Google Sign-In...");
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    const finishOAuth = async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (data?.authenticated && data?.user?.email) {
          const payload = {
            email: String(data.user.email).toLowerCase(),
            name: String(data.user.name || data.user.email.split("@")[0]),
            avatar: String(data.user.avatar || ""),
            provider: String(data.user.provider || "google"),
            signedInAt: new Date().toISOString(),
          };
          localStorage.setItem(GMAIL_SESSION_KEY, JSON.stringify(payload));
          window.dispatchEvent(new Event("rooh-auth-changed"));
          if (active) {
            setStatus(`Signed in as ${payload.email}. Redirecting...`);
          }
        } else if (active) {
          setHasError(true);
          setStatus("Could not verify Google session. Redirecting back...");
        }
      } catch {
        if (active) {
          setHasError(true);
          setStatus("Network error finishing sign-in. Redirecting...");
        }
      }
      setTimeout(() => {
        if (active) {
          router.replace(nextPath);
          router.refresh();
        }
      }, 500);
    };
    void finishOAuth();
    return () => {
      active = false;
    };
  }, [nextPath, router]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-stone-200 p-8 max-w-sm w-full text-center space-y-4 shadow-lg">
        <div className="w-12 h-12 rounded-2xl bg-[#6D1835]/10 text-[#6D1835] flex items-center justify-center mx-auto">
          {hasError ? (
            <AlertCircle className="w-6 h-6 text-rose-600" />
          ) : status.includes("Signed in as") ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          ) : (
            <Loader2 className="w-6 h-6 animate-spin" />
          )}
        </div>
        <h1 className="font-serif text-xl font-bold text-[#242124]">Rooh Vastr</h1>
        <p className="text-xs text-stone-600">{status}</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs text-stone-500">
          Completing sign-in...
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
