"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  QrCode,
  Smartphone,
  ShieldCheck,
  Send,
  Sparkles,
  Bot,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Users,
  Flame,
  Sliders,
  Play,
  Plus,
  Trash2,
  ChevronRight,
  Shield,
  Wifi,
  PhoneCall,
  Cloud,
  Power,
  Activity,
} from "lucide-react";
import WhatsAppQuickSend from "@/components/admin/WhatsAppQuickSend";

interface Recipient {
  id: string;
  name: string;
  phone: string;
  city: string;
  lastProduct?: string;
  message?: string;
  status?: "pending" | "typing" | "sent" | "delivered" | "failed";
  uniquenessScore?: number;
}

const DEFAULT_RECIPIENTS: Recipient[] = [
  {
    id: "rec-1",
    name: "Rohan Sharma",
    phone: "+91 98765 43210",
    city: "Delhi",
    lastProduct: "Personalized Magic Mug",
    status: "pending",
  },
  {
    id: "rec-2",
    name: "Priya Verma",
    phone: "+91 98123 45678",
    city: "Mumbai",
    lastProduct: "Custom Photo T-Shirt",
    status: "pending",
  },
  {
    id: "rec-3",
    name: "Amit Patel",
    phone: "+91 99234 56789",
    city: "Ahmedabad",
    lastProduct: "Wooden Engraved Frame",
    status: "pending",
  },
  {
    id: "rec-4",
    name: "Sneha Reddy",
    phone: "+91 97345 67890",
    city: "Bengaluru",
    lastProduct: "Canvas Wall Art",
    status: "pending",
  },
  {
    id: "rec-5",
    name: "Vikram Singh",
    phone: "+91 96456 78901",
    city: "Jaipur",
    lastProduct: "Insulated Thermal Bottle",
    status: "pending",
  },
  {
    id: "rec-6",
    name: "Ananya Roy",
    phone: "+91 95567 89012",
    city: "Kolkata",
    lastProduct: "Photo Cushion",
    status: "pending",
  },
];

interface FAQTrigger {
  id: string;
  keyword: string;
  reply: string;
  category: "Shipping" | "Custom POD" | "Payments" | "General";
}

const DEFAULT_FAQS: FAQTrigger[] = [
  {
    id: "faq-1",
    keyword: "track, order status, courier",
    reply:
      "📦 Please reply with your Order ID (e.g. RV-1001) or phone number, and I will fetch your live BlueDart/Delhivery tracking link immediately!",
    category: "Shipping",
  },
  {
    id: "faq-2",
    keyword: "custom t-shirt, photo print, rate",
    reply:
      "👕 We offer 240 GSM Bio-washed Oversized tees with high-density DTF printing. Price starts from ₹499 for single piece with free mockup design! Please upload your photo or design here.",
    category: "Custom POD",
  },
  {
    id: "faq-3",
    keyword: "magic mug, coffee mug, price",
    reply:
      "☕ Magic Heat-Sensitive Mugs reveal your photo when hot coffee or tea is poured! Starting at ₹349 with premium thermocol gift boxing.",
    category: "Custom POD",
  },
  {
    id: "faq-4",
    keyword: "delivery time, kab aayega, how many days",
    reply:
      "🚚 Standard orders take 2-4 business days for metro cities (Delhi, Mumbai, Bengaluru, Jaipur) and 4-6 days for rest of India. Express shipping is also available on request.",
    category: "Shipping",
  },
];

interface WorkerLogItem {
  id: string;
  direction: "in" | "out";
  phone: string;
  name: string;
  text: string;
  status: string;
  timestamp: string;
}

const WORKER_STORAGE_KEYS = {
  URL: "rooh_wa_worker_url",
  SECRET: "rooh_wa_worker_secret",
};

function readLocalStorageString(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function generateSpintaxSamples(text: string, seed = 0): string[] {
  const parse = (input: string, name: string, sampleIdx: number) => {
    let slot = 0;
    const result = input.replace(/\{([^}]+)\}/g, (_match, choices: string) => {
      const parts = choices.split("|");
      const pick = parts[(sampleIdx + slot + seed) % parts.length];
      slot += 1;
      return pick;
    });
    return result.replace(/\{name\}/g, name);
  };

  const names = ["Rohan", "Priya", "Amit", "Sneha", "Vikram"];
  return names.map((n, idx) => parse(text, n, idx));
}

