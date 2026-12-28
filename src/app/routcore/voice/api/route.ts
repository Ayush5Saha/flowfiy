import { NextRequest, NextResponse } from "next/server";
import { signedIn, sameSite } from "@/lib/voice/auth";
import { actions, provider, VoiceError } from "@/lib/voice/provider";
import { library, remove, save } from "@/lib/voice/library";
import { voiceLimit } from "@/lib/voice/limits";
import { publish } from "@/lib/voice/publish";

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function POST(req: NextRequest) {
  if (!sameSite(req)) return reply({ error: "Invalid request origin." }, 403);
  if (!(await signedIn())) return reply({ error: "Sign in again." }, 401);
  const parsed = actions.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: "Check the required fields and try again." }, 400);
  const input = parsed.data;
  const limited = await voiceLimit(input.action === "start" || input.action === "test" || input.action === "publish" ? "dial" : "api");
  if (limited) return limited;
  try {
    switch (input.action) {
      case "publish":
        return reply(await publish(input, await library()));
      case "library":
        return reply((await library()).sort((a, b) => b.updated.localeCompare(a.updated)));
      case "save":
        return reply(await save(input.workflow, input.id));
      case "remove":
        await remove(input.id);
        return reply({ ok: true });
      default:
        return reply(await provider(input));
    }
  } catch (err) {
    if (err instanceof VoiceError) return reply({ error: err.message }, err.status);
    if (input.action === "publish")
      return reply({ error: "Cannot verify the saved workflow and agent settings. Refresh and retry." }, 502);
    if (["save", "remove", "library"].includes(input.action))
      return reply({ error: "Could not access saved workflows. Check storage and retry." }, 503);
    return reply({ error: "Could not confirm the result. Check call history before retrying." }, 502);
  }
}
