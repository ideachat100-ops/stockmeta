import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_EMAIL } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = new URL(req.url).origin;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/admin/login?error=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const jar = await cookies();
  jar.set("sm_google_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    login_hint: ADMIN_EMAIL,
    prompt: "select_account",
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
