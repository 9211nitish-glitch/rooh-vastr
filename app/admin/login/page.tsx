"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, ArrowRight, AlertCircle, KeyRound, Bike } from "lucide-react";
import { supabase, isSupabaseReady } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [loading, setLoading] = useState(false);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [error, setError] = useState("");

  // Complete Gmail OAuth admin sign-in when redirected back from /auth/callback
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") !== "1" || !supabase) return;

    const verifyGmailAdmin = async () => {
      setGmailLoading(true);
      try {
        const { data } = await supabase!.auth.getSession();
        const accessToken = data.session?.access_token;
        if (!accessToken) {
          setError("Gmail session not found. Please try signing in again.");
          return;
        }
        const res = await fetch("/api/admin/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
        });
        const result = await res.json();
        if (res.ok && result.success) {
          router.push("/admin");
          router.refresh();
        } else if (result.redirectTo === "/delivery") {
          router.push("/delivery");
        } else {
          setError(result.error || "Gmail not authorized for Admin console.");
        }
      } catch {
        setError("Failed to verify Gmail login.");
      } finally {
        setGmailLoading(false);
      }
    };

    void verifyGmailAdmin();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError("Please enter the admin security passcode");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error || "Invalid authorization credentials");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to authenticate");
    } finally {
      setLoading(false);
    }
  };

  const handleGmailLogin = async () => {
    setError("");
    if (!isSupabaseReady || !supabase) {
      setError("Google OAuth is not configured on this environment.");
      return;
    }
    setGmailLoading(true);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            "/admin/login?gmail=1"
          )}`,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message || "Unable to launch Gmail login.");
      }
    } catch {
      setError("Could not connect to Google Sign-In.");
    } finally {
      setGmailLoading(false);
    }
  };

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
            Staff & Admin Portal
          </p>
          <p className="text-xs text-stone-500 mt-2">
            Secure boundary. Authorization required to access store CRM and operations.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
              Admin Passcode / Secret Key
            </label>
            <div className="relative">
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter secret passcode..."
                className="w-full px-4 py-3 pl-10 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#4F1026] focus:border-transparent transition"
                autoFocus
              />
              <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            </div>
            <p className="text-[11px] text-stone-400 mt-1.5">
              Default operational key: <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-600">RoohAdmin@2026</code>
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#4F1026] hover:bg-[#3D0C1D] text-white font-medium py-3 px-4 rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
          >
            {loading ? (
              <span>Verifying authorization...</span>
            ) : (
              <>
                <span>Access Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] text-stone-400">
          <div className="flex-1 h-px bg-stone-200" />
          <span>OR</span>
          <div className="flex-1 h-px bg-stone-200" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleGmailLogin}
            disabled={gmailLoading}
            className="w-full py-2.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-[#242124] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <span className="font-extrabold text-rose-600 text-sm">G</span>
            <span>{gmailLoading ? "Connecting Gmail..." : "Continue with Gmail (Staff)"}</span>
          </button>

          <Link
            href="/delivery"
            className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Bike className="w-4 h-4" />
            <span>Delivery Partner Login / Join (/delivery)</span>
          </Link>
        </div>

        <div className="mt-6 pt-5 border-t border-stone-100 text-center text-[11px] text-stone-400">
          Protected by server-side session tokens &amp; IP audit logging.
        </div>
      </div>
    </div>
  );
}
