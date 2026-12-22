"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, CheckCircle2, AlertCircle, KeyRound, ArrowLeft } from "lucide-react";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRecoveryMode = searchParams.get("mode") === "update";
  const verifiedEmail = searchParams.get("email") || "";
  const initialAuthError = searchParams.get("authError");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialAuthError);
  const [updatedDone, setUpdatedDone] = useState(false);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setError(data?.error || "Failed to update password.");
        return;
      }

      if (data?.email) {
        localStorage.setItem(
          "rooh_patron_user_v1",
          JSON.stringify({
            name: String(data.email).split("@")[0],
            email: data.email,
            signedInAt: new Date().toISOString(),
          })
        );
        window.dispatchEvent(new Event("rooh-auth-changed"));
      }
      setUpdatedDone(true);
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-12 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200/90 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#6D1835]/10 text-[#6D1835] flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#242124]">
            {isRecoveryMode ? "Set New Password" : "Reset Password via Gmail"}
          </h1>
          <p className="text-xs text-stone-500 leading-relaxed">
            {isRecoveryMode
              ? `Verified Gmail (${verifiedEmail || "Google account"}). Enter your new password below.`
              : "For account security, password reset is unlocked strictly after verifying ownership of your Gmail account via Google Sign-In."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {updatedDone ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Password updated cleanly! Redirecting to Sign In...</span>
          </div>
        ) : isRecoveryMode ? (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer disabled:opacity-70"
            >
              {loading ? "Saving New Password..." : "Save New Password"}
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <a
              href="/api/auth/google?intent=reset"
              className="w-full py-3.5 px-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 hover:border-[#6D1835] text-[#242124] text-xs font-bold flex items-center justify-center gap-2.5 shadow-xs transition"
            >
              <span className="w-5 h-5 rounded-full bg-rose-50 text-rose-600 font-extrabold flex items-center justify-center">
                G
              </span>
              <span>Verify Gmail via Google to Reset Password</span>
            </a>
            <p className="text-[11px] text-center text-stone-400">
              No OTP delay — Google verifies your Gmail ownership immediately.
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-stone-100 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#6D1835]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs text-stone-500">
          Loading password recovery...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
