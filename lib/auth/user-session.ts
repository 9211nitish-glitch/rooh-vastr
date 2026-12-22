import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

export const USER_SESSION_COOKIE = "rooh_user_session";
export const OAUTH_STATE_COOKIE = "rooh_oauth_state";
export const RESET_VERIFIED_COOKIE = "rooh_reset_verified";

export interface AuthenticatedUserSession {
  email: string;
  name: string;
  avatar?: string;
  provider: "google" | "password";
  iat: number;
  exp: number;
}

export interface StoredCustomerAccount {
  email: string;
  name: string;
  passwordHash: string;
  provider: "google" | "password";
  createdAt: string;
  updatedAt: string;
}

const g = globalThis as unknown as {
  __roohCustomers?: Map<string, StoredCustomerAccount>;
};

function getCustomerMap(): Map<string, StoredCustomerAccount> {
  if (!g.__roohCustomers) {
    g.__roohCustomers = new Map();
  }
  return g.__roohCustomers;
}

function getSigningSecret(): string {
  const configured =
    process.env.AUTH_SESSION_SECRET ||
    process.env.ADMIN_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.CRON_SECRET;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  return "rooh_dev_ephemeral_session_key_change_in_prod";
}

function b64urlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function b64urlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signPayload<T extends object>(payload: T): string {
  const encoded = b64urlEncode(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest();
  return `${encoded}.${b64urlEncode(sig)}`;
}

export function verifySignedPayload<T>(token: string | undefined | null): T | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = b64urlEncode(
    crypto.createHmac("sha256", getSigningSecret()).update(encoded).digest()
  );

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(b64urlDecode(encoded)) as { exp?: number };
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

export function createUserSessionToken(
  user: Omit<AuthenticatedUserSession, "iat" | "exp">,
  ttlMs = 1000 * 60 * 60 * 24 * 7
): string {
  const now = Date.now();
  return signPayload<AuthenticatedUserSession>({
    ...user,
    email: user.email.trim().toLowerCase(),
    iat: now,
    exp: now + ttlMs,
  });
}

export function getUserSessionFromRequest(req: NextRequest): AuthenticatedUserSession | null {
  const token = req.cookies.get(USER_SESSION_COOKIE)?.value;
  const parsed = verifySignedPayload<AuthenticatedUserSession>(token);
  if (!parsed?.email) return null;
  return parsed;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function getCustomerByEmail(email: string): Promise<StoredCustomerAccount | null> {
  const normalized = email.trim().toLowerCase();
  if (supabaseServer) {
    try {
      const { data } = await supabaseServer
        .from("rooh_customer_accounts")
        .select("email, name, password_hash, provider, created_at, updated_at")
        .eq("email", normalized)
        .maybeSingle();
      if (data?.email) {
        return {
          email: data.email,
          name: data.name,
          passwordHash: data.password_hash || "",
          provider: data.provider === "google" ? "google" : "password",
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }
    } catch {
      // Fallback cleanly to memory map if unreachable
    }
  }
  return getCustomerMap().get(normalized) || null;
}

export async function upsertCustomerAccount(params: {
  email: string;
  name: string;
  password?: string;
  provider: "google" | "password";
}): Promise<StoredCustomerAccount> {
  const normalized = params.email.trim().toLowerCase();
  const existing = await getCustomerByEmail(normalized);
  const now = new Date().toISOString();

  const updated: StoredCustomerAccount = {
    email: normalized,
    name: params.name.trim() || existing?.name || normalized.split("@")[0],
    passwordHash: params.password
      ? hashPassword(params.password)
      : existing?.passwordHash || "",
    provider: params.provider,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  getCustomerMap().set(normalized, updated);

  if (supabaseServer) {
    try {
      await supabaseServer.from("rooh_customer_accounts").upsert(
        {
          email: updated.email,
          name: updated.name,
          password_hash: updated.passwordHash,
          provider: updated.provider,
          created_at: updated.createdAt,
          updated_at: updated.updatedAt,
        },
        { onConflict: "email" }
      );
    } catch {
      // non-blocking memory mirror remains
    }
  }

  return updated;
}

export function getPublicOrigin(req: NextRequest): string {
  const fwdHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const fwdProto =
    req.headers.get("x-forwarded-proto") || (fwdHost?.includes("localhost") ? "http" : "https");
  if (fwdHost) {
    return `${fwdProto}://${fwdHost}`;
  }
  return req.nextUrl.origin;
}

export function sanitizeRedirectPath(raw: string | null | undefined, fallback = "/account"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}
