import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const root = "/routcore/voice";
export const cookieName = "routcore_voice";
export const lifetime = 8 * 60 * 60;

export function configured() {
  return (
    !!process.env.ROUTCORE_VOICE_EMAIL &&
    !!process.env.ROUTCORE_VOICE_PASSWORD_HASH &&
    (process.env.ROUTCORE_VOICE_SESSION_SECRET?.length ?? 0) >= 32
  );
}

export function voiceToken(expires: number) {
  if (!configured()) throw new Error("Voice sign-in is not configured.");
  const signature = createHmac("sha256", process.env.ROUTCORE_VOICE_SESSION_SECRET!)
    .update(
      JSON.stringify([root, process.env.ROUTCORE_VOICE_EMAIL, process.env.ROUTCORE_VOICE_PASSWORD_HASH, expires]),
    )
    .digest("hex");
  return expires + "." + signature;
}

export async function signedIn() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!configured() || !token || !/^\d{13}\.[0-9a-f]{64}$/.test(token)) return false;
  const expires = Number(token.split(".")[0]);
  return expires > Date.now() && timingSafeEqual(Buffer.from(token), Buffer.from(voiceToken(expires)));
}

export function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  const protocol = process.env.NODE_ENV === "production" ? "https:" : new URL(request.url).protocol;
  return (
    origin === protocol + "//" + request.headers.get("host") &&
    request.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
