import crypto from "crypto";
import { NextRequest } from "next/server";

const ADMIN_COOKIE_NAME = "rooh_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/**
 * Returns the configured ADMIN_SECRET from environment variables.
 * Fails closed (returns empty string) in production if unset.
 */
export function getAdminSecret(): string {
  const secret = process.env.ADMIN_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    return "";
  }
  return "";
}

/**
 * Constant-time string comparison to mitigate timing side-channels.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Creates an HMAC-SHA256 signed admin session token: `<expiryMs>.<signatureHex>`.
 */
export function createAdminSessionToken(): string {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error("ADMIN_SECRET is not configured.");
  }
  const expiresAt = String(Date.now() + SESSION_TTL_MS);
  const signature = crypto
    .createHmac("sha256", secret)
    .update(expiresAt)
    .digest("hex");
  return `${expiresAt}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 signed admin session token.
 */
export function verifyAdminSessionToken(token: string): boolean {
  const secret = getAdminSecret();
  if (!secret || !token) return false;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;

  const expiresAtStr = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!/^\d+$/.test(expiresAtStr) || !/^[a-f0-9]{64}$/i.test(providedSig)) {
    return false;
  }

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(expiresAtStr)
    .digest("hex");
  return safeEqual(providedSig.toLowerCase(), expectedSig.toLowerCase());
}

/**
 * Validates whether an incoming request has verified Admin privileges.
 * Supports:
 * 1. HMAC-signed Admin Session Cookie (`rooh_admin_session`)
 * 2. Header `x-admin-key` matching ADMIN_SECRET
 * 3. Header `authorization: Bearer <ADMIN_SECRET>`
 */
export function isAuthorizedAdmin(req: Request | NextRequest): boolean {
  const secret = getAdminSecret();
  if (!secret) return false;

  // 1. Check HTTP Header x-admin-key or authorization
  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (token && safeEqual(token, secret)) return true;
  }

  const customKey = req.headers.get("x-admin-key");
  if (customKey && safeEqual(customKey.trim(), secret)) {
    return true;
  }

  // 2. Check HMAC-signed Session Cookie
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE_NAME}=([^;]*)`));
  if (match && match[1]) {
    const cookieVal = decodeURIComponent(match[1]);
    if (verifyAdminSessionToken(cookieVal)) {
      return true;
    }
  }

  return false;
}

export { ADMIN_COOKIE_NAME };
