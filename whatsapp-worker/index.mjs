import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pino from "pino";
import QRCode from "qrcode";
import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers,
  jidNormalizedUser,
} from "@whiskeysockets/baileys";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || "0.0.0.0";
const WORKER_SECRET = process.env.WHATSAPP_WORKER_SECRET || "rooh_vastr_wa_worker_2026";
const AUTH_DIR = process.env.AUTH_DIR || path.join(__dirname, "auth_info");

const DEFAULT_FAQ_RULES = [
  {
    id: "faq-1",
    keyword: "track, order status, courier",
    reply:
      "📦 Please reply with your Order ID (e.g. RV-1001) or registered phone number, and our team will share your live tracking link shortly!",
    category: "Shipping",
  },
  {
    id: "faq-2",
    keyword: "custom t-shirt, photo print, rate, tshirt",
    reply:
      "👕 We offer 240 GSM Bio-washed Oversized tees with high-density DTF printing starting at ₹499 with a free 3D mockup! Please share your photo or design idea here.",
    category: "Custom POD",
  },
  {
    id: "faq-3",
    keyword: "magic mug, coffee mug, mug price",
    reply:
      "☕ Magic Heat-Sensitive Mugs reveal your photo when hot coffee or tea is poured! Starting at ₹349 with protective gift boxing.",
    category: "Custom POD",
  },
  {
    id: "faq-4",
    keyword: "delivery time, kab aayega, how many days",
    reply:
      "🚚 Standard orders take 2-4 business days for metro cities and 4-6 days for rest of India. Express shipping is also available on request.",
    category: "Shipping",
  },
];

const state = {
  status: "disconnected", // disconnected | connecting | qr_ready | connected
  qrRaw: null,
  qrDataUrl: null,
  qrUpdatedAt: null,
  user: null,
  lastError: null,
  autoReplyEnabled: true,
  faqRules: [...DEFAULT_FAQ_RULES],
  recentLogs: [],
  messagesSentToday: 0,
  quotaDate: new Date().toISOString().slice(0, 10),
};

let sock = null;
let isConnecting = false;
let reconnectTimer = null;

function resetDailyQuotaIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.quotaDate !== today) {
    state.quotaDate = today;
    state.messagesSentToday = 0;
  }
}

function pushLog(entry) {
  state.recentLogs = [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    },
    ...state.recentLogs,
  ].slice(0, 40);
}

function normalizePhoneDigits(rawPhone, defaultCountryCode = "91") {
  const trimmed = String(rawPhone || "").trim();
  const hasPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (hasPlus) return digits;
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    return `${defaultCountryCode}${digits}`;
  }
  return digits;
}

function extractMessageText(msg) {
  const m = msg?.message;
  if (!m) return "";
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.buttonsResponseMessage?.selectedDisplayText ||
    m.listResponseMessage?.title ||
    ""
  ).trim();
}

async function handleIncomingMessage(msg) {
  if (!msg?.message || msg.key?.fromMe) return;
  const remoteJid = msg.key?.remoteJid || "";
  if (!remoteJid || remoteJid.endsWith("@g.us") || remoteJid === "status@broadcast") {
    return;
  }

  const incomingText = extractMessageText(msg);
  if (!incomingText) return;

  const senderPhone = remoteJid.replace(/@s\.whatsapp\.net$/i, "").replace(/@lid$/i, "");
  const senderName = msg.pushName || senderPhone;

  pushLog({
    direction: "in",
    phone: senderPhone,
    name: senderName,
    text: incomingText,
    status: "received",
  });

  if (!state.autoReplyEnabled || !sock || state.status !== "connected") {
    return;
  }

  const lower = incomingText.toLowerCase();
  const matchedRule = state.faqRules.find((rule) =>
    String(rule.keyword || "")
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
      .some((kw) => lower.includes(kw))
  );

  if (!matchedRule?.reply) return;

  try {
    await sock.sendPresenceUpdate("composing", remoteJid);
    await new Promise((r) => setTimeout(r, 1200));
    await sock.sendPresenceUpdate("paused", remoteJid);
    await sock.sendMessage(remoteJid, { text: matchedRule.reply }, { quoted: msg });

    resetDailyQuotaIfNeeded();
    state.messagesSentToday += 1;

    pushLog({
      direction: "out",
      phone: senderPhone,
      name: senderName,
      text: matchedRule.reply,
      status: "auto-replied",
    });
  } catch (err) {
    console.error("[WhatsApp Worker] Auto-reply failed:", err?.message || err);
  }
}

