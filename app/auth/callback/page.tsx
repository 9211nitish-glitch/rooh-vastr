"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { Loader2, CheckCircle2 } from "lucide-react";

const GMAIL_SESSION_KEY = "rooh_gmail_user_v1";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/account";
  const [status, setStatus] = useState("Completing Gmail Sign-In...");

  useEffect(() => {
    let active = true;
    const finishOAuth = async () => {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          const user = data?.session?.user;
          if (user?.email) {
            const payload = {
              email: user.email.toLowerCase(),
              name:
                (user.user_metadata?.full_name as string) ||
                (user.user_metadata?.name as string) ||
                user.email.split("@")[0],
              avatar: (user.user_metadata?.avatar_url as string) || "",
              provider: "google",
              signedInAt: new Date().toISOString(),
            };
            localStorage.setItem(GMAIL_SESSION_KEY, JSON.stringify(payload));
            if (active) {
              setStatus(`Signed in as ${payload.email}. Redirecting...`);
            }
          }
        }
      } catch {
        // Fallback to clean redirect
      }
      setTimeout(() => {
        if (active) {
          router.replace(nextPath.startsWith("/") ? nextPath : "/account");
        }
      }, 650);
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
          {status.includes("Redirecting") ? (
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
