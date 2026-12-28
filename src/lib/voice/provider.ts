import { z } from "zod";
import { matchesWorkflow, numbersFor, workflowSchema } from "./workflow";

export class VoiceError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly denied = false,
  ) {
    super(message);
  }
}

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/);
const agentId = { agent: id };
const launch = { ...agentId, version: id, confirmed: z.literal(true), workflow: workflowSchema.optional() };
export const actions = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review"), raw: z.string().max(20000), single: z.boolean() }),
  z.object({ action: z.literal("overview") }),
  z.object({ action: z.literal("agent"), ...agentId }),
  z.object({
    action: z.literal("publish"),
    ...agentId,
    id: z.string().uuid(),
    savedAt: z.string().datetime(),
    agentUpdated: z.string().min(1).max(100),
    version: id.nullable(),
    confirmed: z.literal(true),
  }).strict(),
  z.object({
    action: z.literal("calls"),
    ...agentId,
    cursor: z.string().max(2048).optional(),
    phone: z.string().max(32).optional(),
    days: z.union([z.literal(7), z.literal(30), z.literal(90)]).optional(),
  }),
  z.object({ action: z.literal("detail"), call: id }),
  z.object({ action: z.literal("status"), ...agentId }),
  z.object({ action: z.literal("stop"), ...agentId, started: z.string().min(1).max(100) }),
  z.object({
    action: z.literal("test"),
    ...launch,
    number: z.string().min(1).max(40),
    name: z.string().trim().max(80),
  }),
  z.object({
    action: z.literal("start"),
    ...launch,
    numbers: z.string().min(1).max(20000),
  }),
  z.object({ action: z.literal("library") }),
  z.object({ action: z.literal("save"), workflow: workflowSchema, id: z.string().uuid().optional() }),
  z.object({ action: z.literal("remove"), id: z.string().uuid() }),
]);
export type Action = z.infer<typeof actions>;
const agentSchema = z.object({
  agent_id: id,
  name: z.string(),
  state: z.string(),
  language: z.string().nullish(),
  voice_name: z.string().nullish(),
  call_direction: z.string().nullish(),
  minutes_used: z.number().nullish(),
});
const fullAgent = agentSchema.extend({
  prompt: z.string().nullish(),
  first_message: z.string().nullish(),
  live_version_id: id.nullish(),
  updated_at: z.string().nullish(),
  description: z.string().nullish(),
  phone_number: z.string().nullish(),
  gender: z.string().nullish(),
  max_call_duration_seconds: z.number().nullish(),
  voicemail_detection: z.boolean().nullish(),
  ivr_hangup: z.boolean().nullish(),
  bg_audio: z.string().nullish(),
  timezone: z.string().nullish(),
  transfer_number: z.string().nullish(),
});
export type Agent = z.infer<typeof fullAgent>;
const job = z.object({
  state: z.string(),
  total: z.number().nullish(),
  dispatched: z.number().nullish(),
  failed: z.number().nullish(),
  started_at: z.string().nullish(),
  finished_at: z.string().nullish(),
});
export type Job = z.infer<typeof job>;
// Call records drop the leading +, which every number needs before it can be dialled or matched again.
const dialled = z.string().transform((value) => (/^[1-9]\d{6,14}$/.test(value) ? "+" + value : value));
const call = z.object({
  call_id: id,
  to_number: dialled.nullish(),
  status: z.string().nullish(),
  state: z.string().nullish(),
  dial_outcome: z.string().nullish(),
  end_reason: z.string().nullish(),
  duration_seconds: z.number().nullish(),
  created_at: z.string().nullish(),
  is_test: z.boolean().optional(),
});
const detail = call.extend({
  summary: z.unknown(),
  transcript: z
    .union([
      z.string(),
      z.array(
        z.object({ speaker: z.string().nullish(), text: z.string().nullish(), start_ms: z.number().nullish() }),
      ),
    ])
    .nullish(),
  extraction: z.array(z.record(z.unknown())).nullish(),
  variables: z.array(z.object({ key: z.string(), value: z.unknown() })).nullish(),
  poll_after_seconds: z.number().nullish(),
});
const paging = z.object({
  next_cursor: z.string().nullish(),
  window_start: z.string().nullish(),
  window_end: z.string().nullish(),
});
export type Call = z.infer<typeof detail>;
export type History = { calls: Call[]; next_cursor?: string | null };

