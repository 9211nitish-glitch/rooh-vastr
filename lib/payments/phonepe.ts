import crypto from "crypto";

export type PhonePePaymentState = "PENDING" | "COMPLETED" | "FAILED";

export interface PhonePePaymentRecord {
  merchantOrderId: string;
  phonepeOrderId: string;
  amountInr: number;
  amountPaise: number;
  state: PhonePePaymentState;
  mode: "live_api" | "sandbox_test";
  transactionId?: string;
  paymentInstrument?: string;
  updatedAt: string;
}

const globalForPhonePe = globalThis as typeof globalThis & {
  __roohPhonePePayments?: Map<string, PhonePePaymentRecord>;
  __roohPhonePeToken?: { accessToken: string; expiresAtMs: number };
};

function getPaymentStore(): Map<string, PhonePePaymentRecord> {
  if (!globalForPhonePe.__roohPhonePePayments) {
    globalForPhonePe.__roohPhonePePayments = new Map<string, PhonePePaymentRecord>();
  }
  return globalForPhonePe.__roohPhonePePayments;
}

export function savePhonePePaymentRecord(record: PhonePePaymentRecord): PhonePePaymentRecord {
  getPaymentStore().set(record.merchantOrderId.toUpperCase(), record);
  return record;
}

export function getPhonePePaymentRecord(merchantOrderId: string): PhonePePaymentRecord | null {
  return getPaymentStore().get((merchantOrderId || "").trim().toUpperCase()) || null;
}

export function hasPhonePeCredentials(): boolean {
  return Boolean(
    process.env.PHONEPE_CLIENT_ID?.trim() && process.env.PHONEPE_CLIENT_SECRET?.trim()
  );
}

function getPhonePeUrls() {
  const isProd = process.env.PHONEPE_ENV === "production";
  return {
    oauthUrl: isProd
      ? "https://api.phonepe.com/apis/identity-manager/v1/oauth/token"
      : "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token",
    baseUrl: isProd
      ? "https://api.phonepe.com/apis/pg"
      : "https://api-preprod.phonepe.com/apis/pg-sandbox",
  };
}

export async function getPhonePeAccessToken(): Promise<string> {
  const clientId = process.env.PHONEPE_CLIENT_ID?.trim();
  const clientSecret = process.env.PHONEPE_CLIENT_SECRET?.trim();
  const clientVersion = process.env.PHONEPE_CLIENT_VERSION?.trim() || "1";

  if (!clientId || !clientSecret) {
    throw new Error("PHONEPE_CLIENT_ID and PHONEPE_CLIENT_SECRET are not configured.");
  }

  const cached = globalForPhonePe.__roohPhonePeToken;
  if (cached && cached.expiresAtMs > Date.now() + 60_000) {
    return cached.accessToken;
  }

  const { oauthUrl } = getPhonePeUrls();
  const formBody = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    client_version: clientVersion,
    grant_type: "client_credentials",
  });

  const res = await fetch(oauthUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formBody.toString(),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || "Failed to generate PhonePe OAuth token.");
  }

  const expiresAtMs =
    typeof data.expires_at === "number"
      ? data.expires_at * 1000
      : Date.now() + 15 * 60_000;

  globalForPhonePe.__roohPhonePeToken = {
    accessToken: String(data.access_token),
    expiresAtMs,
  };

  return String(data.access_token);
}

