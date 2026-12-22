"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, CheckCircle2, AlertCircle, KeyRound, ArrowLeft } from "lucide-react";
import { supabase, isSupabaseReady } from "@/lib/supabase/client";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRecoveryMode = searchParams.get("mode") === "update";

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [updatedDone, setUpdatedDone] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    const checkSession = async () => {
      const { data } = await client.auth.getSession();
      if (data.session?.user && isRecoveryMode) {
        setHasRecoverySession(true);
      }
    };
    const t = setTimeout(() => void checkSession(), 0);

    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (isRecoveryMode && session?.user)) {
        setHasRecoverySession(true);
      }
    });

    return () => {
      clearTimeout(t);
      sub.subscription.unsubscribe();
    };
  }, [isRecoveryMode]);

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentMessage(null);

    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      setError("Please enter your registered Gmail address.");
      return;
    }
    if (!normalized.endsWith("@gmail.com") && !normalized.endsWith("@googlemail.com")) {
      setError(
        "Password reset is restricted exclusively to verified Gmail accounts (@gmail.com)."
      );
      return;
    }

    if (!isSupabaseReady || !supabase) {
      setError("Supabase Auth is not configured on this server.");
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        "/reset-password?mode=update"
      )}`;
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(normalized, {
        redirectTo,
      });
      if (resetErr) {
        setError(resetErr.message || "Could not send password reset email.");
        return;
      }
      setSentMessage(
        `Reset link sent to ${normalized}. Open your Gmail inbox and click the secure recovery link to set a new password.`
      );
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  };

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
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updErr) {
        setError(updErr.message || "Failed to update password.");
        return;
      }
      setUpdatedDone(true);
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch {
      setError("Error updating password.");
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
            {hasRecoverySession ? "Set New Password" : "Reset Password via Gmail"}
          </h1>
          <p className="text-xs text-stone-500">
            {hasRecoverySession
              ? "Your Gmail recovery link is verified. Choose a strong new password."
              : "For account security, passwords can only be reset via your registered @gmail.com inbox."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {sentMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{sentMessage}</span>
          </div>
        )}

        {updatedDone ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
            Password updated! Redirecting to Sign In...
          </div>
        ) : hasRecoverySession ? (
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
              {loading ? "Updating Password..." : "Save New Password"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSendResetEmail} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">
                Registered Gmail Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="yourname@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:border-[#6D1835]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#6D1835] hover:bg-[#521327] text-white text-xs font-bold cursor-pointer disabled:opacity-70"
            >
              {loading ? "Sending Gmail Reset Link..." : "Send Reset Link to Gmail"}
            </button>
          </form>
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
