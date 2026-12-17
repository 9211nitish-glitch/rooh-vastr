"use client";

import React, { useState, useMemo } from "react";
import {
  Send,
  Phone,
  FileText,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Plus,
  Trash2,
  History,
  RotateCcw,
  RefreshCw,
  User,
  AlertCircle,
  BookmarkPlus,
  Bot,
  CheckCircle2,
} from "lucide-react";

export interface WhatsAppTemplate {
  id: string;
  title: string;
  category: string;
  body: string;
  isCustom?: boolean;
}

interface DirectSendLog {
  id: string;
  phone: string;
  displayPhone: string;
  name: string;
  templateTitle: string;
  message: string;
  sentAt: string;
}

interface WhatsAppQuickSendProps {
  isWorkerConnected?: boolean;
  connectedPhone?: string;
  workerHeaders?: Record<string, string>;
  onMessageDispatched?: () => void;
}

const STORAGE_KEYS = {
  CUSTOM_TEMPLATES: "rooh_wa_custom_templates",
  DIRECT_HISTORY: "rooh_wa_direct_history",
};

const DEFAULT_DIRECT_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: "tpl-inquiry-followup",
    title: "Custom Gift Inquiry Follow-up",
    category: "Sales",
    body: "Namaste {name}! 🙏\n\nThank you for reaching out to *Rooh Vastr* (Wear Your Story. Gift Your Feelings.).\n\nHum aapke personalized gift / custom printing design ke liye *Free 3D Mockup Preview* ready kar sakte hain. Bas apni photo ya design idea yahan share karein!\n\nWarm regards,\nTeam Rooh Vastr ✨",
  },
  {
    id: "tpl-3d-preview",
    title: "3D Design Preview Ready",
    category: "Custom POD",
    body: "Namaste {name}! 🎨\n\nAapke custom product ka *3D Design Preview* ready ho gaya hai!\n\nKripaya check karke batayein agar aapko ismein koi changes chahiye ya hum ise final printing ke liye process karein.\n\nBest wishes,\nRooh Vastr Design Desk 🎁",
  },
  {
    id: "tpl-festive-offer",
    title: "Festive Discount Offer (ROOH20)",
    category: "Promo",
    body: "Namaste {name}! ✨\n\n*Rooh Vastr Festive Offer* abhi live hai! Sabhi personalized magic mugs, 240 GSM custom t-shirts aur engraved photo frames par payein *Flat 20% OFF* + Free 3D Preview.\n\nCode use karein: *ROOH20*\nShop here: https://roohvastr.vercel.app/shop\n\nHappy Gifting! 💫",
  },
  {
    id: "tpl-order-dispatched",
    title: "Order Dispatched & Tracking",
    category: "Shipping",
    body: "Namaste {name}! 📦\n\nGood news! Aapka *Rooh Vastr* order dispatch ho chuka hai aur jaldi hi aapke paas pahunchega.\n\nOrder ID: #RV-XXXX\nCourier: BlueDart / Delhivery\n\nKisi bhi madad ke liye isi chat par reply karein!\nTeam Rooh Vastr 🚚",
  },
  {
    id: "tpl-quote-payment",
    title: "Quotation & Order Confirmation",
    category: "Payments",
    body: "Namaste {name}! 🤝\n\nAapke customized order ka quotation niche diya gaya hai:\n• Product: Custom Printed Item\n• Quantity: 1 Pc\n• Total Amount: ₹699 (Incl. Free Gift Packing)\n\nConfirm karne ke liye 'YES' reply karein taaki hum production start kar sakein.\n\nRegards,\nRooh Vastr Studio",
  },
  {
    id: "tpl-bulk-corporate",
    title: "Bulk / Corporate Gifting Quote",
    category: "Corporate",
    body: "Namaste {name}! 🏢\n\n*Rooh Vastr Corporate Gifting* mein aapka swagat hai. Hum 10 se 5000+ units tak custom logo t-shirts, polo tees, bottles aur welcome kits par special bulk pricing dete hain.\n\nApni requirement (quantity & timeline) share karein, hum 30 mins mein best quote bhejenge!",
  },
  {
    id: "tpl-blank",
    title: "Blank / Custom Message",
    category: "Custom",
    body: "",
  },
];

const COUNTRY_CODES = [
  { code: "91", label: "India (+91)" },
  { code: "971", label: "UAE (+971)" },
  { code: "1", label: "US/CA (+1)" },
  { code: "44", label: "UK (+44)" },
  { code: "65", label: "Singapore (+65)" },
];

/**
 * Formats a user-entered phone string into WhatsApp-compatible digits (no "+").
 */
