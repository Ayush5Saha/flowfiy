import test from "node:test";
import assert from "node:assert/strict";
import { actions, provider, VoiceError } from "../src/lib/voice/provider";
import { numbersFor, templates, scriptFor, workflowSchema } from "../src/lib/voice/workflow";

test("each template can generate a complete branching prompt", () => {
  for (const w of templates) {
    assert(workflowSchema.safeParse(w).success);
    const script = scriptFor(w);
    assert(w.instructions && script.includes(w.instructions));
    for (const route of w.routes) assert(script.includes(route.action));
  }
});

test("instructions survive edits and older workflows retain their original script", () => {
  const old = { ...templates[0] };
  delete old.instructions;
  const draft = workflowSchema.parse({ ...old, instructions: "  Keep it short.\nAsk before transferring.  " });
  assert.equal(draft.instructions, "Keep it short.\nAsk before transferring.");
  assert(scriptFor(draft).includes(draft.instructions));
  assert.equal(scriptFor(workflowSchema.parse(old)), scriptFor({ ...old, instructions: " " }));
  assert(!workflowSchema.safeParse({ ...old, instructions: "x".repeat(4001) }).success);
});

test("validate and deduplicate before dialing", () => {
  const review = numbersFor("98765-43210\n+919876543210, +1 (202) 555-0100;invalid");
  assert.deepEqual(review, { numbers: ["+919876543210", "+12025550100"], duplicates: 1, invalid: ["invalid"] });
  assert(!actions.safeParse({ action: "start", agent: "demo", version: "v1", numbers: "9876543210" }).success);
});

test("mock HumanAwaaz dispatch, test, stop and refusal paths", async (t) => {
  const old = process.env.HUMANAWAAZ_API_KEY;
  process.env.HUMANAWAAZ_API_KEY = "local-test-only";
  t.after(() => {
    if (old) process.env.HUMANAWAAZ_API_KEY = old;
    else delete process.env.HUMANAWAAZ_API_KEY;
  });
  const posts: string[] = [];
  let state = "live",
    left = 100,
    running = false,
    denied = false;
  const job = { state: "running", total: 1, started_at: "2026-12-28T10:00:00Z" };
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    const path = new URL(url).pathname;
    if (options.method === "POST") {
      posts.push(path);
      if (denied) return Response.json({}, { status: 402 });
      if (path.endsWith("/calls")) {
        assert.deepEqual(JSON.parse(String(options.body)), { numbers: ["+919876543210"] });
        return Response.json(job);
      }
      if (path.endsWith("/stop")) return Response.json({ job: { ...job, state: "stopped" } });
      return Response.json({});
    }
    if (path.endsWith("/dispatch"))
      return Response.json({ job: running ? job : null, minutes: { minutes_left: left } });
    return Response.json({
      agent_id: "demo",
      name: "Demo",
      state,
      live_version_id: "v1",
      call_direction: "outbound",
      prompt: scriptFor(templates[0]),
    });
  });
  const data = {
    agent: "demo",
    version: "v1",
    confirmed: true,
    workflow: templates[0],
    action: "start",
    numbers: "9876543210, +919876543210",
  } as const;
  state = "paused";
  await assert.rejects(provider(data), VoiceError);
  state = "live";
  await assert.rejects(
    provider({ ...data, workflow: { ...templates[0], instructions: "Use a different introduction." } }),
    VoiceError,
  );
  await assert.rejects(provider({ ...data, workflow: templates[1] }), VoiceError);
  await assert.rejects(provider({ ...data, version: "stale" }), VoiceError);
  left = 0;
  await assert.rejects(provider(data), VoiceError);
  left = 100;
  running = true;
  await assert.rejects(provider(data), VoiceError);
  assert.equal(posts.length, 0);
  await provider({ action: "stop", agent: "demo", started: job.started_at });
  running = false;
  await provider(data);
  const one = {
    action: "test",
    agent: "demo",
    version: "v1",
    number: "9876543210",
    name: "",
    confirmed: true,
  } as const;
  await provider(one);
  assert.deepEqual(posts, [
    "/rasen/agents/demo/dispatch/stop",
    "/rasen/agents/demo/sync",
    "/rasen/agents/demo/calls",
    "/rasen/agents/demo/test-call",
  ]);
  denied = true;
  await assert.rejects(provider(one), (err: unknown) => err instanceof VoiceError && err.status === 402);
});

test("retry workflows exclude tests and people reached since a missed call", async () => {
  const { retryNumbers } = await import("../src/lib/voice/workflow");
  const calls = [
    { to_number: "+12025550101", dial_outcome: "answered" },
    { to_number: "+12025550101", dial_outcome: "busy" },
    { to_number: "+12025550102", dial_outcome: "busy", is_test: true },
    { to_number: "+12025550103", dial_outcome: "busy" },
    { to_number: "+12025550104", dial_outcome: "no_answer" },
  ];
  assert.deepEqual(retryNumbers(calls, "busy"), ["+12025550103"]);
  assert.deepEqual(retryNumbers(calls, "no_answer"), ["+12025550104"]);
});
