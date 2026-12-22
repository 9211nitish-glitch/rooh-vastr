import { NextRequest, NextResponse } from "next/server";
import {
  RESET_VERIFIED_COOKIE,
  USER_SESSION_COOKIE,
  createUserSessionToken,
  getCustomerByEmail,
  upsertCustomerAccount,
  verifySignedPayload,
} from "@/lib/auth/user-session";

interface ResetTokenPayload {
  email: string;
  exp: number;
}

export async function POST(req: NextRequest) {
  const cookieToken = req.cookies.get(RESET_VERIFIED_COOKIE)?.value;
  const verified = verifySignedPayload<ResetTokenPayload>(cookieToken);

  if (!verified?.email) {
    return NextResponse.json(
      {
        success: false,
        error: "Gmail ownership must be verified via Google Sign-In before setting a new password.",
      },
      { status: 401 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const newPassword = body.password || "";

  if (newPassword.length < 6) {
    return NextResponse.json(
      { success: false, error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }

  const existing = await getCustomerByEmail(verified.email);
  const updated = await upsertCustomerAccount({
    email: verified.email,
    name: existing?.name || verified.email.split("@")[0],
    password: newPassword,
    provider: "password",
  });

  const sessionToken = createUserSessionToken({
    email: updated.email,
    name: updated.name,
    provider: "password",
  });

  const res = NextResponse.json({
    success: true,
    email: updated.email,
    message: "Password updated via verified Gmail.",
  });
  res.cookies.delete(RESET_VERIFIED_COOKIE);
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
