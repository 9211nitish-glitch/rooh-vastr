"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  X,
  Send,
  CheckCircle2,
  Package,
  Gift,
  ExternalLink,
  Bot,
  RefreshCw,
  Clock,
  ArrowRight,
} from "lucide-react";
import { ChatLead, ChatMessage, ChatProductItem } from "@/lib/types";
import { SEED_PRODUCTS } from "@/lib/data/store-data";

const WHATSAPP_NUM = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919654861504";

const WELCOME_SLUGS = [
  "midnight-constellation-magic-mug",
  "aura-mandala-oversized-tee",
  "roman-numeral-embroidered-hoodie",
];

const WELCOME_PRODUCTS: ChatProductItem[] = WELCOME_SLUGS.map((slug) =>
  SEED_PRODUCTS.find((p) => p.slug === slug)
)
  .filter((p): p is NonNullable<typeof p> => Boolean(p))
  .map((prod) => ({
    id: prod.id,
    name: prod.name,
    slug: prod.slug,
    price: prod.selling_price || prod.sale_price || prod.regular_price || 0,
    regular_price: prod.regular_price || prod.compare_at_price || null,
    primary_image: prod.primary_image || prod.images?.[0]?.image_url || "",
    category_name: prod.category_name,
  }));

// Helper to render chat message cleanly without raw markdown ** stars
function renderFormattedMessage(text: string, isUser: boolean) {
  if (!text) return null;
  const lines = text.split("\n");

  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={lineIdx} className="h-1.5" />;
    }

    const isBullet = trimmed.startsWith("• ") || trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const cleanLine = isBullet ? trimmed.replace(/^([•\-\*]\s*)/, "") : line;

    const segments = cleanLine.split(/(\*\*.*?\*\*)/g);

    const formattedContent = segments.map((seg, segIdx) => {
      if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
        const inner = seg.slice(2, -2);
        return (
          <strong
            key={segIdx}
            className={`font-semibold ${isUser ? "text-white" : "text-stone-950 font-bold"}`}
          >
            {inner}
          </strong>
        );
      }
      return <span key={segIdx}>{seg}</span>;
    });

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-1.5 my-1">
          <span className={`text-[11px] leading-tight mt-0.5 ${isUser ? "text-stone-200" : "text-[#541223] font-bold"}`}>
            •
          </span>
          <div className="flex-1">{formattedContent}</div>
        </div>
      );
    }

    return (
      <div key={lineIdx} className={lineIdx > 0 ? "mt-1" : ""}>
        {formattedContent}
      </div>
    );
  });
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "msg-welcome-1",
    sender: "bot",
    text: "Namaste! Rooh Vastr AI Assistant me aapka swagat hai. Personalized gifts, live rates ya custom 3D preview ke liye batayein!",
    time: "Just now",
    quickActions: [
      "Suggest a Gift 🎁",
      "Gifts Under ₹500 🏷️",
      "Custom T-Shirts 👕",
      "Delivery & COD 🚚",
      "Place Custom Order 📝",
    ],
    products: WELCOME_PRODUCTS,
  },
];