function formatWhatsAppDigits(rawPhone: string, defaultCountryCode: string): string {
  const trimmed = rawPhone.trim();
  const hasExplicitPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/[^0-9]/g, "");
  if (!digits) return "";

  if (hasExplicitPlus) {
    return digits;
  }

  // Strip a single leading 0 for local 10-digit numbers (e.g. 09876543210 -> 9876543210)
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (digits.length === 10) {
    return `${defaultCountryCode}${digits}`;
  }

  return digits;
}

/**
 * Replaces {name} placeholder cleanly even when recipient name is empty.
 */
function renderTemplateBody(templateBody: string, recipientName: string): string {
  const cleanName = recipientName.trim();
  if (cleanName) {
    return templateBody.replace(/\{name\}/g, cleanName);
  }
  return templateBody
    .replace(/\s*\{name\}/g, "")
    .replace(/[ \t]+([!?,.:])/g, "$1");
}

function readStoredArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function WhatsAppQuickSend({
  isWorkerConnected = false,
  connectedPhone,
  workerHeaders,
  onMessageDispatched,
}: WhatsAppQuickSendProps) {
  const [countryCode, setCountryCode] = useState("91");
  const [phoneInput, setPhoneInput] = useState("");
  const [recipientName, setRecipientName] = useState("");

  const [customTemplates, setCustomTemplates] = useState<WhatsAppTemplate[]>(() =>
    readStoredArray<WhatsAppTemplate>(STORAGE_KEYS.CUSTOM_TEMPLATES)
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    DEFAULT_DIRECT_TEMPLATES[0].id
  );
  const [messageText, setMessageText] = useState<string>(() =>
    renderTemplateBody(DEFAULT_DIRECT_TEMPLATES[0].body, "")
  );

  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState("");
  const [isAiRewriting, setIsAiRewriting] = useState(false);
  const [isSendingDirect, setIsSendingDirect] = useState(false);
  const [sendSuccessBanner, setSendSuccessBanner] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<"msg" | "link" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<DirectSendLog[]>(() =>
    readStoredArray<DirectSendLog>(STORAGE_KEYS.DIRECT_HISTORY)
  );

  const allTemplates = useMemo(
    () => [...DEFAULT_DIRECT_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const selectedTemplate = useMemo(
    () => allTemplates.find((t) => t.id === selectedTemplateId) || allTemplates[0],
    [allTemplates, selectedTemplateId]
  );

  const formattedDigits = useMemo(
    () => formatWhatsAppDigits(phoneInput, countryCode),
    [phoneInput, countryCode]
  );

  const isPhoneValid = formattedDigits.length >= 10 && formattedDigits.length <= 15;

  const waLink = useMemo(() => {
    if (!isPhoneValid || !messageText.trim()) return "";
    return `https://wa.me/${formattedDigits}?text=${encodeURIComponent(messageText.trim())}`;
  }, [formattedDigits, isPhoneValid, messageText]);

  const handleSelectTemplate = (tpl: WhatsAppTemplate) => {
    setSelectedTemplateId(tpl.id);
    setMessageText(renderTemplateBody(tpl.body, recipientName));
    setErrorMessage(null);
  };

  const handleReapplyTemplate = () => {
    if (!selectedTemplate) return;
    setMessageText(renderTemplateBody(selectedTemplate.body, recipientName));
  };

  const handleSaveCustomTemplate = () => {
    const title = newTemplateTitle.trim();
    if (!title || !messageText.trim()) return;

    const newTpl: WhatsAppTemplate = {
      id: `custom-${Date.now()}`,
      title,
      category: "Saved",
      body: messageText,
      isCustom: true,
    };

    const updated = [newTpl, ...customTemplates];
    setCustomTemplates(updated);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(updated));
    setSelectedTemplateId(newTpl.id);
    setNewTemplateTitle("");
    setIsSavingTemplate(false);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const updated = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(updated);
    localStorage.setItem(STORAGE_KEYS.CUSTOM_TEMPLATES, JSON.stringify(updated));
    if (selectedTemplateId === id) {
      handleSelectTemplate(DEFAULT_DIRECT_TEMPLATES[0]);
    }
  };

  const handleAiRewrite = async () => {
    if (!messageText.trim()) {
      setErrorMessage("Pehle message box mein kuch text ya template select karein.");
      return;
    }

    setIsAiRewriting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/whatsapp/generate-variations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Rewrite and polish this WhatsApp message naturally while keeping the exact meaning, prices, links, and offer:\n\n${messageText}`,
          recipients: [
            {
              name: recipientName.trim() || "Customer",
              phone: formattedDigits ? `+${formattedDigits}` : "+91 98XXXXXXXX",
              city: "India",
            },
          ],
          tone: "Warm & Natural",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.variations?.[0]?.message) {
        setMessageText(data.variations[0].message);
      } else {
        setErrorMessage(data.error || "AI rewrite failed. You can still edit manually.");
      }
    } catch {
      setErrorMessage("Network error while rewriting with AI.");
    } finally {
      setIsAiRewriting(false);
    }
  };

  const handleCopy = (type: "msg" | "link") => {
    const value = type === "msg" ? messageText : waLink;
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedState(type);
    setTimeout(() => setCopiedState(null), 2000);
  };

  const recordSendInHistory = () => {
    const entry: DirectSendLog = {
      id: `log-${Date.now()}`,
      phone: formattedDigits,
      displayPhone: `+${formattedDigits}`,
      name: recipientName.trim() || "Walk-in / Random",
      templateTitle: selectedTemplate?.title || "Custom Message",
      message: messageText.trim(),
      sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedHistory = [entry, ...history].slice(0, 15);
    setHistory(updatedHistory);
    localStorage.setItem(STORAGE_KEYS.DIRECT_HISTORY, JSON.stringify(updatedHistory));
    onMessageDispatched?.();
  };

  const handleSendWhatsApp = async () => {
    setErrorMessage(null);
    setSendSuccessBanner(null);

    if (!isPhoneValid) {
      setErrorMessage("Kripaya ek valid 10-15 digit WhatsApp number enter karein.");
      return;
    }
    if (!messageText.trim()) {
      setErrorMessage("Message khali nahi ho sakta. Template select karein ya message likhein.");
      return;
    }

    if (isWorkerConnected) {
      setIsSendingDirect(true);
      try {
        const res = await fetch("/api/admin/whatsapp/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(workerHeaders || {}),
          },
          body: JSON.stringify({
            phone: formattedDigits,
            message: messageText.trim(),
            defaultCountryCode: countryCode,
            simulateTyping: true,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || "Failed to send message via WhatsApp bot.");
          return;
        }
        setSendSuccessBanner(
          `Message automatically sent to +${formattedDigits} via linked WhatsApp (${connectedPhone || "Bot"})!`
        );
        recordSendInHistory();
      } catch {
        setErrorMessage("Network error while sending via WhatsApp bot.");
      } finally {
        setIsSendingDirect(false);
      }
      return;
    }

    window.open(waLink, "_blank", "noopener,noreferrer");
    recordSendInHistory();
  };

  const handleLoadFromHistory = (item: DirectSendLog) => {
    setPhoneInput(item.displayPhone);
    setRecipientName(item.name === "Walk-in / Random" ? "" : item.name);
    setMessageText(item.message);
    setErrorMessage(null);
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEYS.DIRECT_HISTORY);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Number Input, Template Picker & Editor (7 cols) */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-sm space-y-5">
          <div className="border-b border-stone-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Send className="w-5 h-5 text-[#541223]" />
                Direct Send to Any Random Number
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Kisi bhi naye ya random number par template select karke, edit karke turant WhatsApp message bhejein.
              </p>
            </div>
            {isPhoneValid && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                +{formattedDigits}
              </span>
            )}
          </div>

          {/* Connection Mode Indicator */}
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              isWorkerConnected
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            <Bot className="w-4 h-4 shrink-0" />
            {isWorkerConnected ? (
              <span>
                <strong>Direct Bot Mode Active ({connectedPhone || "Linked"}):</strong> Message bina WhatsApp Web redirect ke seedha backend se send hoga.
              </span>
            ) : (
              <span>
                <strong>QR Bot Disconnected:</strong> Bina redirect ke bhejne ke liye pehle <em>QR Scanner</em> tab mein phone scan karein. Abhi Send karne par <code>wa.me</code> fallback khulega.
              </span>
            )}
          </div>

          {/* Step 1: Phone Number & Optional Name */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3 space-y-1.5">
              <label className="text-xs font-bold text-stone-700 block">
                Country Code
              </label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-800"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#541223]" />
                WhatsApp Number *
              </label>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="e.g. 9876543210 or +91 98765..."
                className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] font-mono text-stone-900"
              />
            </div>

            <div className="sm:col-span-4 space-y-1.5">
              <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-stone-500" />
                Customer Name (Optional)
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Rahul"
                className="w-full text-xs p-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-900"
              />
            </div>
          </div>

          {/* Step 2: Template Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#541223]" />
                Select Message Template
              </label>
              <button
                type="button"
                onClick={handleReapplyTemplate}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#541223] hover:underline cursor-pointer"
                title="Reset editor text to selected template with current name"
              >
                <RotateCcw className="w-3 h-3" /> Apply Name / Reset Template
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {allTemplates.map((tpl) => {
                const isSelected = tpl.id === selectedTemplateId;
                return (
                  <div key={tpl.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-[#541223] text-white border-[#541223] shadow-sm"
                          : "bg-stone-50 text-stone-700 border-stone-200 hover:border-[#541223]/50 hover:bg-rose-50/40"
                      }`}
                    >
                      <span>{tpl.title}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-stone-200/70 text-stone-600"
                        }`}
                      >
                        {tpl.category}
                      </span>
                    </button>
                    {tpl.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomTemplate(tpl.id)}
                        className="ml-1 p-1 text-stone-400 hover:text-rose-600 transition cursor-pointer"
                        title="Delete custom template"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 3: Editable Message Composer */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-stone-700">
                Edit Message Before Sending
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAiRewrite}
                  disabled={isAiRewriting}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {isAiRewriting ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" /> Rewriting...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3" /> AI Polish
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsSavingTemplate((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold transition cursor-pointer"
                >
                  <BookmarkPlus className="w-3 h-3" /> Save as Template
                </button>
              </div>
            </div>

            {isSavingTemplate && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                <input
                  type="text"
                  value={newTemplateTitle}
                  onChange={(e) => setNewTemplateTitle(e.target.value)}
                  placeholder="Template name (e.g. Weekend Flash Sale)..."
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#541223]"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomTemplate}
                  className="px-3 py-1.5 rounded-lg bg-[#541223] text-white text-xs font-semibold hover:bg-[#6B1834] cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            )}

            <textarea
              rows={8}
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                setErrorMessage(null);
              }}
              placeholder="Yahan apna WhatsApp message type ya edit karein..."
              className="w-full text-xs p-3.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#541223] text-stone-800 leading-relaxed"
            />

            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span>WhatsApp formatting supported: *bold*, _italic_, ~strikethrough~</span>
              <span>{messageText.length} characters</span>
            </div>
          </div>

          {sendSuccessBanner && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{sendSuccessBanner}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleSendWhatsApp}
              disabled={isSendingDirect}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {isSendingDirect ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sending via Bot...
                </>
              ) : isWorkerConnected ? (
                <>
                  <Send className="w-4 h-4" />
                  Send Automatically (No Redirect)
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send via wa.me Fallback
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCopy("msg")}
              disabled={!messageText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              {copiedState === "msg" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Text
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Message
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCopy("link")}
              disabled={!waLink}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              {copiedState === "link" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Link Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy wa.me Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live WhatsApp Preview & Recent History (5 cols) */}
      <div className="lg:col-span-5 space-y-5">
        {/* Live WhatsApp Bubble Preview */}
        <div className="bg-[#1E2428] rounded-2xl overflow-hidden border border-stone-700 shadow-lg">
          <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center">
                {recipientName.trim() ? recipientName.trim()[0].toUpperCase() : "RV"}
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight">
                  {recipientName.trim() || (isPhoneValid ? `+${formattedDigits}` : "New Recipient")}
                </h4>
                <span className="text-[10px] text-emerald-200 font-mono">
                  {isPhoneValid ? `+${formattedDigits}` : "Enter number to preview"}
                </span>
              </div>
            </div>
            <span className="text-[10px] uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded text-emerald-100">
              Live Preview
            </span>
          </div>

          <div className="bg-[#0D1418] p-4 min-h-[220px] flex flex-col justify-end">
            <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-none bg-[#005C4B] text-white p-3 text-xs whitespace-pre-line leading-relaxed shadow-sm">
              {messageText.trim() ? (
                messageText
              ) : (
                <span className="opacity-60 italic">Message preview yahan dikhega...</span>
              )}
              <span className="block text-[9px] text-right opacity-70 mt-1.5">
                Just now ✓✓
              </span>
            </div>
          </div>
        </div>

        {/* Recent Direct Sends History */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
            <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2">
              <History className="w-4 h-4 text-[#541223]" />
              Recent Direct Sends
            </h3>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-[11px] text-stone-400 hover:text-rose-600 transition cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-stone-400 py-3 text-center">
              Abhi tak koi direct message send nahi hua hai. Send karne par history yahan save hogi.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/70 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-stone-900 truncate">
                      {item.name} • <span className="font-mono text-stone-600">{item.displayPhone}</span>
                    </div>
                    <span className="text-[10px] text-stone-400 shrink-0">{item.sentAt}</span>
                  </div>
                  <p className="text-[11px] text-stone-600 line-clamp-2">{item.message}</p>
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-50 text-[#541223] font-medium">
                      {item.templateTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLoadFromHistory(item)}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Load &amp; Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
