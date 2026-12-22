import { NextRequest, NextResponse } from "next/server";
import {
  USER_SESSION_COOKIE,
  createUserSessionToken,
  getCustomerByEmail,
  upsertCustomerAccount,
  verifyPassword,
} from "@/lib/auth/user-session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      mode?: "signin" | "signup";
      email?: string;
      password?: string;
      name?: string;
    };

    const mode = body.mode === "signup" ? "signup" : "signin";
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const name = (body.name || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await getCustomerByEmail(email);

    if (mode === "signup") {
      if (existing && existing.passwordHash) {
        return NextResponse.json(
          {
            success: false,
            error: "An account with this email already exists. Please sign in or reset password via Gmail.",
          },
          { status: 409 }
        );
      }

      const created = await upsertCustomerAccount({
        email,
        name: name || email.split("@")[0],
        password,
        provider: "password",
      });

      const token = createUserSessionToken({
        email: created.email,
        name: created.name,
        provider: "password",
      });

      const res = NextResponse.json({
        success: true,
        user: { email: created.email, name: created.name, provider: "password" },
      });
      res.cookies.set({
        name: USER_SESSION_COOKIE,
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Sign in mode
    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          error: "Account not found. Please click 'New Account' or 'Continue with Gmail'.",
        },
        { status: 401 }
      );
    }

    if (!existing.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          error:
            "This account was created via Google Sign-In. Click 'Continue with Gmail' or use 'Reset via Gmail' to set a password.",
        },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, existing.passwordHash)) {
      return NextResponse.json(
        { success: false, error: "Incorrect email or password." },
        { status: 401 }
      );
    }

    const token = createUserSessionToken({
      email: existing.email,
      name: existing.name,
      provider: "password",
    });

    const res = NextResponse.json({
      success: true,
      user: { email: existing.email, name: existing.name, provider: "password" },
    });
    res.cookies.set({
      name: USER_SESSION_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Authentication error occurred." },
      { status: 500 }
    );
  }
}
