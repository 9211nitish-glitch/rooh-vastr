"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bike,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Radio,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { DeliveryPartner, DispatchOrderRecord } from "@/lib/delivery/partners-store";
import PorterLiveMap from "@/components/tracking/PorterLiveMap";
import { formatPrice } from "@/lib/utils";
import { PorterTrackingStatus } from "@/lib/shipping/porter";

const PARTNER_SESSION_KEY = "rooh_delivery_partner_session_v1";
const GMAIL_SESSION_KEY = "rooh_gmail_user_v1";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function DeliveryPartnerAppPage() {
  const [partner, setPartner] = useState<DeliveryPartner | null>(null);
  const [authTab, setAuthTab] = useState<"login" | "join">("login");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPin, setLoginPin] = useState("");

  // Registration form
  const [joinName, setJoinName] = useState("");
  const [joinEmail, setJoinEmail] = useState("");
  const [joinPhone, setJoinPhone] = useState("");
  const [joinVehicleType, setJoinVehicleType] = useState("2-Wheeler Bike");
  const [joinVehicleNo, setJoinVehicleNo] = useState("");
  const [joinPin, setJoinPin] = useState("1234");

  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard state
  const [orders, setOrders] = useState<DispatchOrderRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isGpsLive, setIsGpsLive] = useState(false);
  const [currentGps, setCurrentGps] = useState<{ lat: number; lng: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const watchIdRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchAssignedOrders = useCallback(async (activePartner: DeliveryPartner) => {
    setIsRefreshing(true);
    try {
      const serverOrders: DispatchOrderRecord[] = [];
      const res = await fetch(
        `/api/delivery/location?partnerId=${encodeURIComponent(activePartner.id)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.orders)) {
          serverOrders.push(...data.orders);
        }
      }

      // Also merge any same-browser Admin assigned orders stored in localStorage
      try {
        const raw = localStorage.getItem("rooh_orders");
        if (raw) {
          const parsed = JSON.parse(raw) as Array<{
            id: string;
            customer_name: string;
            customer_phone: string;
            shipping_address: string;
            pincode?: string;
            grand_total: number;
            payment_method: string;
            payment_status: string;
            status: string;
            assigned_partner_id?: string;
            assigned_partner_email?: string;
            assigned_partner_name?: string;
            dispatch_mode?: "self" | "partner" | "porter";
            ready_to_deliver?: boolean;
            items?: Array<{ name: string; quantity?: number }>;
            porter_booking?: DispatchOrderRecord["booking"] | null;
          }>;
          const seen = new Set(serverOrders.map((o) => o.orderId));
          parsed.forEach((o) => {
            const belongsToPartner =
              o.assigned_partner_id === activePartner.id ||
              (o.assigned_partner_email &&
                o.assigned_partner_email.toLowerCase() === activePartner.email.toLowerCase());
            if (belongsToPartner && o.ready_to_deliver && o.porter_booking && !seen.has(o.id)) {
              serverOrders.push({
                orderId: o.id,
                customerName: o.customer_name,
                customerPhone: o.customer_phone,
                shippingAddress: o.shipping_address,
                pincode: o.pincode,
                itemsSummary:
                  o.items?.map((i) => `${i.name} x${i.quantity || 1}`).join(", ") || "Rooh Vastr Order",
                grandTotal: o.grand_total,
                paymentMethod: o.payment_method,
                paymentStatus: o.payment_status,
                dispatchMode: o.dispatch_mode || "partner",
                readyToDeliver: true,
                assignedPartnerId: activePartner.id,
                assignedPartnerName: activePartner.name,
                assignedPartnerPhone: activePartner.phone,
                assignedPartnerEmail: activePartner.email,
                booking: o.porter_booking,
                updatedAt: o.porter_booking.updatedAt,
              });
            }
          });
        }
      } catch {
        // ignore local merge error
      }

      setOrders(serverOrders);
      if (serverOrders.length > 0 && !selectedOrderId) {
        setSelectedOrderId(serverOrders[0].orderId);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [selectedOrderId]);

  // Restore saved partner or Gmail OAuth session
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const saved = localStorage.getItem(PARTNER_SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as DeliveryPartner;
          if (parsed?.id) {
            setPartner(parsed);
            void fetchAssignedOrders(parsed);
            return;
          }
        }
        const gmailRaw = localStorage.getItem(GMAIL_SESSION_KEY);
        if (gmailRaw) {
          const g = JSON.parse(gmailRaw) as { email?: string; name?: string };
          if (g?.email) {
            const res = await fetch(
              `/api/delivery/partners?email=${encodeURIComponent(g.email)}`
            );
            const data = await res.json();
            if (data?.partner) {
              setPartner(data.partner);
              localStorage.setItem(PARTNER_SESSION_KEY, JSON.stringify(data.partner));
              void fetchAssignedOrders(data.partner);
            } else {
              // Pre-fill registration form with verified Gmail
              setAuthTab("join");
              setJoinEmail(g.email);
              setJoinName(g.name || "");
            }
          }
        }
      } catch {
        // Ignore session restore error
      }
    }, 0);
    return () => clearTimeout(t);
  }, [fetchAssignedOrders]);

  const handleGoogleGmailLogin = async () => {
    setAuthError(null);
    if (!supabase) {
      setAuthError("Supabase client unavailable. Use Email/Phone login below or register directly.");
      return;
    }
    setAuthLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/delivery")}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) {
        setAuthError(
          `Gmail OAuth notice: ${error.message}. Aap neeche apne Gmail + Vehicle PIN se bhi direct login / join kar sakte hain.`
        );
      }
    } catch {
      setAuthError("Google OAuth start nahi ho paya — neeche Gmail/Phone se sign in karein.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePartnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const id = loginIdentifier.trim();
    if (!id) {
      setAuthError("Apna Gmail ya 10-digit Mobile number daalein.");
      return;
    }
    setAuthLoading(true);
    try {
      const isEmail = id.includes("@");
      const url = isEmail
        ? `/api/delivery/partners?email=${encodeURIComponent(id)}`
        : `/api/delivery/partners?phone=${encodeURIComponent(id)}`;
      const res = await fetch(url);
      const data = await res.json();
      const found = data?.partner as DeliveryPartner | null;
      if (!found) {
        setAuthError(
          "Partner account nahi mila. 'New Partner Join' tab se 30 sec mein apna Rider account banayein."
        );
        return;
      }
      if (found.status === "suspended") {
        setAuthError("Aapka Delivery Partner account Admin dwara hold par hai.");
        return;
      }
      if (loginPin && found.pinCodeAccess && loginPin.trim() !== found.pinCodeAccess) {
        setAuthError("Galat Rider PIN. Apna 4-digit PIN check karein.");
        return;
      }
      setPartner(found);
      localStorage.setItem(PARTNER_SESSION_KEY, JSON.stringify(found));
      window.dispatchEvent(new Event("rooh-auth-changed"));
      await fetchAssignedOrders(found);
      showToast(`Welcome back, ${found.name}!`);
    } catch {
      setAuthError("Login check karte waqt network error aayi.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleJoinPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!joinName.trim() || !joinPhone.trim() || !joinEmail.trim()) {
      setAuthError("Name, Gmail aur 10-digit Phone number zaroori hai.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch("/api/delivery/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: joinName.trim(),
          email: joinEmail.trim().toLowerCase(),
          phone: joinPhone.trim(),
          vehicleType: joinVehicleType,
          vehicleNumber: joinVehicleNo.trim() || "DL Rider EV",
          pinCodeAccess: joinPin.trim() || "1234",
          status: "active",
          isOnline: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.partner) {
        setAuthError(data?.error || "Registration failed.");
        return;
      }
      const created = data.partner as DeliveryPartner;
      setPartner(created);
      localStorage.setItem(PARTNER_SESSION_KEY, JSON.stringify(created));

      // Mirror into Admin Users & Roles localStorage for unified staff view
      try {
        const existingUsers = JSON.parse(localStorage.getItem("rooh_admin_users") || "[]");
        if (Array.isArray(existingUsers)) {
          const withoutDup = existingUsers.filter(
            (u: { email?: string }) => u.email?.toLowerCase() !== created.email.toLowerCase()
          );
          localStorage.setItem(
            "rooh_admin_users",
            JSON.stringify([
              ...withoutDup,
              {
                id: created.id,
                name: created.name,
                email: created.email,
                role: "Delivery Partner",
                lastLogin: "Joined via Delivery App",
                status: "Active",
              },
            ])
          );
        }
      } catch {
        // ignore admin user mirror error
      }

      await fetchAssignedOrders(created);
      showToast("Delivery Partner account ready! Aap ab orders pick & deliver kar sakte hain.");
    } catch {
      setAuthError("Registration ke dauran error aayi.");
    } finally {
      setAuthLoading(false);
    }
  };

  const pushLiveGpsUpdate = useCallback(
    async (
      lat: number,
      lng: number,
      explicitOrder?: DispatchOrderRecord,
      explicitStatus?: PorterTrackingStatus,
      note?: string
    ) => {
      if (!partner) return;
      setCurrentGps({ lat, lng });

      await fetch("/api/delivery/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: partner.id, name: partner.name, lat, lng, isOnline: true }),
      }).catch(() => null);

      const targetOrder =
        explicitOrder ||
        orders.find(
          (o) =>
            o.orderId === selectedOrderId ||
            (o.booking.status !== "delivered" && o.booking.status !== "cancelled")
        );

      if (targetOrder) {
        const res = await fetch("/api/delivery/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: targetOrder.orderId,
            assignedPartnerId: partner.id,
            assignedPartnerName: partner.name,
            assignedPartnerPhone: partner.phone,
            assignedPartnerEmail: partner.email,
            riderVehicle: partner.vehicleNumber,
            vehicleType: partner.vehicleType,
            dispatchMode: "partner",
            status: explicitStatus || targetOrder.booking.status,
            lat,
            lng,
            note,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.order) {
            setOrders((prev) =>
              prev.map((item) =>
                item.orderId === data.order.orderId ? data.order : item
              )
            );
            // Also sync rooh_orders if running on same device
            try {
              const raw = localStorage.getItem("rooh_orders");
              if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                  const mapped = parsed.map((o: { id: string; status: string }) =>
                    o.id === data.order.orderId
                      ? {
                          ...o,
                          status:
                            data.booking.status === "delivered"
                              ? "delivered"
                              : data.booking.status === "order_picked_up" ||
                                data.booking.status === "on_the_way"
                              ? "shipped"
                              : o.status,
                          porter_booking: data.booking,
                        }
                      : o
                  );
                  localStorage.setItem("rooh_orders", JSON.stringify(mapped));
                }
              }
            } catch {
              // ignore
            }
          }
        }
      }
    },
    [partner, orders, selectedOrderId]
  );

  // Toggle continuous live GPS tracking while rider is delivering
  const toggleLiveGps = () => {
    if (isGpsLive) {
      if (watchIdRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = null;
      setIsGpsLive(false);
      showToast("Live GPS broadcast paused.");
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("Device GPS unavailable — manual status taps still track progress.");
      return;
    }

    setIsGpsLive(true);
    showToast("Live GPS active! Customer map ab aapki real-time location dekh raha hai.");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void pushLiveGpsUpdate(
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5))
        );
      },
      () => {
        showToast("GPS permission deny hui — browser location allow karein.");
        setIsGpsLive(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        void pushLiveGpsUpdate(
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5))
        );
      },
      undefined,
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleOrderStepAction = async (
    order: DispatchOrderRecord,
    nextStatus: PorterTrackingStatus,
    labelNote: string
  ) => {
    let lat = currentGps?.lat;
    let lng = currentGps?.lng;
    if (!lat && typeof navigator !== "undefined" && navigator.geolocation) {
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (p) => {
            lat = Number(p.coords.latitude.toFixed(5));
            lng = Number(p.coords.longitude.toFixed(5));
            resolve();
          },
          () => resolve(),
          { enableHighAccuracy: true, timeout: 3500 }
        );
      });
    }

    if (typeof lat === "number" && typeof lng === "number") {
      await pushLiveGpsUpdate(lat, lng, order, nextStatus, labelNote);
    } else {
      const res = await fetch("/api/delivery/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.orderId,
          assignedPartnerId: partner?.id,
          assignedPartnerName: partner?.name,
          assignedPartnerPhone: partner?.phone,
          assignedPartnerEmail: partner?.email,
          riderVehicle: partner?.vehicleNumber,
          vehicleType: partner?.vehicleType,
          dispatchMode: "partner",
          status: nextStatus,
          forceInterpolate: true,
          note: labelNote,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.order) {
          setOrders((prev) =>
            prev.map((item) => (item.orderId === data.order.orderId ? data.order : item))
          );
        }
      }
    }

    if (nextStatus === "order_picked_up" || nextStatus === "on_the_way") {
      if (!isGpsLive) toggleLiveGps();
    }
    showToast(`Order ${order.orderId}: ${labelNote}`);
  };

  const handleLogout = async () => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined") {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    setIsGpsLive(false);
    setPartner(null);
    localStorage.removeItem(PARTNER_SESSION_KEY);
    localStorage.removeItem(GMAIL_SESSION_KEY);
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    window.dispatchEvent(new Event("rooh-auth-changed"));
  };

  if (!partner) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] py-10 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-14 h-14 rounded-2xl bg-[#6D1835] text-white flex items-center justify-center mx-auto shadow-md">
              <Bike className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#242124]">
              Rooh Vastr Delivery App
            </h1>
            <p className="text-xs text-stone-500">
              Delivery Partners ke liye dedicated mobile portal — orders pick karein, live GPS share karein aur customer drop tak deliver karein.
            </p>
          </div>

          {/* Direct Gmail (Google OAuth) Sign In */}
          <button
            type="button"
            onClick={handleGoogleGmailLogin}
            disabled={authLoading}
            className="w-full py-3 px-4 rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-[#242124] shadow-xs flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <GoogleIcon />
            <span>Continue with Gmail (Google Sign-In)</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-stone-200" />
            <span className="shrink mx-3 text-[10px] uppercase tracking-widest text-stone-400 font-bold">
              ya Rider Credentials use karein
            </span>
            <div className="flex-grow border-t border-stone-200" />
          </div>

          <div className="grid grid-cols-2 p-1 rounded-2xl bg-stone-100 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setAuthError(null);
              }}
              className={`py-2 rounded-xl transition cursor-pointer ${
                authTab === "login"
                  ? "bg-white text-[#6D1835] shadow-xs"
                  : "text-stone-500 hover:text-[#242124]"
              }`}
            >
              Partner Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("join");
                setAuthError(null);
              }}
              className={`py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 ${
                authTab === "join"
                  ? "bg-white text-[#6D1835] shadow-xs"
                  : "text-stone-500 hover:text-[#242124]"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> New Partner Join
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {authError}
            </div>
          )}

          {authTab === "login" ? (
            <form onSubmit={handlePartnerLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Gmail Address or 10-digit Mobile
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. rohit.delivery@roohvastr.in or 9811044210"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  4-Digit Rider PIN
                </label>
                <input
                  type="password"
                  maxLength={6}
                  placeholder="e.g. 1234"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs focus:outline-none focus:ring-1 focus:ring-[#6D1835]"
                />
                <p className="text-[10px] text-stone-400 mt-1">
                  Demo Rider: <span className="font-mono">9811044210</span> · PIN: <span className="font-mono">1234</span>
                </p>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-[#6D1835] hover:bg-[#521026] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                {authLoading ? "Signing in..." : "Open Delivery Partner Dashboard"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoinPartner} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aman Kumar"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Gmail Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="aman@gmail.com"
                    value={joinEmail}
                    onChange={(e) => setJoinEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit WhatsApp #"
                    value={joinPhone}
                    onChange={(e) => setJoinPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-stone-700 mb-1">Vehicle</label>
                  <select
                    value={joinVehicleType}
                    onChange={(e) => setJoinVehicleType(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-[11px]"
                  >
                    <option>2-Wheeler Bike</option>
                    <option>Scooter / EV</option>
                    <option>Mini Van</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-700 mb-1">Plate #</label>
                  <input
                    type="text"
                    placeholder="DL 01 AB 1234"
                    value={joinVehicleNo}
                    onChange={(e) => setJoinVehicleNo(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-[11px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-700 mb-1">4-Digit PIN</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={joinPin}
                    onChange={(e) => setJoinPin(e.target.value.replace(/[^\d]/g, ""))}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-[#FAF7F2] text-[11px] font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                {authLoading ? "Creating Partner ID..." : "Join as Rooh Vastr Delivery Partner"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const activeOrder =
    orders.find((o) => o.orderId === selectedOrderId) || orders[0] || null;

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Partner Mobile App Header */}
        <div className="bg-white rounded-3xl border border-stone-200 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#6D1835] text-white flex items-center justify-center shadow-xs">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-lg sm:text-xl font-bold text-[#242124]">
                  {partner.name}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Delivery Partner
                </span>
              </div>
              <p className="text-[11px] text-stone-500 flex flex-wrap items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {partner.email}
                </span>
                <span>•</span>
                <span>{partner.vehicleType} ({partner.vehicleNumber})</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleLiveGps}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer ${
                isGpsLive
                  ? "bg-emerald-600 text-white"
                  : "bg-stone-100 hover:bg-emerald-50 text-stone-700 border border-stone-200"
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isGpsLive ? "animate-pulse" : ""}`} />
              <span>{isGpsLive ? "Live GPS ON" : "Start Live GPS"}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchAssignedOrders(partner)}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 cursor-pointer"
              title="Refresh assigned orders"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-rose-50 text-stone-500 hover:text-rose-700 cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {toast && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-md flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {currentGps && (
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-900 flex items-center justify-between">
            <span>
              Live Rider GPS Streaming: <span className="font-mono">{currentGps.lat}, {currentGps.lng}</span>
            </span>
            <span className="text-emerald-700 font-bold">Auto-Synced to Customer Map</span>
          </div>
        )}

        {/* Assigned Orders */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
            <ShieldCheck className="w-10 h-10 text-stone-300 mx-auto" />
            <h2 className="font-serif text-lg font-bold text-[#242124]">
              Abhi koi assigned order queue mein nahi hai
            </h2>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Jab Admin `/admin/orders` mein kisi order ko <strong>Ready to Deliver → Assign Delivery Partner</strong> par click karke aapko assign karenge, woh yahan turant show hoga.
            </p>
            <div className="pt-2">
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D1835] hover:underline"
              >
                Admin Orders Desk kholein &rarr;
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {orders.map((ord) => (
                <button
                  key={ord.orderId}
                  type="button"
                  onClick={() => setSelectedOrderId(ord.orderId)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
                    activeOrder?.orderId === ord.orderId
                      ? "bg-[#6D1835] text-white border-[#6D1835]"
                      : "bg-white text-stone-700 border-stone-200 hover:border-[#6D1835]"
                  }`}
                >
                  {ord.orderId} • {ord.booking.statusLabel}
                </button>
              ))}
            </div>

            {activeOrder && (
              <div className="space-y-4">
                {/* Active Order Pickup/Drop Card */}
                <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-4 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D1835]">
                        Assigned Delivery • {activeOrder.orderId}
                      </span>
                      <h2 className="font-serif text-xl font-bold text-[#242124]">
                        {activeOrder.customerName}
                      </h2>
                      <p className="text-xs text-stone-600 mt-0.5 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#6D1835] shrink-0 mt-0.5" />
                        <span>{activeOrder.shippingAddress}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
                        {activeOrder.paymentMethod === "cod" ? "Collect Cash (COD)" : "Prepaid Online"}
                      </span>
                      <span className="font-serif text-xl font-bold text-[#6D1835]">
                        {activeOrder.paymentMethod === "cod"
                          ? formatPrice(activeOrder.grandTotal)
                          : "₹0 (Paid)"}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-stone-700 bg-[#FAF7F2] p-3 rounded-xl border border-stone-200/80">
                    <strong>Items:</strong> {activeOrder.itemsSummary}
                  </div>

                  {/* Quick Call & Google Maps Turn-by-Turn */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={`tel:${activeOrder.customerPhone.replace(/[^\d+]/g, "")}`}
                      className="py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call Customer ({activeOrder.customerPhone})</span>
                    </a>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${activeOrder.booking.dropPoint.lat},${activeOrder.booking.dropPoint.lng}&travelmode=two_wheeler`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-4 rounded-xl bg-[#242124] hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Open Turn-by-Turn Navigation</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* 1-Tap Delivery Workflow Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleOrderStepAction(
                          activeOrder,
                          "order_picked_up",
                          `${partner.name} picked up order from Rooh Vastr Studio`
                        )
                      }
                      className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition ${
                        activeOrder.booking.status === "order_picked_up"
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200"
                      }`}
                    >
                      <PackageCheck className="w-4 h-4" />
                      <span>1. Order Picked Up</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleOrderStepAction(
                          activeOrder,
                          "on_the_way",
                          `${partner.name} is on the way with live GPS tracking`
                        )
                      }
                      className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition ${
                        activeOrder.booking.status === "on_the_way"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200"
                      }`}
                    >
                      <Navigation className="w-4 h-4" />
                      <span>2. Out For Delivery (Live GPS)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleOrderStepAction(
                          activeOrder,
                          "delivered",
                          `Delivered successfully by ${partner.name}`
                        )
                      }
                      className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition ${
                        activeOrder.booking.status === "delivered"
                          ? "bg-[#6D1835] text-white border-[#6D1835]"
                          : "bg-stone-900 hover:bg-black text-white border-stone-900"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>3. Mark Delivered</span>
                    </button>
                  </div>
                </div>

                {/* Live Route Map Preview */}
                <PorterLiveMap
                  booking={activeOrder.booking}
                  onRefresh={() => void fetchAssignedOrders(partner)}
                  isRefreshing={isRefreshing}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