async function startSocket() {
  if (isConnecting) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  isConnecting = true;
  state.status = "connecting";
  state.lastError = null;

  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const { state: authState, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    if (sock) {
      try {
        sock.ev.removeAllListeners();
        sock.end(undefined);
      } catch {
        // Ignore cleanup errors
      }
      sock = null;
    }

    sock = makeWASocket({
      version,
      auth: authState,
      logger: pino({ level: "silent" }),
      browser: Browsers.macOS("Rooh Vastr Admin"),
      printQRInTerminal: true,
      syncFullHistory: false,
      markOnlineOnConnect: true,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          state.qrRaw = qr;
          state.qrDataUrl = await QRCode.toDataURL(qr, {
            width: 320,
            margin: 2,
            color: { dark: "#1E1E1E", light: "#FFFFFF" },
          });
          state.qrUpdatedAt = Date.now();
          state.status = "qr_ready";
          state.lastError = null;
          console.log("[WhatsApp Worker] New QR generated. Scan from Admin -> WhatsApp.");
        } catch (qrErr) {
          state.lastError = `QR render error: ${qrErr?.message || qrErr}`;
        }
      }

      if (connection === "open") {
        const normalizedJid = sock.user?.id ? jidNormalizedUser(sock.user.id) : "";
        const phoneDigits = normalizedJid.split("@")[0] || "";
        state.status = "connected";
        state.qrRaw = null;
        state.qrDataUrl = null;
        state.lastError = null;
        state.user = {
          id: normalizedJid,
          name: sock.user?.name || "Rooh Vastr WhatsApp",
          phone: phoneDigits ? `+${phoneDigits}` : "Linked Device",
        };
        console.log(`[WhatsApp Worker] Connected as ${state.user.phone} (${state.user.name})`);
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const reasonText =
          lastDisconnect?.error?.message || `Connection closed (code ${statusCode || "unknown"})`;

        const isLoggedOut = statusCode === DisconnectReason.loggedOut;

        if (isLoggedOut) {
          console.warn("[WhatsApp Worker] Session logged out. Clearing auth state.");
          state.status = "disconnected";
          state.user = null;
          state.qrRaw = null;
          state.qrDataUrl = null;
          state.lastError = "Device logged out from phone. Click 'Generate QR Code' to pair again.";
          try {
            fs.rmSync(AUTH_DIR, { recursive: true, force: true });
          } catch {
            // Ignore cleanup errors
          }
        } else {
          state.status = "connecting";
          state.lastError = reasonText;
          console.warn(`[WhatsApp Worker] Disconnected (${reasonText}). Reconnecting in 4s...`);
          reconnectTimer = setTimeout(() => {
            startSocket().catch((err) => {
              state.lastError = err?.message || String(err);
            });
          }, 4000);
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        await handleIncomingMessage(msg);
      }
    });
  } catch (err) {
    state.status = "disconnected";
    state.lastError = err?.message || "Failed to initialize WhatsApp socket";
    console.error("[WhatsApp Worker] Init error:", err);
  } finally {
    isConnecting = false;
  }
}

async function disconnectSession() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (sock) {
    try {
      await sock.logout();
    } catch {
      try {
        sock.end(undefined);
      } catch {
        // Ignore
      }
    }
    sock.ev.removeAllListeners();
    sock = null;
  }

  try {
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  } catch {
    // Ignore
  }

  state.status = "disconnected";
  state.qrRaw = null;
  state.qrDataUrl = null;
  state.qrUpdatedAt = null;
  state.user = null;
  state.lastError = null;
}

