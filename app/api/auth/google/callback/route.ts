import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "@/lib/auth/admin-auth";
import { getDeliveryPartners } from "@/lib/delivery/partners-store";
import {
  OAUTH_STATE_COOKIE,
  RESET_VERIFIED_COOKIE,
  USER_SESSION_COOKIE,
  createUserSessionToken,
  getPublicOrigin,
  sanitizeRedirectPath,
  signPayload,
  upsertCustomerAccount,
  verifySignedPayload,
} from "@/lib/auth/user-session";

interface StatePayload {
  nonce: string;
  next: string;
  intent: string;
  exp: number;
}

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const errorParam = req.nextUrl.searchParams.get("error");
  const code = req.nextUrl.searchParams.get("code");
  const returnedState = req.nextUrl.searchParams.get("state");
  const stateCookie = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const parsedState = verifySignedPayload<StatePayload>(stateCookie);

  const fallbackErrorDest =
    parsedState?.intent === "admin"
      ? "/admin/login"
      : parsedState?.intent === "delivery"
      ? "/delivery"
      : parsedState?.intent === "reset"
      ? "/reset-password"
      : "/login";

  if (errorParam) {
    return NextResponse.redirect(
      new URL(
        `${fallbackErrorDest}?authError=${encodeURIComponent(`Google Sign-In error: ${errorParam}`)}`,
        origin
      )
    );
  }

  if (!code || !returnedState || !parsedState || parsedState.nonce !== returnedState) {
    return NextResponse.redirect(
      new URL(
        `${fallbackErrorDest}?authError=${encodeURIComponent(
          "Google login session expired or state mismatch. Please try again."
        )}`,
        origin
      )
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(
        `${fallbackErrorDest}?authError=${encodeURIComponent(
          "Google OAuth credentials are missing on the server."
        )}`,
        origin
      )
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(
        new URL(
          `${fallbackErrorDest}?authError=${encodeURIComponent(
            tokenData.error_description || tokenData.error || "Google token exchange failed."
          )}`,
          origin
        )
      );
    }

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!userRes.ok || !profile.email || profile.email_verified === false) {
      return NextResponse.redirect(
        new URL(
          `${fallbackErrorDest}?authError=${encodeURIComponent(
            "Unable to verify your Gmail address from Google."
          )}`,
          origin
        )
      );
    }

    const email = profile.email.trim().toLowerCase();
    const displayName = profile.name?.trim() || email.split("@")[0];
    const avatar = profile.picture || "";

    await upsertCustomerAccount({
      email,
      name: displayName,
      provider: "google",
    });

    const sessionToken = createUserSessionToken({
      email,
      name: displayName,
      avatar,
      provider: "google",
    });

    // Handle Admin Login Intent
    if (parsedState.intent === "admin") {
      const allowedList = (
        process.env.ADMIN_ALLOWED_EMAILS ||
        process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
        "admin@roohvastr.com,care@roohvastr.in"
      )
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

      if (allowedList.includes(email)) {
        const res = NextResponse.redirect(new URL("/admin", origin));
        res.cookies.delete(OAUTH_STATE_COOKIE);
        res.cookies.set({
          name: USER_SESSION_COOKIE,
          value: sessionToken,
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        res.cookies.set({
          name: ADMIN_COOKIE_NAME,
          value: createAdminSessionToken(),
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        return res;
      }

      const partners = await getDeliveryPartners();
      const isPartner = partners.some((p) => p.email?.toLowerCase() === email);
      if (isPartner) {
        const res = NextResponse.redirect(new URL("/auth/callback?next=/delivery", origin));
        res.cookies.delete(OAUTH_STATE_COOKIE);
        res.cookies.set({
          name: USER_SESSION_COOKIE,
          value: sessionToken,
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        return res;
      }

      const res = NextResponse.redirect(
        new URL(
          `/admin/login?authError=${encodeURIComponent(
            `Google account verified (${email}), but it is not listed in ADMIN_ALLOWED_EMAILS. Use Admin Passcode or add this Gmail in Vercel env.`
          )}`,
          origin
        )
      );
      res.cookies.delete(OAUTH_STATE_COOKIE);
      res.cookies.set({
        name: USER_SESSION_COOKIE,
        value: sessionToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Handle Gmail-only Password Reset Intent
    if (parsedState.intent === "reset") {
      const resetToken = signPayload({
        email,
        exp: Date.now() + 1000 * 60 * 15, // 15 minutes
      });
      const res = NextResponse.redirect(
        new URL(`/reset-password?mode=update&email=${encodeURIComponent(email)}`, origin)
      );
      res.cookies.delete(OAUTH_STATE_COOKIE);
      res.cookies.set({
        name: RESET_VERIFIED_COOKIE,
        value: resetToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 15,
      });
      return res;
    }

    // Standard Customer / Delivery Partner OAuth completion
    const nextSafe = sanitizeRedirectPath(parsedState.next, "/account");
    const res = NextResponse.redirect(
      new URL(`/auth/callback?next=${encodeURIComponent(nextSafe)}`, origin)
    );
    res.cookies.delete(OAUTH_STATE_COOKIE);
    res.cookies.set({
      name: USER_SESSION_COOKIE,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.redirect(
      new URL(
        `${fallbackErrorDest}?authError=${encodeURIComponent(
          "Network error verifying Google Sign-In. Please try again."
        )}`,
        origin
      )
    );
  }
}