export async function api(path: string, body?: object, write?: "PUT" | "POST") {
  const key = (write && process.env.HUMANAWAAZ_PUBLISH_KEY) || process.env.HUMANAWAAZ_API_KEY;
  if (!key) throw new VoiceError("The calling service is not connected.", 503);
  let res: Response;
  try {
    res = await fetch("https://voiceapi.humanawaaz.com/rasen/" + path, {
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      method: write ?? (body ? "POST" : "GET"),
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(14000),
      cache: "no-store",
      redirect: "error",
    });
  } catch {
    if (write) throw new VoiceError("The request timed out. Refresh the agent before trying again.", 502);
    throw new VoiceError(
      body
        ? "No confirmation received. Check dispatch and history before trying again."
        : "Could not reach the calling service. Try refreshing.",
      502,
    );
  }
  if (!res.ok) {
    if (write) {
      if (res.status === 401 || res.status === 403)
        throw new VoiceError("Publishing access is required for this account. Your workflow is still saved.", 403);
      throw new VoiceError(
        res.status === 422 ? "The agent rejected the workflow settings." : "Could not confirm the change. Refresh the agent before trying again.",
        502,
      );
    }
    const message: Record<number, string> = {
      401: "Could not connect to your calling account.",
      403: "This action is unavailable for this calling account.",
      402: "Your minutes have run out. Calling is paused.",
      404: "This agent or call is no longer available.",
      409: "The agent is busy. Refresh the dispatch status.",
      422: "Invalid call details. Check the agent and recipient numbers.",
      429: "The calling service is busy. Wait a moment and refresh.",
    };
    throw new VoiceError(
      message[res.status] ?? "The calling service could not confirm the request. Check history before retrying.",
      res.status === 401 ? 502 : res.status,
      res.status === 401 || res.status === 403,
    );
  }
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

const balance = (data: unknown) =>
  z.object({ minutes: z.object({ minutes_left: z.number() }) }).safeParse(data).data?.minutes.minutes_left ?? null;
function jobFrom(data: Record<string, unknown>) {
  return job.nullable().parse("job" in data ? data.job : data);
}
function oneNumber(raw: string) {
  const { numbers, invalid, duplicates } = numbersFor(raw);
  if (numbers.length !== 1 || invalid.length || duplicates)
    throw new VoiceError("Enter one valid phone number including its country code.");
  return numbers[0];
}
export async function provider(input: Exclude<Action, { action: "publish" }>) {
  if (input.action === "review") {
    if (input.single) return { numbers: [oneNumber(input.raw)], duplicates: 0 };
    const { numbers, invalid, duplicates } = numbersFor(input.raw);
    if (invalid.length)
      throw new VoiceError("Check these entries: " + invalid.slice(0, 4).join(", ").slice(0, 130));
    if (!numbers.length || numbers.length > 500) throw new VoiceError("Use 1–500 unique phone numbers.");
    return { numbers, duplicates };
  }
  if (input.action === "overview") {
    // Bootstrap can require a Studio session even on accounts with API access.
    const result = await api("bootstrap").catch(() => api("agents"));
    return {
      agents: z.array(agentSchema).parse(result.agents),
      minutes: balance(result),
      // The calling key is refused by the update and publish endpoints, so publishing needs its own credential.
      publishing: !!process.env.HUMANAWAAZ_PUBLISH_KEY,
    };
  }
  if (input.action === "detail") {
    const data = await api("calls/" + input.call);
    return detail.parse(data.call ?? data);
  }
  if (!("agent" in input)) throw new VoiceError("Unknown voice command.");
  const path = "agents/" + input.agent;
  async function getAgent() {
    const data = await api(path);
    return fullAgent.parse(data.agent ?? data);
  }
  if (input.action === "agent") return getAgent();
  if (input.action === "calls") {
    // Later pages are only valid with the first page's window, so it travels inside our cursor.
    const query = new URLSearchParams(input.cursor ? {} : { days: String(input.days ?? 30) });
    const page = new URLSearchParams(input.cursor);
    for (const key of ["cursor", "window_start", "window_end"]) {
      const value = page.get(key);
      if (value) query.set(key, value);
    }
    if (input.phone) query.set("to_number", oneNumber(input.phone));
    const data = await api(path + "/calls?" + query);
    const { next_cursor, ...span } = paging.parse(data);
    const next = new URLSearchParams({ cursor: next_cursor ?? "" });
    for (const [key, value] of Object.entries(span)) if (value) next.set(key, value);
    return {
      calls: z.array(call).parse(data.calls),
      next_cursor: next_cursor ? next.toString() : null,
      minutes: balance(data),
    };
  }
  const dispatch = await api(path + "/dispatch");
  const current = jobFrom(dispatch);
  if (input.action === "status") return { job: current, minutes: balance(dispatch) };
  if (input.action === "stop") {
    if (current?.state !== "running" || current.started_at !== input.started)
      throw new VoiceError("This dispatch changed. Refresh before stopping it.", 409);
    return { job: jobFrom(await api(path + "/dispatch/stop", {})) };
  }
  if (current?.state === "running") throw new VoiceError("A batch is already running. Check dispatch first.", 409);
  if ((balance(dispatch) ?? 1) <= 0) throw new VoiceError("No minutes left. Calling is paused.", 402);
  const agent = await getAgent();
  if (agent.state !== "live" || agent.call_direction === "inbound" || agent.live_version_id !== input.version)
    throw new VoiceError("The agent changed or is not available for outbound calls. Refresh before calling.", 409);
  if (input.workflow && !matchesWorkflow(agent, input.workflow))
    throw new VoiceError(
      "The published agent script does not match this workflow. Choose an agent with a matching script.",
      409,
    );
  if (input.action === "test") {
    await api(path + "/test-call", { number: oneNumber(input.number), name: input.name || undefined });
    return { ok: true };
  }
  const { numbers, invalid } = numbersFor(input.numbers);
  if (invalid.length || !numbers.length || numbers.length > 500)
    throw new VoiceError("Use 1–500 valid, unique numbers.");
  try {
    await api(path + "/sync", {});
  } catch (err) {
    // Sync only refreshes stored recipient details and refuses API keys. The numbers below don't depend on it.
    if (!(err instanceof VoiceError && err.denied))
      throw new VoiceError("Recipient sync failed. No calls were placed. Refresh and try again.", 502);
  }
  const data = await api(path + "/calls", { numbers });
  return { job: jobFrom(data), minutes: balance(data) };
}