export default function AIChatbotWidget() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState<ChatLead | null>(null);
  const [lastUserQuery, setLastUserQuery] = useState<string>("");

  const [orderForm, setOrderForm] = useState({
    name: "",
    phone: "",
    email: "",
    product: SEED_PRODUCTS[0]?.name || "Personalized Gift",
    notes: "",
    city: "",
  });
  const [formSubmitting, setFormSubmitting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef<number>(1);
  const nextMsgId = () => {
    msgSeqRef.current += 1;
    return `msg-${msgSeqRef.current}`;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Load chat history safely on client & drop stale broken product slugs
  useEffect(() => {
    const validSlugs = new Set(SEED_PRODUCTS.map((p) => p.slug));
    const timer = setTimeout(() => {
      try {
        const savedMsgs = localStorage.getItem("rooh_chatbot_history");
        if (savedMsgs) {
          const parsed = JSON.parse(savedMsgs) as ChatMessage[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const sanitized = parsed.map((m) => ({
              ...m,
              products: m.products
                ? m.products.filter((p) => validSlugs.has(p.slug))
                : undefined,
            }));
            if (sanitized.length === 1 && sanitized[0].id === "msg-welcome-1") {
              setMessages(INITIAL_MESSAGES);
            } else {
              setMessages(sanitized);
            }
          }
        }
      } catch {
        // ignore malformed history
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const saveChatHistory = (newMsgs: ChatMessage[]) => {
    try {
      localStorage.setItem("rooh_chatbot_history", JSON.stringify(newMsgs.slice(-20)));
    } catch {
      // ignore
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    setLastUserQuery(text);
    const timeNow = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: nextMsgId(),
      sender: "user",
      text,
      time: timeNow,
    };

    const updatedMsgs = [...messages, userMsg];
    setMessages(updatedMsgs);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMsgs.map((m) => ({ sender: m.sender, text: m.text })),
          latestMessage: text,
        }),
      });

      const data = await res.json();
      const botReply =
        data.reply || "Aapka message note kar liya hai! Hum jald hi aapse WhatsApp par connect karenge.";

      const botMsg: ChatMessage = {
        id: nextMsgId(),
        sender: "bot",
        text: botReply,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        quickActions: data.quickActions || ["Suggest a Gift 🎁", "Place Custom Order 📝", "Chat on WhatsApp 💬"],
        leadPrompt: data.leadPrompt || false,
        products: Array.isArray(data.products) ? data.products : [],
      };

      const finalMsgs = [...updatedMsgs, botMsg];
      setMessages(finalMsgs);
      saveChatHistory(finalMsgs);

      if (data.leadExtracted?.phone) {
        void saveLeadDirectly({
          customer_name: orderForm.name || "Storefront Visitor",
          customer_phone: data.leadExtracted.phone,
          product_name: orderForm.product || "Chatbot Custom Inquiry",
          customization_notes: `Detected from message: "${text}"`,
          transcript: finalMsgs.map((m) => ({ sender: m.sender, text: m.text, time: m.time })),
        });
      }
    } catch (err) {
      console.error(err);
      const fallbackMsg: ChatMessage = {
        id: nextMsgId(),
        sender: "bot",
        text: "Network slow lag raha hai — aap Try Again kar sakte hain ya direct WhatsApp team se connect ho sakte hain!",
        time: "Just now",
        quickActions: ["Try Again 🔄", "Chat on WhatsApp 💬", "View Shop 🛍️"],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    const lower = action.toLowerCase();
    if (lower.includes("place") || lower.includes("order details")) {
      setShowOrderModal(true);
      return;
    }
    if (lower.includes("whatsapp")) {
      window.open(
        `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
          "Hi Rooh Vastr, I am chatting with your AI Assistant and want to customize a gift!"
        )}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    if (lower.includes("track my order")) {
      setIsOpen(false);
      router.push("/track-order");
      return;
    }
    if (
      lower.includes("view shop") ||
      lower.includes("explore collections") ||
      lower.includes("explore best sellers") ||
      lower.includes("explore products") ||
      lower.includes("view trending")
    ) {
      setIsOpen(false);
      router.push("/shop");
      return;
    }
    if (lower.includes("try again") && lastUserQuery) {
      void handleSendMessage(lastUserQuery);
      return;
    }
    void handleSendMessage(action);
  };

  const saveLeadDirectly = async (leadPayload: {
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    product_name?: string;
    customization_notes?: string;
    budget?: string;
    city?: string;
    transcript?: Array<{ sender: "user" | "bot"; text: string; time?: string }>;
  }) => {
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...leadPayload,
          source: "AI Chatbot",
          inquiry_type: "order_request",
        }),
      });
      const data = await res.json();
      if (data.success && data.lead) {
        setLeadSuccess(data.lead);
        try {
          const current = localStorage.getItem("rooh_chatbot_leads");
          const parsed: ChatLead[] = current ? JSON.parse(current) : [];
          localStorage.setItem("rooh_chatbot_leads", JSON.stringify([data.lead, ...parsed]));
        } catch {
          // ignore
        }
      }
    } catch (e) {
      console.error("Failed to post lead", e);
    }
  };

  const handleOrderFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.name || !orderForm.phone) return;

    setFormSubmitting(true);
    await saveLeadDirectly({
      customer_name: orderForm.name,
      customer_phone: orderForm.phone,
      customer_email: orderForm.email,
      product_name: orderForm.product,
      customization_notes: orderForm.notes,
      city: orderForm.city,
      transcript: messages.map((m) => ({ sender: m.sender, text: m.text, time: m.time })),
    });

    setFormSubmitting(false);
    setShowOrderModal(false);

    const confirmMsg: ChatMessage = {
      id: nextMsgId(),
      sender: "bot",
      text: `🎉 **Order Inquiry Registered!**\n\nDhanyawad **${orderForm.name}** ji! Aapki **${orderForm.product}** ki custom inquiry hamare Admin CRM me submit ho gayi hai.\n\nHamari designer team **15 minutes ke andar** aapse **${orderForm.phone}** par WhatsApp karegi aur free 3D preview dikhayegi.`,
      time: "Just now",
      quickActions: ["Chat on WhatsApp Now 💬", "Suggest a Gift 🎁", "View Shop 🛍️"],
    };
    const updated = [...messages, confirmMsg];
    setMessages(updated);
    saveChatHistory(updated);
  };

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES);
    setLeadSuccess(null);
    setLastUserQuery("");
    try {
      localStorage.removeItem("rooh_chatbot_history");
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <div className="fixed bottom-24 right-4 sm:bottom-20 sm:right-6 md:bottom-8 md:right-8 z-40 flex flex-col items-end gap-2">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#F0E6DD] text-xs font-semibold text-[#541223] shadow-md hover:shadow-lg transition-all hover:scale-105 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Rooh AI Gift Stylist</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Close AI Assistant" : "Open AI Assistant"}
          className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer ${
            isOpen
              ? "bg-[#242124] rotate-90"
              : "bg-gradient-to-tr from-[#541223] via-[#6D1835] to-[#8A1F44] hover:shadow-2xl border-2 border-[#D4AF37]/40 ring-4 ring-[#541223]/20"
          }`}
        >
          {isOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <div className="relative">
              <Bot className="w-7 h-7 text-amber-100" />
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#541223]" />
            </div>
          )}
        </button>
      </div>

      {/* Floating Chat Modal */}
      {isOpen && (
        <div className="fixed inset-x-3 bottom-24 sm:bottom-24 sm:right-6 sm:left-auto sm:w-[410px] h-[560px] sm:h-[600px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-stone-200 z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#541223] via-[#6D1835] to-[#541223] text-white px-4 py-3.5 flex items-center justify-between border-b border-[#7B1B3C]">
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#541223]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-serif font-bold text-sm tracking-wide">Rooh AI Concierge</h3>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#D4AF37] text-[#242124]">
                    AI 24/7
                  </span>
                </div>
                <p className="text-[11px] text-stone-200 flex items-center gap-1">
                  <span>Gift Stylist &amp; Order Desk</span>
                  <span>•</span>
                  <span className="text-emerald-300 font-medium">Online</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Restart Chat"
                className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close Chat"
                className="p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Notice Banner */}
          <div className="bg-[#FAF4EE] px-3.5 py-1.5 border-b border-[#F0E6DD] flex items-center justify-between text-[11px] text-stone-700">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#541223]" />
              <span>Ask gift ideas, budgets or custom orders</span>
            </span>
            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              className="font-bold text-[#541223] hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <span>Place Order 📝</span>
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FDFBF7]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-sm ${
                    msg.sender === "user"
                      ? "bg-[#541223] text-white rounded-br-xs"
                      : "bg-white text-stone-800 border border-[#EFE5DB] rounded-bl-xs"
                  }`}
                >
                  <div className="leading-relaxed">
                    {renderFormattedMessage(msg.text, msg.sender === "user")}
                  </div>
                  {msg.time && (
                    <div
                      className={`text-[9px] mt-1 text-right ${
                        msg.sender === "user" ? "text-stone-300" : "text-stone-400"
                      }`}
                    >
                      {msg.time}
                    </div>
                  )}
                </div>

                {/* Interactive Product Cards */}
                {msg.sender === "bot" && msg.products && msg.products.length > 0 && (
                  <div className="mt-2.5 w-full max-w-[96%] space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                        <span>Recommended Gifts</span>
                      </span>
                      <span className="text-[10px] text-stone-400">Tap to customize</span>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1.5 pt-0.5 max-w-full">
                      {msg.products.map((prod) => (
                        <Link
                          key={prod.id}
                          href={`/product/${prod.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="shrink-0 w-36 sm:w-40 bg-white hover:bg-stone-50 rounded-xl border border-stone-200/90 hover:border-[#541223] shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group text-left"
                        >
                          <div className="relative w-full h-24 bg-stone-100 overflow-hidden">
                            {prod.primary_image ? (
                              <Image
                                src={prod.primary_image}
                                alt={prod.name}
                                fill
                                sizes="160px"
                                loading="lazy"
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-stone-200 text-stone-400">
                                <Gift className="w-6 h-6" />
                              </div>
                            )}
                            {prod.category_name && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#541223]/90 text-white backdrop-blur-xs">
                                {prod.category_name}
                              </span>
                            )}
                          </div>
                          <div className="p-2 flex-1 flex flex-col justify-between">
                            <div>
                              <h5 className="font-semibold text-[11px] text-stone-900 line-clamp-2 group-hover:text-[#541223] transition-colors">
                                {prod.name}
                              </h5>
                              <div className="flex items-baseline gap-1 mt-1">
                                <span className="font-bold text-xs text-[#541223]">
                                  ₹{prod.price}
                                </span>
                                {prod.regular_price && prod.regular_price > prod.price && (
                                  <span className="text-[9px] text-stone-400 line-through">
                                    ₹{prod.regular_price}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="mt-2 pt-1.5 border-t border-stone-100 flex items-center justify-between text-[10px] font-semibold text-[#541223] group-hover:text-[#8A1F44]">
                              <span>View Product</span>
                              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Action Chips */}
                {msg.sender === "bot" && msg.quickActions && msg.quickActions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                    {msg.quickActions.map((action, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleQuickAction(action)}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white hover:bg-[#FAF4EE] border border-[#EFE5DB] text-[#541223] hover:border-[#541223] transition-all shadow-xs cursor-pointer"
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex items-center gap-1.5 text-stone-500 bg-white border border-[#EFE5DB] rounded-2xl px-3.5 py-2 w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-[#541223] animate-pulse" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#541223] animate-pulse delay-150" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#541223] animate-pulse delay-300" />
                <span className="text-[11px] text-stone-400 ml-1">Rooh AI is thinking...</span>
              </div>
            )}

            {/* Lead Success Banner */}
            {leadSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Lead Shared with Admin (#{leadSuccess.id})</span>
                </div>
                <p className="text-[11px] text-emerald-700">
                  Our chief designer will message you on WhatsApp at <b>{leadSuccess.customer_phone}</b>.
                </p>
                <a
                  href={`https://wa.me/${WHATSAPP_NUM}?text=Hi%20Rooh%20Vastr%2C%20I%20placed%20inquiry%20%23${leadSuccess.id}%20for%20${encodeURIComponent(
                    leadSuccess.product_name || "Gift"
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  <span>Open WhatsApp Directly</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Lead Capture Popup Modal */}
          {showOrderModal && (
            <div className="absolute inset-x-2 bottom-14 top-14 bg-white/98 backdrop-blur-md border border-[#EFE5DB] rounded-2xl p-4 shadow-xl z-20 flex flex-col justify-between overflow-y-auto">
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <div className="flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#541223]" />
                  <h4 className="font-serif font-bold text-xs text-[#242124]">
                    Place Order / Inquiry Request
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleOrderFormSubmit} className="space-y-2.5 my-auto text-xs py-2">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={orderForm.name}
                    onChange={(e) => setOrderForm({ ...orderForm, name: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#541223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    WhatsApp Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 96548 61504"
                    value={orderForm.phone}
                    onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#541223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Select Product
                  </label>
                  <select
                    value={orderForm.product}
                    onChange={(e) => setOrderForm({ ...orderForm, product: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#541223]"
                  >
                    {SEED_PRODUCTS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} (₹{p.selling_price || p.sale_price || p.regular_price})
                      </option>
                    ))}
                    <option value="Bulk / Corporate Order">Bulk / Corporate Order Inquiry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    Customization Idea / Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Photo printing details, anniversary quote, sizes, or special request..."
                    value={orderForm.notes}
                    onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#541223]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-0.5">
                    City / Pincode
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai, 400001"
                    value={orderForm.city}
                    onChange={(e) => setOrderForm({ ...orderForm, city: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#541223]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="w-full py-2 bg-[#541223] hover:bg-[#6D1835] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-md mt-2 cursor-pointer"
                >
                  {formSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Submit Request to Admin Desk</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Chat Input Bar */}
          <div className="p-3 bg-white border-t border-stone-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Ask gifts, budgets (e.g. under 500), or share number..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                className="flex-1 bg-[#FAF7F2] border border-[#EFE5DB] rounded-full px-4 py-2 text-xs focus:outline-none focus:border-[#541223] text-stone-800 placeholder-stone-400"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="w-9 h-9 rounded-full bg-[#541223] hover:bg-[#6D1835] disabled:opacity-40 text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-stone-400">
              <span>Powered by Gemini &amp; Rooh Studio</span>
              <a
                href={`https://wa.me/${WHATSAPP_NUM}`}
                target="_blank"
                rel="noreferrer"
                className="text-[#541223] font-semibold hover:underline flex items-center gap-0.5"
              >
                <span>WhatsApp Desk</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
