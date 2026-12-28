import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/admin-auth";
import { enforceRateLimit, loginRateLimit, getClientIp } from "@/lib/rate-limit";
import { cookieName, configured, lifetime, root, sameSite, voiceToken } from "@/lib/voice/auth";

const credentials = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(256) });
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: root,
};

export async function POST(req: NextRequest) {
  if (!sameSite(req)) return NextResponse.json({ error: "Reload this page to sign in." }, { status: 403 });
  if (!configured()) return NextResponse.json({ error: "Voice sign-in is not configured." }, { status: 503 });
  const limited = await enforceRateLimit(loginRateLimit, "voice-login:" + getClientIp(req));
  if (limited) return limited;
  const input = credentials.safeParse(await req.json().catch(() => null));
  if (
    !input.success ||
    !verifyPassword(input.data.password, process.env.ROUTCORE_VOICE_PASSWORD_HASH!) ||
    input.data.email.toLowerCase() !== process.env.ROUTCORE_VOICE_EMAIL!.toLowerCase()
  ) {
    return NextResponse.json({ error: "Check your email and password." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookieName, voiceToken(Date.now() + lifetime * 1000), { ...options, maxAge: lifetime });
  return response;
}

export async function DELETE(req: NextRequest) {
  if (!sameSite(req)) return new NextResponse(null, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookieName, "", { ...options, maxAge: 0 });
  return response;
}
