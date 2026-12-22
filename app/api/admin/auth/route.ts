import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminSecret,
  isAuthorizedAdmin,
  safeEqual,
} from "@/lib/auth/admin-auth";
import { supabaseServer } from "@/lib/supabase/server";
import { getDeliveryPartners } from "@/lib/delivery/partners-store";

function setAdminSessionCookie(response: NextResponse) {
  const signedToken = createAdminSessionToken();
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: signedToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function GET(req: NextRequest) {
  const authenticated = isAuthorizedAdmin(req);
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { passcode, key, accessToken } = body;

    // 1. Optional Google OAuth (Gmail) verification via Supabase JWT
    if (typeof accessToken === "string" && accessToken.trim()) {
      if (!supabaseServer) {
        return NextResponse.json(
          { success: false, error: "Supabase auth server is not configured." },
          { status: 500 }
        );
      }

      const { data, error } = await supabaseServer.auth.getUser(accessToken.trim());
      if (error || !data?.user?.email) {
        return NextResponse.json(
          { success: false, error: "Invalid or expired Gmail OAuth session." },
          { status: 401 }
        );
      }

      const email = data.user.email.toLowerCase();
      const allowedList = (
        process.env.ADMIN_ALLOWED_EMAILS ||
        process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
        "admin@roohvastr.com,care@roohvastr.in"
      )
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

      if (allowedList.includes(email)) {
        const response = NextResponse.json({
          success: true,
          message: `Authenticated via Gmail (${email})`,
          email,
        });
        setAdminSessionCookie(response);
        return response;
      }

      const partners = await getDeliveryPartners();
      const isPartner = partners.some((p) => p.email?.toLowerCase() === email);
      if (isPartner) {
        return NextResponse.json(
          {
            success: false,
            redirectTo: "/delivery",
            error: `Signed in as Delivery Partner (${email}). Redirecting to Delivery Partner App.`,
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: `Gmail (${email}) is verified, but not in ADMIN_ALLOWED_EMAILS. Sign in with passcode or register as Delivery Partner at /delivery.`,
        },
        { status: 403 }
      );
    }

    const providedKey = (passcode || key || "").trim();
    const validKey = getAdminSecret();

    if (!validKey) {
      return NextResponse.json(
        { success: false, error: "Admin authentication is not configured on the server." },
        { status: 503 }
      );
    }

    // Verify strictly against configured ADMIN_SECRET using constant-time comparison
    if (providedKey && safeEqual(providedKey, validKey)) {
      const response = NextResponse.json({
        success: true,
        message: "Admin authenticated successfully",
      });
      setAdminSessionCookie(response);
      return response;
    }

    return NextResponse.json(
      { success: false, error: "Invalid admin passcode or secret key" },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Authentication error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true, message: "Logged out" });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  return response;
}