export async function initiatePhonePeCheckout(params: {
  merchantOrderId: string;
  amountInr: number;
  redirectUrl: string;
  customerName?: string;
  customerPhone?: string;
}): Promise<{
  mode: "live_api" | "sandbox_test";
  redirectUrl: string;
  phonepeOrderId: string;
}> {
  const cleanOrderId = params.merchantOrderId
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 63);
  const amountPaise = Math.max(100, Math.round(params.amountInr * 100));

  if (hasPhonePeCredentials()) {
    const token = await getPhonePeAccessToken();
    const { baseUrl } = getPhonePeUrls();

    const payload = {
      merchantOrderId: cleanOrderId,
      amount: amountPaise,
      expireAfter: 1200,
      paymentFlow: {
        type: "PG_CHECKOUT",
        message: `Rooh Vastr Order ${cleanOrderId}`,
        merchantUrls: {
          redirectUrl: params.redirectUrl,
        },
      },
      metaInfo: {
        udf1: params.customerName || "Rooh Vastr Customer",
        udf2: params.customerPhone || "",
      },
    };

    const res = await fetch(`${baseUrl}/checkout/v2/pay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `O-Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (res.ok && data.redirectUrl) {
      savePhonePePaymentRecord({
        merchantOrderId: cleanOrderId,
        phonepeOrderId: String(data.orderId || cleanOrderId),
        amountInr: params.amountInr,
        amountPaise,
        state: "PENDING",
        mode: "live_api",
        updatedAt: new Date().toISOString(),
      });

      return {
        mode: "live_api",
        redirectUrl: String(data.redirectUrl),
        phonepeOrderId: String(data.orderId || cleanOrderId),
      };
    }

    throw new Error(data.message || "PhonePe checkout creation failed.");
  }

  // Sandbox Test Flow when PhonePe API keys are not yet configured
  const phonepeOrderId = `PP-SBOX-${cleanOrderId}`;
  savePhonePePaymentRecord({
    merchantOrderId: cleanOrderId,
    phonepeOrderId,
    amountInr: params.amountInr,
    amountPaise,
    state: "PENDING",
    mode: "sandbox_test",
    updatedAt: new Date().toISOString(),
  });

  const sandboxQuery = new URLSearchParams({
    orderId: cleanOrderId,
    amount: String(params.amountInr),
    redirectUrl: params.redirectUrl,
  });

  return {
    mode: "sandbox_test",
    redirectUrl: `/checkout/phonepe-sandbox?${sandboxQuery.toString()}`,
    phonepeOrderId,
  };
}

export async function verifyPhonePeOrderStatus(
  merchantOrderId: string
): Promise<PhonePePaymentRecord> {
  const cleanOrderId = merchantOrderId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 63);
  const existing = getPhonePePaymentRecord(cleanOrderId);

  if (hasPhonePeCredentials()) {
    try {
      const token = await getPhonePeAccessToken();
      const { baseUrl } = getPhonePeUrls();
      const res = await fetch(`${baseUrl}/checkout/v2/order/${cleanOrderId}/status`, {
        headers: {
          Authorization: `O-Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.state) {
        const rawState = String(data.state).toUpperCase();
        const normalizedState: PhonePePaymentState =
          rawState === "COMPLETED"
            ? "COMPLETED"
            : rawState === "FAILED"
            ? "FAILED"
            : "PENDING";

        const details = Array.isArray(data.paymentDetails) ? data.paymentDetails[0] : null;
        return savePhonePePaymentRecord({
          merchantOrderId: cleanOrderId,
          phonepeOrderId: String(data.orderId || existing?.phonepeOrderId || cleanOrderId),
          amountInr:
            typeof data.amount === "number"
              ? Math.round(data.amount / 100)
              : existing?.amountInr || 0,
          amountPaise:
            typeof data.amount === "number" ? data.amount : existing?.amountPaise || 0,
          state: normalizedState,
          mode: "live_api",
          transactionId: details?.transactionId || existing?.transactionId,
          paymentInstrument: details?.paymentMode || existing?.paymentInstrument,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn("[PhonePe Status] API verification failed:", err);
    }
  }

  return (
    existing || {
      merchantOrderId: cleanOrderId,
      phonepeOrderId: `PP-${cleanOrderId}`,
      amountInr: 0,
      amountPaise: 0,
      state: "PENDING",
      mode: "sandbox_test",
      updatedAt: new Date().toISOString(),
    }
  );
}

export function verifyPhonePeWebhookAuth(authHeader: string | null): boolean {
  const username = process.env.PHONEPE_WEBHOOK_USERNAME?.trim();
  const password = process.env.PHONEPE_WEBHOOK_PASSWORD?.trim();
  if (!username || !password) {
    // Fail closed in production when webhook secrets are missing
    return process.env.NODE_ENV !== "production";
  }
  if (!authHeader) return false;
  const expectedHash = crypto
    .createHash("sha256")
    .update(`${username}:${password}`)
    .digest("hex")
    .toLowerCase();
  const provided = authHeader.trim().toLowerCase();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expectedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
