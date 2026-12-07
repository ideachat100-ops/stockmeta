import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminSession } from "@/lib/auth";
import { ADMIN_EMAIL } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const jar = await cookies();
  const savedState = jar.get("sm_google_state")?.value;
  jar.delete("sm_google_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/admin/login?error=google_failed`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/admin/login?error=google_not_configured`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return NextResponse.redirect(`${origin}/admin/login?error=google_failed`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await userRes.json();

    if (!profile.email_verified || String(profile.email || "").toLowerCase() !== ADMIN_EMAIL) {
      return NextResponse.redirect(`${origin}/admin/login?error=unauthorized_email`);
    }

    await createAdminSession();
    return NextResponse.redirect(`${origin}/admin`);
  } catch {
    return NextResponse.redirect(`${origin}/admin/login?error=google_failed`);
  }
}
