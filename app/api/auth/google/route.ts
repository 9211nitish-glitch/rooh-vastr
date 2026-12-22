import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  getPublicOrigin,
  sanitizeRedirectPath,
  signPayload,
} from "@/lib/auth/user-session";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.redirect(
      new URL(
        `/login?authError=${encodeURIComponent(
          "GOOGLE_CLIENT_ID is not configured on the server."
        )}`,
        getPublicOrigin(req)
      )
    );
  }

  const nextPath = sanitizeRedirectPath(req.nextUrl.searchParams.get("next"), "/account");
  const intent = req.nextUrl.searchParams.get("intent") || "customer";
  const nonce = crypto.randomBytes(20).toString("hex");
  const origin = getPublicOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const stateToken = signPayload({
    nonce,
    next: nextPath,
    intent,
    exp: Date.now() + 1000 * 60 * 10, // 10 minutes
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state: nonce,
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const response = NextResponse.redirect(authUrl);
  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: stateToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return response;
}
