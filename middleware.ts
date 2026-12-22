import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_COOKIE_NAME = "rooh_admin_session";

async function verifySignedSessionCookie(token: string | undefined, secret: string): Promise<boolean> {
  if (!token || !secret) return false;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;

  const expiresAtStr = token.slice(0, dotIdx);
  const sigHex = token.slice(dotIdx + 1);
  if (!/^\d+$/.test(expiresAtStr) || !/^[a-f0-9]{64}$/i.test(sigHex)) {
    return false;
  }

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = new Uint8Array(
      sigHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
    );
    return await crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(expiresAtStr));
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const ADMIN_SECRET = process.env.ADMIN_SECRET?.trim() || "";
  const sessionCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization");
  const customHeader = request.headers.get("x-admin-key");

  const headerAuthed =
    Boolean(ADMIN_SECRET) &&
    ((authHeader && authHeader.replace(/^Bearer\s+/i, "").trim() === ADMIN_SECRET) ||
      customHeader?.trim() === ADMIN_SECRET);

  const isAuthed =
    headerAuthed || (await verifySignedSessionCookie(sessionCookie, ADMIN_SECRET));

  // 1. Protect Admin UI pages (except /admin/login)
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!isAuthed) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Protect Admin APIs (/api/admin/*) except /api/admin/auth
  if (pathname.startsWith("/api/admin") && !pathname.startsWith("/api/admin/auth")) {
    if (!isAuthed) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin authorization required" },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
