import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import type { Saved } from "./library";
import { api, provider, VoiceError, type Action, type Agent } from "./provider";
import { matchesWorkflow, scriptFor } from "./workflow";

// The update endpoint replaces the full form. Require every retained setting
// so an incomplete API response cannot silently reset routing or the voice.
const settings = z.object({
  name: z.string().min(1),
  description: z.string().nullable(),
  gender: z.enum(["female", "male"]),
  voice_id: z.string().nullable(),
  voice_name: z.string().nullable(),
  agent_name: z.string().nullable(),
  goals: z.array(z.string()),
  additional_context: z.string().nullable(),
  extraction_fields: z.array(z.record(z.unknown())),
  max_call_duration_seconds: z.number(),
  voicemail_detection: z.boolean(),
  ivr_hangup: z.boolean(),
  bg_audio: z.string(),
  bg_volume: z.number(),
  timezone: z.string(),
  transfer_number: z.string().nullable(),
  knowledge_source_ids: z.array(z.string()),
  phone_number: z.string().nullable(),
  call_direction: z.enum(["outbound", "inbound"]),
});

export type Publication = { agent: Agent; changed: boolean };
type Publish = Extract<Action, { action: "publish" }>;

export async function publish(input: Publish, saved: Saved[]): Promise<Publication> {
  const entry = saved.find((item) => item.id === input.id);
  if (!entry || entry.updated !== input.savedAt)
    throw new VoiceError("The saved workflow changed. Reload it before publishing.", 409);
  const { workflow } = entry;
  const path = "agents/" + input.agent;
  const read = async () => {
    const data = await api(path);
    const raw = data.agent ?? data;
    const info = z
      .object({
        agent_id: z.literal(input.agent),
        state: z.string(),
        updated_at: z.string(),
        live_version_id: z.string().nullish(),
        first_message: z.string().nullish(),
        prompt: z.string().nullish(),
        language: z.string(),
      })
      .parse(raw);
    const retained = settings.safeParse(raw);
    if (!retained.success)
      throw new VoiceError(
        "Some agent settings are unavailable. Publishing stopped to protect the current setup.",
        409,
      );
    return { info, retained: retained.data };
  };
  async function checkDispatch() {
    const status = (await provider({ action: "status", agent: input.agent })) as { job: { state: string } | null };
    if (status.job && !["done", "stopped", "error", "completed", "failed"].includes(status.job.state))
      throw new VoiceError("Wait for the current calling campaign to finish before publishing.", 409);
  }
  const before = await read();
  if ((before.info.live_version_id ?? null) !== input.version || before.info.updated_at !== input.agentUpdated)
    throw new VoiceError("Agent settings changed. Review the current agent before publishing.", 409);
  if (!["live", "draft"].includes(before.info.state))
    throw new VoiceError("Publishing is unavailable for this agent state.", 409);
  const result = (snapshot: typeof before, changed: boolean): Publication => ({
    agent: {
      ...snapshot.info,
      name: snapshot.retained.name,
      call_direction: snapshot.retained.call_direction,
      voice_name: snapshot.retained.voice_name,
    },
    changed,
  });
  const matches = (snapshot: typeof before) => matchesWorkflow(snapshot.info, workflow);
  if (before.info.state === "live" && before.info.live_version_id && matches(before)) return result(before, false);
  await checkDispatch();
  if (!matches(before)) {
    await api(
      path,
      {
        ...before.retained,
        language: workflow.language.toLowerCase(),
        first_message: workflow.greeting,
        prompt: scriptFor(workflow),
        purpose: workflow.name,
      },
      "PUT",
    );
  }
  try {
    const staged = await read();
    if (!matches(staged) || !isDeepStrictEqual(staged.retained, before.retained))
      throw new VoiceError("Agent settings changed during the update. Refresh and review before continuing.", 409);
    const verified = (snapshot: typeof before) =>
      snapshot.info.state === "live" &&
      !!snapshot.info.live_version_id &&
      snapshot.info.live_version_id !== input.version &&
      matches(snapshot) &&
      isDeepStrictEqual(snapshot.retained, before.retained);
    if (verified(staged)) return result(staged, true);
    const resetToDraft = staged.info.state === "draft" && !staged.info.live_version_id;
    if (
      !resetToDraft &&
      (staged.info.live_version_id !== input.version || !["live", "draft"].includes(staged.info.state))
    )
      throw new VoiceError("Agent version changed. Refresh and review the agent.", 409);
    await checkDispatch();
    await api(path + "/publish", undefined, "POST");
    const after = await read();
    if (verified(after)) return result(after, true);
    throw new VoiceError("A new live version was not confirmed. Refresh the agent before calling.", 409);
  } catch (error) {
    if (error instanceof VoiceError && error.status === 403)
      throw new VoiceError(
        "The agent draft was saved but publishing access was denied. Check the live version before calling.",
        403,
      );
    if (error instanceof VoiceError && error.status === 409) throw error;
    throw new VoiceError(
      "Agent settings may have changed. Refresh and verify the live version before calling.",
      502,
    );
  }
}
