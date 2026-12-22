import { NextRequest, NextResponse } from "next/server";
import {
  RESET_VERIFIED_COOKIE,
  USER_SESSION_COOKIE,
  getUserSessionFromRequest,
} from "@/lib/auth/user-session";

export async function GET(req: NextRequest) {
  const session = getUserSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      email: session.email,
      name: session.name,
      avatar: session.avatar || "",
      provider: session.provider,
    },
  });
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(USER_SESSION_COOKIE);
  res.cookies.delete(RESET_VERIFIED_COOKIE);
  return res;
}