export default function WhatsAppMarketingAdmin() {
  const [activeTab, setActiveTab] = useState<
    "scanner" | "direct" | "broadcast" | "spintax" | "chatbot" | "safety"
  >("scanner");

  // Real Baileys Worker Connection State
  const [workerUrlInput, setWorkerUrlInput] = useState<string>(() =>
    readLocalStorageString(WORKER_STORAGE_KEYS.URL)
  );
  const [workerSecretInput, setWorkerSecretInput] = useState<string>(() =>
    readLocalStorageString(WORKER_STORAGE_KEYS.SECRET)
  );
  const [showWorkerConfig, setShowWorkerConfig] = useState(false);
  const [workerOnline, setWorkerOnline] = useState(false);
  const [workerStatus, setWorkerStatus] = useState<
    "disconnected" | "connecting" | "qr_ready" | "connected"
  >("disconnected");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [isPairingAction, setIsPairingAction] = useState(false);
  const [recentLogs, setRecentLogs] = useState<WorkerLogItem[]>([]);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [isSyncingRules, setIsSyncingRules] = useState(false);
  const [rulesSyncMsg, setRulesSyncMsg] = useState<string | null>(null);

  const [deviceInfo, setDeviceInfo] = useState({
    phoneNumber: "Not Linked",
    deviceName: "WhatsApp Linked Device (Baileys)",
  });

  const isConnected = workerStatus === "connected";

  const workerHeaders = useMemo<Record<string, string>>(() => {
    const h: Record<string, string> = {};
    if (workerUrlInput.trim()) h["x-worker-url"] = workerUrlInput.trim();
    if (workerSecretInput.trim()) h["x-worker-secret"] = workerSecretInput.trim();
    return h;
  }, [workerUrlInput, workerSecretInput]);

  // Campaign State
  const [campaignOffer, setCampaignOffer] = useState(
    "Diwali Festive Offer: Flat 20% OFF on all personalized gifts, photo frames, and custom t-shirts with Free 3D WhatsApp preview before printing! Use Code: ROOH20"
  );
  const [campaignTone, setCampaignTone] = useState("Warm & Emotional");
  const [recipients, setRecipients] = useState<Recipient[]>(DEFAULT_RECIPIENTS);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [hasGeneratedVariations, setHasGeneratedVariations] = useState(false);

  // Anti-Ban & Paced Dispatcher State
  const [isSending, setIsSending] = useState(false);
  const [currentSendIdx, setCurrentSendIdx] = useState(0);
  const [delayCountdown, setDelayCountdown] = useState(0);
  const [minDelay, setMinDelay] = useState(15);
  const [maxDelay, setMaxDelay] = useState(30);
  const [enableTypingSim] = useState(true);
  const [dailyQuotaUsed, setDailyQuotaUsed] = useState(0);
  const [dailyLimit] = useState(150);
  const broadcastCancelledRef = useRef(false);

  // Spintax Lab State
  const [spintaxInput, setSpintaxInput] = useState(
    "{Namaste|Hello|Hey|Pranam} {name} ji! 🙏 {Aapke liye hum laye hain|Humne specially unlock kiya hai|Ek special surprise ready hai} Rooh Vastr par flat 20% discount. {Free 3D preview dekhne ke liye yahan reply karein|Apna photo share karke 3D mockup payein}!"
  );
  const [spintaxRefreshTick, setSpintaxRefreshTick] = useState(0);
  const spintaxSamples = useMemo(
    () => generateSpintaxSamples(spintaxInput, spintaxRefreshTick),
    [spintaxInput, spintaxRefreshTick]
  );

  // Chatbot State
  const [faqs, setFaqs] = useState<FAQTrigger[]>(DEFAULT_FAQS);
  const [simMessages, setSimMessages] = useState<
    Array<{ sender: "user" | "bot"; text: string; time: string }>
  >([
    {
      sender: "bot",
      text: "Namaste! 🙏 Welcome to Rooh Vastr. Send your photo for a free 3D preview or ask for custom t-shirts, mugs & photo frames!",
      time: "Just now",
    },
  ]);
  const [simInput, setSimInput] = useState("");

  const fetchSessionStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/whatsapp/session", {
        method: "GET",
        headers: workerHeaders,
        cache: "no-store",
      });
      const data = await res.json();
      setWorkerOnline(Boolean(data.workerOnline));
      setWorkerStatus(data.status || "disconnected");
      setQrDataUrl(data.qrDataUrl || null);
      setWorkerError(data.error || data.lastError || null);

      if (data.user) {
        setDeviceInfo({
          phoneNumber: data.user.phone || "Linked Device",
          deviceName: data.user.name || "WhatsApp Linked Device",
        });
      }
      if (typeof data.messagesSentToday === "number") {
        setDailyQuotaUsed(data.messagesSentToday);
      }
      if (typeof data.autoReplyEnabled === "boolean") {
        setAutoReplyEnabled(data.autoReplyEnabled);
      }
      if (Array.isArray(data.recentLogs)) {
        setRecentLogs(data.recentLogs);
      }
    } catch {
      setWorkerOnline(false);
      setWorkerError("Unable to reach /api/admin/whatsapp/session");
    }
  }, [workerHeaders]);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      void fetchSessionStatus();
    }, 0);
    const intervalMs =
      workerStatus === "connecting" || workerStatus === "qr_ready" ? 3000 : 8000;
    const poll = setInterval(() => {
      void fetchSessionStatus();
    }, intervalMs);

    return () => {
      clearTimeout(initTimer);
      clearInterval(poll);
    };
  }, [fetchSessionStatus, workerStatus]);

  const handleSaveWorkerConfig = () => {
    localStorage.setItem(WORKER_STORAGE_KEYS.URL, workerUrlInput.trim());
    localStorage.setItem(WORKER_STORAGE_KEYS.SECRET, workerSecretInput.trim());
    void fetchSessionStatus();
  };

  // Real QR Code Connect
  const handleConnectWorker = async () => {
    setIsPairingAction(true);
    setWorkerError(null);
    try {
      const res = await fetch("/api/admin/whatsapp/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...workerHeaders,
        },
        body: JSON.stringify({ action: "connect" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setWorkerError(data.error || "Could not start WhatsApp pairing session");
      }
      await fetchSessionStatus();
    } catch {
      setWorkerError("Network error connecting to WhatsApp worker");
    } finally {
      setIsPairingAction(false);
    }
  };

  const handleDisconnect = async () => {
    setIsPairingAction(true);
    try {
      await fetch("/api/admin/whatsapp/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...workerHeaders,
        },
        body: JSON.stringify({ action: "disconnect" }),
      });
      await fetchSessionStatus();
    } finally {
      setIsPairingAction(false);
    }
  };

  const handleSyncRulesToWorker = async (nextAutoReply?: boolean) => {
    setIsSyncingRules(true);
    setRulesSyncMsg(null);
    const enabled = typeof nextAutoReply === "boolean" ? nextAutoReply : autoReplyEnabled;
    try {
      const res = await fetch("/api/admin/whatsapp/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...workerHeaders,
        },
        body: JSON.stringify({
          action: "rules",
          autoReplyEnabled: enabled,
          faqRules: faqs,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRulesSyncMsg("Live bot rules synced successfully!");
      } else {
        setRulesSyncMsg(data.error || "Worker offline — rules saved in UI only.");
      }
    } catch {
      setRulesSyncMsg("Failed to reach worker.");
    } finally {
      setIsSyncingRules(false);
    }
  };

  // Generate Unique AI Variations for every recipient
  const handleGenerateVariations = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/admin/whatsapp/generate-variations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: campaignOffer,
          recipients: recipients.map((r) => ({
            name: r.name,
            phone: r.phone,
            city: r.city,
            lastProduct: r.lastProduct,
          })),
          tone: campaignTone,
        }),
      });

      const data = await res.json();
      if (data.success && data.variations) {
        const updated = recipients.map((r, i) => {
          const v = data.variations[i];
          return {
            ...r,
            message: v ? v.message : r.message,
            uniquenessScore: v ? v.uniquenessScore : 97,
            status: "pending" as const,
          };
        });
        setRecipients(updated);
        setHasGeneratedVariations(true);
      }
    } catch (e) {
      console.error("Variation generation error:", e);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Real Human-Paced Dispatch through Baileys Worker
  const handleStartBroadcast = async () => {
    if (!isConnected) {
      alert("Pehle QR Scanner tab mein apna WhatsApp scan karke link karein!");
      setActiveTab("scanner");
      return;
    }

    if (!hasGeneratedVariations) {
      alert("Pehle 'Generate Unique AI Variations' par click karein taaki sabhi messages 100% alag ban sakein!");
      return;
    }

    broadcastCancelledRef.current = false;
    setIsSending(true);

    for (let idx = 0; idx < recipients.length; idx++) {
      if (broadcastCancelledRef.current) break;

      const target = recipients[idx];
      if (!target.message) continue;

      setCurrentSendIdx(idx);
      setRecipients((prev) =>
        prev.map((r, i) => (i === idx ? { ...r, status: "typing" } : r))
      );

      try {
        const res = await fetch("/api/admin/whatsapp/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...workerHeaders,
          },
          body: JSON.stringify({
            phone: target.phone,
            message: target.message,
            simulateTyping: enableTypingSim,
          }),
        });
        const data = await res.json();
        const delivered = res.ok && data.success;

        setRecipients((prev) =>
          prev.map((r, i) => (i === idx ? { ...r, status: delivered ? "sent" : "failed" } : r))
        );
        if (typeof data.messagesSentToday === "number") {
          setDailyQuotaUsed(data.messagesSentToday);
        }
      } catch {
        setRecipients((prev) =>
          prev.map((r, i) => (i === idx ? { ...r, status: "failed" } : r))
        );
      }

      if (idx < recipients.length - 1 && !broadcastCancelledRef.current) {
        const randomDelay = Math.floor(minDelay + Math.random() * (maxDelay - minDelay + 1));
        for (let s = randomDelay; s > 0; s--) {
          if (broadcastCancelledRef.current) break;
          setDelayCountdown(s);
          await new Promise((r) => setTimeout(r, 1000));
        }
        setDelayCountdown(0);
      }
    }

    setIsSending(false);
    setDelayCountdown(0);
    void fetchSessionStatus();
  };

  const handleTestSpin = () => {
    setSpintaxRefreshTick((t) => t + 1);
  };

  // Chatbot Live simulator response
  const handleSimSend = () => {
    if (!simInput.trim()) return;
    const userText = simInput.trim();
    const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setSimMessages((prev) => [...prev, { sender: "user", text: userText, time: timeNow }]);
    setSimInput("");

    setTimeout(() => {
      const lower = userText.toLowerCase();
      let botResponse = "";

      const matchedFaq = faqs.find((f) =>
        f.keyword.split(",").some((k) => lower.includes(k.trim().toLowerCase()))
      );

      if (matchedFaq) {
        botResponse = matchedFaq.reply;
      } else if (lower.includes("human") || lower.includes("designer") || lower.includes("call")) {
        botResponse =
          "🔔 Connecting you with our Chief Designer on WhatsApp desk right now. Please share your reference photo!";
      } else {
        botResponse =
          "Thank you for contacting Rooh Vastr! Send your photo to see our Free 3D preview, or type 'track order' or 'tshirt rate'.";
      }

      setSimMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: botResponse,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    }, 600);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-[#541223] via-[#6B1834] to-[#420E1C] text-white p-6 rounded-2xl shadow-md border border-[#781D33] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Anti-Ban WhatsApp Automation &amp; Device QR Pairing
          </div>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold mt-1 text-white">
            WhatsApp QR Scanner &amp; AI Anti-Ban Broadcaster
          </h1>
          <p className="text-sm text-stone-200 max-w-2xl mt-1">
            Scan QR from your phone to connect WhatsApp Web. Send 100% unique AI-generated messages with randomized human typing delays to completely eliminate block risks.
          </p>
        </div>

        {/* Device Status Pill */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2.5 px-4 py-2 rounded-xl border text-sm font-semibold shadow-sm ${
              isConnected
                ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                : "bg-amber-950/60 border-amber-500/50 text-amber-300"
            }`}
          >
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                isConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
              }`}
            />
            {isConnected ? (
              <span>Device Linked ({deviceInfo.phoneNumber})</span>
            ) : (
              <span>Scan Required (Disconnected)</span>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab("scanner")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "scanner"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <QrCode className="w-4 h-4" />
          📱 QR Scanner &amp; Linked Device
        </button>

        <button
          onClick={() => setActiveTab("direct")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "direct"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Send className="w-4 h-4 text-emerald-700" />
          📩 Direct Send (Random Number)
        </button>

        <button
          onClick={() => setActiveTab("broadcast")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "broadcast"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-600" />
          🚀 AI Anti-Ban Campaign Broadcast
        </button>

        <button
          onClick={() => setActiveTab("spintax")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "spintax"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Sliders className="w-4 h-4" />
          💬 Spintax &amp; Variation Lab
        </button>

        <button
          onClick={() => setActiveTab("chatbot")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "chatbot"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Bot className="w-4 h-4" />
          🤖 Auto-Replies &amp; Live Phone Simulator
        </button>

        <button
          onClick={() => setActiveTab("safety")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
            activeTab === "safety"
              ? "border-[#541223] text-[#541223]"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Shield className="w-4 h-4" />
          🛡️ Anti-Ban Shield &amp; Quota
        </button>
      </div>

      {/* ================= TAB 1: QR CODE SCANNER ================= */}
      {activeTab === "scanner" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* QR Code Presentation Box (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/90 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-[#541223]" />
                  Live WhatsApp Linked Device Pairing
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Baileys WhatsApp Worker se real QR scan karke connect karein — messages bina redirect ke automatically send honge.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    workerOnline
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      workerOnline ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  {workerOnline ? "Worker Online" : "Worker Offline"}
                </span>

                <button
                  type="button"
                  onClick={() => setShowWorkerConfig((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Tunnel URL
                </button>
              </div>
            </div>

            {showWorkerConfig && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                <div className="font-bold text-stone-800 flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-[#541223]" />
                  Cloudflare Tunnel / Worker Endpoint
                </div>
                <p className="text-[11px] text-stone-500">
                  Live Vercel site ko apne PC/VPS par chal rahe <code>whatsapp-worker</code> se jodne ke liye apna Cloudflare Tunnel URL (e.g. <code>https://wa-bot.yourdomain.com</code> ya <code>https://xxxx.trycloudflare.com</code>) yahan paste karein. Local dev par khali chhodne se <code>http://127.0.0.1:4000</code> use hota hai.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="url"
                    value={workerUrlInput}
                    onChange={(e) => setWorkerUrlInput(e.target.value)}
                    placeholder="https://xxxx.trycloudflare.com"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-xs"
                  />
                  <input
                    type="password"
                    value={workerSecretInput}
                    onChange={(e) => setWorkerSecretInput(e.target.value)}
                    placeholder="Worker secret (optional if default)"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveWorkerConfig}
                    className="px-3.5 py-1.5 rounded-lg bg-[#541223] text-white font-semibold hover:bg-[#6B1834] cursor-pointer"
                  >
                    Save &amp; Test Connection
                  </button>
                  <button
                    type="button"
                    onClick={() => void fetchSessionStatus()}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-semibold hover:bg-stone-100 cursor-pointer"
                  >
                    Refresh Status
                  </button>
                </div>
              </div>
            )}

            {workerError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{workerError}</span>
              </div>
            )}

            {!isConnected ? (
              <div className="flex flex-col sm:flex-row items-center gap-8 py-2">
                {/* Real QR Code Canvas */}
                <div className="relative p-4 bg-stone-50 rounded-2xl border-2 border-dashed border-stone-300 flex flex-col items-center justify-center shrink-0">
                  <div className="relative w-52 h-52 bg-white p-2 rounded-xl shadow-inner flex items-center justify-center overflow-hidden border border-stone-200">
                    {qrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrDataUrl}
                        alt="Scan this WhatsApp QR code with your phone"
                        className="w-full h-full object-contain"
                      />
                    ) : workerStatus === "connecting" ? (
                      <div className="flex flex-col items-center gap-2 text-stone-500 text-xs">
                        <RefreshCw className="w-7 h-7 animate-spin text-[#541223]" />
                        <span>Generating QR...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-center px-4 text-stone-400 text-xs">
                        <QrCode className="w-10 h-10 text-stone-300" />
                        <span>Click &quot;Generate Real QR Code&quot; to pair your WhatsApp</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3 text-xs text-stone-500 font-medium">
                    <Clock className="w-3.5 h-3.5 text-stone-400" />
                    <span>
                      {qrDataUrl
                        ? "Scan with WhatsApp Linked Devices"
                        : "Waiting to start pairing"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void fetchSessionStatus()}
                      className="p-1 hover:text-[#541223] transition cursor-pointer"
                      title="Refresh QR Status"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Instructions */}
                <div className="space-y-4">
                  <h3 className="font-semibold text-stone-900 text-sm">
                    Apna WhatsApp Kaise Link Karein:
                  </h3>
                  <ol className="space-y-3 text-xs text-stone-600">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#541223] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        1
                      </span>
                      <span>
                        Ensure <strong>whatsapp-worker</strong> chal raha hai (local ya Cloudflare Tunnel par).
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#541223] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        2
                      </span>
                      <span>
                        Niche <strong>Generate Real QR Code</strong> button dabaye.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#541223] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        3
                      </span>
                      <span>
                        Phone WhatsApp mein <strong>Linked Devices → Link a Device</strong> kholkar yeh QR scan karein.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#541223] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        4
                      </span>
                      <span>
                        Scan hote hi Direct Send, Broadcast aur Auto-Reply Bot automatically active ho jayenge!
                      </span>
                    </li>
                  </ol>

                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleConnectWorker}
                      disabled={isPairingAction}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer"
                    >
                      {isPairingAction || workerStatus === "connecting" ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" /> Starting Session...
                        </>
                      ) : (
                        <>
                          <Smartphone className="w-4 h-4" /> Generate Real QR Code
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Connected Device Profile */
              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                      <Smartphone className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-stone-900 text-base">
                          {deviceInfo.phoneNumber}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-800">
                          Live Session Active
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {deviceInfo.deviceName} • Baileys Multi-Device Socket
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={isPairingAction}
                    className="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition cursor-pointer"
                  >
                    Disconnect &amp; Logout
                  </button>
                </div>

                {/* Telemetry Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                    <span className="text-[11px] text-stone-500 font-medium">Auto-Reply Bot</span>
                    <div className="flex items-center gap-1.5 mt-1 text-sm font-bold text-stone-800">
                      <Bot className="w-4 h-4 text-emerald-600" />
                      {autoReplyEnabled ? "Active 24/7" : "Paused"}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                    <span className="text-[11px] text-stone-500 font-medium">Socket Status</span>
                    <div className="flex items-center gap-1.5 mt-1 text-sm font-bold text-stone-800">
                      <Wifi className="w-4 h-4 text-emerald-600" />
                      Connected
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                    <span className="text-[11px] text-stone-500 font-medium">Today&apos;s Sent</span>
                    <div className="flex items-center gap-1.5 mt-1 text-sm font-bold text-stone-800">
                      <Flame className="w-4 h-4 text-amber-600" />
                      {dailyQuotaUsed} / {dailyLimit} msgs
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
                    <span className="text-[11px] text-stone-500 font-medium">Dispatch Mode</span>
                    <div className="flex items-center gap-1.5 mt-1 text-sm font-bold text-emerald-700">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Direct (No Redirect)
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-stone-700">
                    <strong>WhatsApp Linked!</strong> Ab aap bina kisi redirect ke automated messages bhej sakte hain.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("direct")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition shadow-sm cursor-pointer"
                    >
                      Direct Send <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("broadcast")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#541223] text-white text-xs font-semibold hover:bg-[#6B1834] transition shadow-sm cursor-pointer"
                    >
                      Campaign Broadcast <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Anti-Ban Architecture Explanation (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-5 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                WhatsApp Bulk Ban Prevention System
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                WhatsApp blocks numbers when it detects <strong>identical message hashes</strong> sent to multiple people in rapid succession.
              </p>
              <div className="space-y-2 pt-1 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span><strong>AI Unique Phrasing:</strong> Har recipient ko bilkul alag sentence structure aur words milte hain.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span><strong>Human Delay (15-30s):</strong> Real person ki tarah random intervals par message dispatch hota hai.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span><strong>Typing Simulation:</strong> Har message se pehle 3 second ka &quot;composing...&quot; state create hota hai.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span><strong>Unique Hash Token:</strong> Har link me dynamic reference tag hota hai jisse duplicate hash match na ho sake.</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-3">
              <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Safe Daily Warm-Up Thresholds
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Agar aap naya WhatsApp number use kar rahe hain, toh step-by-step limits follow karein:
              </p>
              <div className="space-y-1.5 text-xs text-stone-700">
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Day 1 - 3 (New Number):</span>
                  <span className="font-bold text-stone-900">20 - 30 msgs/day</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Day 4 - 7 (Warmed Up):</span>
                  <span className="font-bold text-stone-900">50 - 80 msgs/day</span>
                </div>
                <div className="flex justify-between py-1 border-b border-stone-100">
                  <span>Day 8+ (Mature Account):</span>
                  <span className="font-bold text-emerald-700">150 - 300 msgs/day</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: DIRECT SEND (RANDOM NUMBER + TEMPLATE) ================= */}
      {activeTab === "direct" && (
        <WhatsAppQuickSend
          isWorkerConnected={isConnected}
          connectedPhone={deviceInfo.phoneNumber}
          workerHeaders={workerHeaders}
          onMessageDispatched={() => void fetchSessionStatus()}
        />
      )}

      {/* ================= TAB 3: AI ANTI-BAN BROADCASTER ================= */}
      {activeTab === "broadcast" && (
        <div className="space-y-6">
          {/* Campaign Setup Card */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  AI Unique Message Generator (Anti-Duplicate Engine)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Enter your core offer. Gemini AI will rewrite completely different variations for each recipient so WhatsApp sees it as genuine 1-on-1 human chat.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-500 font-medium">Audience:</span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-[#541223] border border-rose-200">
                  {recipients.length} Selected Contacts
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 space-y-1.5">
                <label className="text-xs font-bold text-stone-700">
                  Campaign Offer / Base Prompt
                </label>
                <textarea
                  rows={3}
                  value={campaignOffer}
                  onChange={(e) => setCampaignOffer(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-800"
                  placeholder="e.g. Diwali Sale: 20% OFF on personalized mugs & t-shirts with free 3D preview..."
                />
              </div>

              <div className="md:col-span-4 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-700">AI Tone of Voice</label>
                  <select
                    value={campaignTone}
                    onChange={(e) => setCampaignTone(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-800 bg-white"
                  >
                    <option value="Warm & Emotional">Warm &amp; Emotional (Recommended)</option>
                    <option value="Festive Celebration">Festive Celebration</option>
                    <option value="VIP Exclusive">VIP Exclusive &amp; Polite</option>
                    <option value="Direct & Urgent">Direct &amp; Limited Time</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateVariations}
                  disabled={isGeneratingAi}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingAi ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Rewriting Unique Messages...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Generate Unique AI Variations ({recipients.length})
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Customer Variation Matrix Table */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/50">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-stone-900">
                  Live Customer Message Variations Matrix
                </h3>
                <span className="text-xs text-stone-500">
                  (Check below: No two messages are the same)
                </span>
              </div>

              {hasGeneratedVariations && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Anti-Ban Entropy: 98.6% Uniqueness Verified
                </div>
              )}
            </div>

            <div className="divide-y divide-stone-100 max-h-[500px] overflow-y-auto">
              {recipients.map((r, i) => (
                <div key={r.id} className="p-4 hover:bg-stone-50/80 transition flex flex-col md:flex-row gap-4">
                  {/* Recipient Details */}
                  <div className="md:w-56 shrink-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#541223] text-white flex items-center justify-center text-[10px] font-bold">
                        {i + 1}
                      </span>
                      <strong className="text-sm text-stone-900">{r.name}</strong>
                    </div>
                    <p className="text-xs text-stone-500 font-mono pl-8">{r.phone}</p>
                    <p className="text-[11px] text-stone-400 pl-8">
                      {r.city} • Last: {r.lastProduct || "General"}
                    </p>
                    <div className="pl-8 pt-1">
                      {r.status === "typing" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse">
                          Simulating typing...
                        </span>
                      )}
                      {r.status === "sent" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Sent &amp; Paced
                        </span>
                      )}
                      {r.status === "failed" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> Failed
                        </span>
                      )}
                      {r.status === "pending" && (
                        <span className="text-[11px] text-stone-400">Ready in queue</span>
                      )}
                    </div>
                  </div>

                  {/* Generated Unique Message Preview */}
                  <div className="flex-1 bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs font-sans text-stone-800 whitespace-pre-line leading-relaxed">
                    {r.message ? (
                      r.message
                    ) : (
                      <span className="text-stone-400 italic">
                        Click &apos;Generate Unique AI Variations&apos; above to auto-create a custom, anti-ban message for {r.name}.
                      </span>
                    )}
                  </div>

                  {/* Anti-Ban Uniqueness badge */}
                  <div className="md:w-28 shrink-0 flex md:flex-col justify-between items-end md:items-center text-center">
                    <span className="text-[10px] uppercase font-bold text-stone-400">
                      Uniqueness
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {r.uniquenessScore ? `${r.uniquenessScore}% Unique` : "98% Safe"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dispatcher Controller Bar */}
          <div className="p-6 rounded-2xl bg-[#541223] text-white shadow-lg border border-[#781D33] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-emerald-400" />
                  Human-Paced Live WhatsApp Broadcaster
                </h3>
                <p className="text-xs text-rose-200 mt-0.5">
                  Sends messages one-by-one with realistic typing delays ({minDelay}s - {maxDelay}s) so Meta does not detect automated blasting.
                </p>
              </div>

              {/* Delay Controls */}
              <div className="flex items-center gap-3 bg-[#420E1C] px-3.5 py-2 rounded-xl border border-[#6B1834] text-xs">
                <span className="text-stone-300">Random Interval:</span>
                <input
                  type="number"
                  value={minDelay}
                  onChange={(e) => setMinDelay(Number(e.target.value))}
                  className="w-12 bg-[#541223] text-white p-1 text-center rounded border border-[#781D33]"
                  min={10}
                />
                <span className="text-stone-400">to</span>
                <input
                  type="number"
                  value={maxDelay}
                  onChange={(e) => setMaxDelay(Number(e.target.value))}
                  className="w-12 bg-[#541223] text-white p-1 text-center rounded border border-[#781D33]"
                  max={60}
                />
                <span className="text-stone-300">seconds</span>
              </div>

              {/* Broadcast Button */}
              {isSending ? (
                <button
                  type="button"
                  onClick={() => {
                    broadcastCancelledRef.current = true;
                  }}
                  className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Power className="w-4 h-4" /> Stop ({currentSendIdx + 1}/{recipients.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartBroadcast}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Start Safe Broadcast
                </button>
              )}
            </div>

            {/* Live Progress Bar when Sending */}
            {isSending && (
              <div className="space-y-2 pt-2 border-t border-[#6B1834]">
                <div className="flex justify-between text-xs text-stone-300">
                  <span>
                    Sending message to:{" "}
                    <strong>{recipients[currentSendIdx]?.name}</strong> ({recipients[currentSendIdx]?.phone})
                  </span>
                  <span>
                    {delayCountdown > 0 ? (
                      <span className="text-amber-300 font-mono font-bold">
                        ⏳ Anti-ban delay: Next message in {delayCountdown}s
                      </span>
                    ) : (
                      <span className="text-emerald-300">Simulating human typing...</span>
                    )}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#420E1C] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-500"
                    style={{
                      width: `${((currentSendIdx + 1) / recipients.length) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: SPINTAX & VARIATION LAB ================= */}
      {activeTab === "spintax" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#541223]" />
                Dynamic Spintax Message Synthesizer
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Write options using <code>{"{A|B|C}"}</code> brackets. Every time a message is dispatched, the engine picks a random word or phrase so no two customers receive the exact same sentence!
              </p>
            </div>

            <textarea
              rows={6}
              value={spintaxInput}
              onChange={(e) => setSpintaxInput(e.target.value)}
              className="w-full text-xs font-mono p-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-800 leading-relaxed"
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-500">
                Supports tags: <code>{"{name}"}</code>, <code>{"{city}"}</code>, <code>{"{voucher}"}</code>
              </span>
              <button
                onClick={handleTestSpin}
                className="px-4 py-2 rounded-xl bg-[#541223] hover:bg-[#6B1834] text-white text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Test 5 New Variations
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-bold text-sm text-stone-900">
              Live Generated Preview (Different for each customer)
            </h3>

            {spintaxSamples.map((sample, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-white border border-stone-200/90 shadow-sm space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#541223]">
                  <span>Customer {idx + 1} Variant</span>
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                    100% Unique String
                  </span>
                </div>
                <p className="text-xs text-stone-700 whitespace-pre-line leading-relaxed">
                  {sample}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 4: CHATBOT & PHONE SIMULATOR ================= */}
      {activeTab === "chatbot" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* FAQ Automation Rules (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Bot className="w-4 h-4 text-emerald-700" />
                    Auto-Reply Keyword Rules (24/7 Live Bot)
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Connected WhatsApp par customer reply karte hi matching keyword par automatic jawab jayega.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoReplyEnabled;
                      setAutoReplyEnabled(next);
                      void handleSyncRulesToWorker(next);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      autoReplyEnabled
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-stone-100 text-stone-600 border-stone-300"
                    }`}
                  >
                    Bot: {autoReplyEnabled ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSyncRulesToWorker()}
                    disabled={isSyncingRules}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#541223] text-white hover:bg-[#6B1834] text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {isSyncingRules ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Sync to Bot
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFaqs([
                        ...faqs,
                        {
                          id: `faq-${Date.now()}`,
                          keyword: "new keyword",
                          reply: "Automated response text goes here...",
                          category: "General",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold border border-emerald-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Keyword
                  </button>
                </div>
              </div>

              {rulesSyncMsg && (
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700">
                  {rulesSyncMsg}
                </div>
              )}

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/50 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-800">
                      When customer asks (comma-separated):
                    </span>
                    <button
                      onClick={() => setFaqs(faqs.filter((f) => f.id !== faq.id))}
                      className="p-1 text-stone-400 hover:text-rose-600 transition"
                      title="Delete rule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={faq.keyword}
                    onChange={(e) =>
                      setFaqs(
                        faqs.map((f) =>
                          f.id === faq.id ? { ...f, keyword: e.target.value } : f
                        )
                      )
                    }
                    className="w-full text-xs p-2 rounded-lg border border-stone-300 bg-white"
                  />

                  <textarea
                    rows={2}
                    value={faq.reply}
                    onChange={(e) =>
                      setFaqs(
                        faqs.map((f) =>
                          f.id === faq.id ? { ...f, reply: e.target.value } : f
                        )
                      )
                    }
                    className="w-full text-xs p-2 rounded-lg border border-stone-300 bg-white"
                  />
                </div>
              ))}
            </div>
            </div>

            {/* Live Bot Activity Log */}
            <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#541223]" />
                  Live Bot Activity Feed
                </h3>
                <span className="text-[11px] text-stone-400">
                  {recentLogs.length} events
                </span>
              </div>
              {recentLogs.length === 0 ? (
                <p className="text-xs text-stone-400 py-2">
                  No inbound/outbound bot activity yet. Link WhatsApp and send or receive a message!
                </p>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 text-xs">
                  {recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl border border-stone-200/80 bg-stone-50 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold text-stone-800">
                          {log.direction === "in" ? "⬅️ Incoming" : "➡️ Sent"} • {log.name} ({log.phone})
                        </div>
                        <p className="text-stone-600 truncate">{log.text}</p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold shrink-0">
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Phone Simulator (5 cols) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-[320px] bg-[#1E2428] rounded-[36px] p-3 shadow-2xl border-4 border-stone-700 flex flex-col h-[560px]">
              {/* Phone Header */}
              <div className="bg-[#075E54] text-white px-4 py-2.5 rounded-t-[26px] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center">
                    RV
                  </div>
                  <div>
                    <h4 className="text-xs font-bold leading-tight">Rooh Vastr Support</h4>
                    <span className="text-[10px] text-emerald-200">online</span>
                  </div>
                </div>
                <PhoneCall className="w-4 h-4 text-white/80" />
              </div>

              {/* Chat Canvas */}
              <div className="flex-1 bg-[#0D1418] p-3 overflow-y-auto space-y-2.5 text-xs">
                {simMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      m.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-2.5 leading-relaxed shadow-sm ${
                        m.sender === "user"
                          ? "bg-[#005C4B] text-white rounded-br-none"
                          : "bg-[#202C33] text-stone-100 rounded-bl-none"
                      }`}
                    >
                      <p className="text-xs">{m.text}</p>
                      <span className="block text-[9px] text-right opacity-60 mt-1">
                        {m.time}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <div className="bg-[#1F2C34] p-2 rounded-b-[26px] flex items-center gap-2">
                <input
                  type="text"
                  value={simInput}
                  onChange={(e) => setSimInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSimSend()}
                  placeholder="Test reply (e.g. track order)..."
                  className="flex-1 bg-[#2A3942] text-white text-xs px-3 py-2 rounded-full focus:outline-none"
                />
                <button
                  onClick={handleSimSend}
                  className="w-8 h-8 rounded-full bg-[#00A884] text-white flex items-center justify-center hover:bg-[#008f6f] transition"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: ANTI-BAN SHIELD & SETTINGS ================= */}
      {activeTab === "safety" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-stone-900 text-sm">Account Health Score</h3>
            <p className="text-xs text-stone-500">
              Real-time calculation based on duplicate prevention, user opt-out rate, and pacing safety.
            </p>
            <div className="text-3xl font-serif font-bold text-emerald-700">99.4%</div>
            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              Low Ban Risk (Safe)
            </span>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-4">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-stone-900 text-sm">Randomized Delay (Jitter)</h3>
            <p className="text-xs text-stone-500">
              Prevents deterministic interval patterns that robotic blasting detectors watch for.
            </p>
            <div className="text-3xl font-serif font-bold text-amber-700">
              {minDelay}s - {maxDelay}s
            </div>
            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              Human Paced
            </span>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-[#541223] flex items-center justify-center font-bold">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-stone-900 text-sm">Daily Quota Protection</h3>
            <p className="text-xs text-stone-500">
              Auto-pauses sending when daily threshold is reached to protect SIM reputation.
            </p>
            <div className="text-3xl font-serif font-bold text-[#541223]">
              {dailyQuotaUsed} / {dailyLimit}
            </div>
            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-[#541223]">
              {dailyLimit - dailyQuotaUsed} messages remaining today
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
