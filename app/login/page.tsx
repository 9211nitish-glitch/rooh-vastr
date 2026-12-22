"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Bike,
  ShieldCheck,
  KeyRound,
} from "lucide-react";

const GMAIL_SESSION_KEY = "rooh_gmail_user_v1";
const PATRON_SESSION_KEY = "rooh_patron_user_v1";

function safeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

function CustomerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirectPath(searchParams.get("redirect"));
  const initialAuthError = searchParams.get("authError");

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialAuthError);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const checkExisting = async () => {
      try {
        const gmailRaw = localStorage.getItem(GMAIL_SESSION_KEY);
        const patronRaw = localStorage.getItem(PATRON_SESSION_KEY);
        if (gmailRaw || patronRaw) {
          router.replace(redirectTo);
          return;
        }
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (data?.authenticated && data?.user?.email) {
          localStorage.setItem(
            GMAIL_SESSION_KEY,
            JSON.stringify({
              email: data.user.email,
              name: data.user.name,
              avatar: data.user.avatar || "",
              provider: data.user.provider || "google",
              signedInAt: new Date().toISOString(),
            })
          );
          window.dispatchEvent(new Event("rooh-auth-changed"));
          router.replace(redirectTo);
        }
      } catch {
        // Stay on login page
      }
    };
    const t = setTimeout(() => void checkExisting(), 0);
    return () => clearTimeout(t);
  }, [redirectTo, router]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError("Please enter both your email/ID and password.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          email: normalizedEmail,
          password,
          name: name.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.user) {
        setError(data?.error || "Authentication failed.");
        return;
      }

      localStorage.setItem(
        PATRON_SESSION_KEY,
        JSON.stringify({
          name: data.user.name || normalizedEmail.split("@")[0],
          email: data.user.email,
          signedInAt: new Date().toISOString(),
        })
      );
      window.dispatchEvent(new Event("rooh-auth-changed"));
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-12 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200/90 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#6D1835]">
            Rooh Vastr Account
          </p>
          <h1 className="font-serif text-2xl font-bold text-[#242124]">
            {mode === "signin" ? "Sign In to Continue" : "Create Your Account"}
          </h1>
          <p className="text-xs text-stone-500">
            {redirectTo === "/checkout"
              ? "Please sign in with Google (Gmail) or your ID & Password to place your order. Your cart and address stay saved."
              : "Track orders, save bespoke designs, and checkout faster."}
          </p>
        </div>

        {/* Direct Google OAuth 2.0 Login */}
        <a
          href={`/api/auth/google?next=${encodeURIComponent(redirectTo)}`}
          className="w-full py-3 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 hover:border-[#6D1835] text-[#242124] text-xs font-bold flex items-center justify-center gap-2.5 shadow-2xs transition"
        >
          <span className="w-5 h-5 rounded-full bg-rose-50 text-rose-600 font-extrabold flex items-center justify-center">
            G
          </span>
          <span>Continue with Google (Gmail)</span>
        </a>

        <div className="flex items-center gap-3 text-[11px] text-stone-400">
          <div className="flex-1 h-px bg-stone-200" />
          <span>OR WITH ID &amp; PASSWORD</span>
          <div className="flex-1 h-px bg-stone-200" />
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === "signin" ? "bg-white text-[#6D1835] shadow-2xs" : "text-stone-500"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === "signup" ? "bg-white text-[#6D1835] shadow-2xs" : "text-stone-500"
            }`}
          >
            New Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  placeholder="Nitish Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
              Email / User ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-bold uppercase text-stone-600">
                Password
              </label>
              <Link
                href="/reset-password"
                className="text-[11px] font-semibold text-[#6D1835] hover:underline flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" /> Reset via Gmail
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-70"
          >
            <span>
              {loading
                ? "Authenticating..."
                : mode === "signin"
                ? "Sign In & Continue"
                : "Create Account"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-stone-100 grid grid-cols-2 gap-2 text-[11px]">
          <Link
            href="/delivery"
            className="py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-100"
          >
            <Bike className="w-3.5 h-3.5" /> Delivery Partner
          </Link>
          <Link
            href="/admin/login"
            className="py-2 px-3 rounded-xl bg-stone-100 border border-stone-200 text-stone-700 font-bold flex items-center justify-center gap-1.5 hover:bg-stone-200"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Admin Portal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs text-stone-500">
          Loading sign-in...
        </div>
      }
    >
      <CustomerLoginContent />
    </Suspense>
  );
}
