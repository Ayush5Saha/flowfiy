import type { Action } from "@/lib/voice/provider";

export async function request<T>(data: Action): Promise<T> {
  const res = await fetch("/routcore/voice/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
    cache: "no-store",
  });
  if (res.status === 401) {
    window.location.reload();
    throw new Error("Session expired.");
  }
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Refresh and try again.");
  return result;
}
export const message = (err: unknown) => (err instanceof Error ? err.message : "Please try again.");

export function date(when?: string | null) {
  return when
    ? new Date(when).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })
    : "Time unavailable";
}
export function readable(value?: string | null) {
  return value?.replaceAll("_", " ") || "Unknown";
}