async function sendDirectMessage({ phone, message, defaultCountryCode = "91", simulateTyping = true }) {
  if (!sock || state.status !== "connected") {
    throw new Error("WhatsApp device is not connected. Scan QR first.");
  }

  const digits = normalizePhoneDigits(phone, defaultCountryCode);
  if (digits.length < 10 || digits.length > 15) {
    throw new Error("Invalid phone number. Expected 10-15 digits.");
  }

  const text = String(message || "").trim();
  if (!text) {
    throw new Error("Message text cannot be empty.");
  }

  let targetJid = `${digits}@s.whatsapp.net`;
  try {
    const [lookup] = await sock.onWhatsApp(digits);
    if (lookup && !lookup.exists) {
      throw new Error(`Number +${digits} is not registered on WhatsApp.`);
    }
    if (lookup?.jid) {
      targetJid = lookup.jid;
    }
  } catch (err) {
    if (String(err?.message || "").includes("not registered")) {
      throw err;
    }
  }

  if (simulateTyping) {
    await sock.sendPresenceUpdate("composing", targetJid);
    await new Promise((r) => setTimeout(r, 1200));
    await sock.sendPresenceUpdate("paused", targetJid);
  }

  const sent = await sock.sendMessage(targetJid, { text });
  resetDailyQuotaIfNeeded();
  state.messagesSentToday += 1;

  pushLog({
    direction: "out",
    phone: `+${digits}`,
    name: "Direct / Campaign",
    text,
    status: "sent",
  });

  return {
    messageId: sent?.key?.id || null,
    jid: targetJid,
    phone: `+${digits}`,
    messagesSentToday: state.messagesSentToday,
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-worker-secret",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  });
  res.end(JSON.stringify(payload));
}

function isAuthorized(req) {
  const headerSecret = req.headers["x-worker-secret"];
  if (headerSecret === WORKER_SECRET) return true;
  const authHeader = req.headers["authorization"] || "";
  const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
  return bearer === WORKER_SECRET;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return sendJson(res, 200, { ok: true });
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/health") {
    resetDailyQuotaIfNeeded();
    return sendJson(res, 200, {
      ok: true,
      status: state.status,
      connectedPhone: state.user?.phone || null,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  }

  if (!isAuthorized(req)) {
    return sendJson(res, 401, { success: false, error: "Unauthorized worker secret" });
  }

  try {
    if (req.method === "GET" && url.pathname === "/status") {
      resetDailyQuotaIfNeeded();
      return sendJson(res, 200, {
        success: true,
        status: state.status,
        qrDataUrl: state.qrDataUrl,
        qrUpdatedAt: state.qrUpdatedAt,
        user: state.user,
        lastError: state.lastError,
        autoReplyEnabled: state.autoReplyEnabled,
        faqRules: state.faqRules,
        recentLogs: state.recentLogs,
        messagesSentToday: state.messagesSentToday,
      });
    }

    if (req.method === "POST" && url.pathname === "/connect") {
      if (state.status === "connected") {
        return sendJson(res, 200, { success: true, status: state.status, user: state.user });
      }
      await startSocket();
      return sendJson(res, 200, {
        success: true,
        status: state.status,
        qrDataUrl: state.qrDataUrl,
      });
    }

    if (req.method === "POST" && url.pathname === "/disconnect") {
      await disconnectSession();
      return sendJson(res, 200, { success: true, status: state.status });
    }

    if (req.method === "POST" && url.pathname === "/send") {
      const body = await readJsonBody(req);
      const result = await sendDirectMessage(body);
      return sendJson(res, 200, { success: true, ...result });
    }

    if (req.method === "POST" && url.pathname === "/rules") {
      const body = await readJsonBody(req);
      if (typeof body.autoReplyEnabled === "boolean") {
        state.autoReplyEnabled = body.autoReplyEnabled;
      }
      if (Array.isArray(body.faqRules)) {
        state.faqRules = body.faqRules;
      }
      return sendJson(res, 200, {
        success: true,
        autoReplyEnabled: state.autoReplyEnabled,
        faqRules: state.faqRules,
      });
    }

    return sendJson(res, 404, { success: false, error: "Not found" });
  } catch (err) {
    return sendJson(res, 400, {
      success: false,
      error: err?.message || "Worker request failed",
    });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[WhatsApp Worker] Listening on http://${HOST}:${PORT}`);
  // Auto-restore session if auth credentials already exist on disk
  if (fs.existsSync(path.join(AUTH_DIR, "creds.json"))) {
    console.log("[WhatsApp Worker] Found existing auth credentials. Reconnecting...");
    startSocket().catch((err) => console.error("[WhatsApp Worker] Auto-connect error:", err));
  }
});
