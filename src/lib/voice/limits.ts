import "server-only";
import { NextResponse } from "next/server";
import { apiRateLimit, enforceRateLimit, generationRateLimit, loginRateLimit } from "@/lib/rate-limit";

const rules = {
  login: { limiter: loginRateLimit, limit: 8, windowMs: 600_000 },
  dial: { limiter: generationRateLimit, limit: 5, windowMs: 60_000 },
  api: { limiter: apiRateLimit, limit: 60, windowMs: 60_000 },
};
const attempts = new Map<string, number[]>();

// Retain an instance-local sliding window even when the shared limiter is unavailable.
export async function voiceLimit(kind: keyof typeof rules, identity = "admin") {
  const { limiter, limit, windowMs } = rules[kind];
  const key = "routcore-voice:" + kind + ":" + identity;
  const now = Date.now();
  const times = (attempts.get(key) ?? []).filter((t) => t > now - windowMs);
  if (times.length >= limit) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((times[0] + windowMs - now) / 1000)) } },
    );
  }
  if (attempts.size >= 4096 && !attempts.has(key)) attempts.delete(attempts.keys().next().value!);
  attempts.set(key, [...times, now]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      enforceRateLimit(limiter, key),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 800); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
