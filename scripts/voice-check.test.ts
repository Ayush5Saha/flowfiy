import test from "node:test";
import assert from "node:assert/strict";
import { actions, provider, VoiceError, type Call } from "../src/lib/voice/provider";
import { publish } from "../src/lib/voice/publish";
import {
  callsCsv,
  numbersFor,
  retryNumbers,
  templates,
  totals,
  scriptFor,
  workflowSchema,
} from "../src/lib/voice/workflow";

test("each template can generate a complete branching prompt", () => {
  for (const w of templates) {
    assert(workflowSchema.safeParse(w).success);
    const script = scriptFor(w);
    assert(w.instructions && script.includes(w.instructions));
    for (const route of w.routes) assert(script.includes(route.action));
  }
});

test("publish only a reviewed, current, saved workflow and verify live settings", async (t) => {
  const old = process.env.HUMANAWAAZ_API_KEY;
  const writeKey = process.env.HUMANAWAAZ_PUBLISH_KEY;
  process.env.HUMANAWAAZ_API_KEY = "local-test-only";
  process.env.HUMANAWAAZ_PUBLISH_KEY = "local-write-test";
  t.after(() => {
    if (writeKey) process.env.HUMANAWAAZ_PUBLISH_KEY = writeKey;
    else delete process.env.HUMANAWAAZ_PUBLISH_KEY;
    if (old) process.env.HUMANAWAAZ_API_KEY = old;
    else delete process.env.HUMANAWAAZ_API_KEY;
  });
  const entry = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    updated: "2026-12-28T10:40:00Z",
    workflow: templates[0],
  };
  const input = {
    action: "publish",
    agent: "demo",
    agentUpdated: "previous",
    version: "v1",
    id: entry.id,
    savedAt: entry.updated,
    confirmed: true,
  } as const;
  assert(actions.safeParse(input).success);
  assert(!actions.safeParse({ ...input, confirmed: false }).success);
  assert(!actions.safeParse({ ...input, workflow: templates[1] }).success);
  const original = {
    agent_id: "demo",
    name: "Demo",
    updated_at: "previous",
    state: "live",
    live_version_id: "v1",
    description: "Demo",
    gender: "female",
    voice_id: "voice",
    voice_name: "Original",
    agent_name: "Demo",
    language: "english",
    first_message: "Hello",
    prompt: "Old script",
    goals: [],
    additional_context: null,
    extraction_fields: [{ name: "city", type: "text" }],
    max_call_duration_seconds: 300,
    voicemail_detection: true,
    ivr_hangup: true,
    bg_audio: "none",
    bg_volume: 12,
    timezone: "Asia/Kolkata",
    transfer_number: null,
    knowledge_source_ids: ["guide"],
    phone_number: "+12025550100",
    call_direction: "outbound",
  };
  let agent = { ...original };
  let running = false;
  let denied = true;
  let ignorePublish = true;
  let automatic = false;
  let denyPublish = false;
  const writes: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    const path = new URL(url).pathname;
    assert.equal(
      new Headers(options.headers).get("Authorization"),
      options.method === "GET" ? "Bearer local-test-only" : "Bearer local-write-test",
    );
    if (options.method === "GET") {
      if (path.endsWith("/dispatch")) return Response.json({ job: running ? { state: "running" } : null });
      return Response.json({ agent });
    }
    writes.push(options.method + " " + path);
    if (denied) return Response.json({}, { status: 401 });
    if (options.method === "PUT") {
      const body = JSON.parse(String(options.body));
      assert.equal(body.prompt, scriptFor(entry.workflow));
      assert.equal(body.first_message, entry.workflow.greeting);
      assert.equal(body.language, "hinglish");
      assert.equal(body.voice_id, original.voice_id);
      assert.equal(body.phone_number, original.phone_number);
      assert.deepEqual(body.knowledge_source_ids, original.knowledge_source_ids);
      assert.deepEqual(body.extraction_fields, original.extraction_fields);
      assert(!("live_version_id" in body || "agent_id" in body || "state" in body));
      agent = { ...agent, ...body, state: "draft" };
      if (automatic) agent = { ...agent, state: "live", live_version_id: "v3" };
    } else if (denyPublish) {
      return Response.json({}, { status: 403 });
    } else if (!ignorePublish) {
      agent = { ...agent, state: "live", live_version_id: "v2", updated_at: "next" };
    }
    return Response.json({ ok: true });
  });
  await assert.rejects(publish(input, []), /saved workflow changed/);
  await assert.rejects(publish({ ...input, savedAt: "stale" }, [entry]), /saved workflow changed/);
  await assert.rejects(publish({ ...input, version: "v0" }, [entry]), /Agent settings changed/);
  await assert.rejects(publish({ ...input, agentUpdated: "stale" }, [entry]), /Agent settings changed/);
  running = true;
  await assert.rejects(publish(input, [entry]), /campaign/);
  running = false;
  assert.equal(writes.length, 0);
  await assert.rejects(publish(input, [entry]), /Publishing access/);
  assert.deepEqual(writes, ["PUT /rasen/agents/demo"]);
  denied = false;
  denyPublish = true;
  await assert.rejects(publish(input, [entry]), /draft was saved but publishing access was denied/);
  agent = { ...original };
  denyPublish = false;
  await assert.rejects(publish(input, [entry]), /not confirmed/);
  agent = { ...original };
  ignorePublish = false;
  writes.length = 0;
  const result = await publish(input, [entry]);
  assert(result.changed);
  assert.equal(result.agent.live_version_id, "v2");
  assert.deepEqual(writes, ["PUT /rasen/agents/demo", "POST /rasen/agents/demo/publish"]);
  const repeat = await publish({ ...input, version: "v2", agentUpdated: "next" }, [entry]);
  assert(!repeat.changed);
  assert.equal(writes.length, 2);
  agent = { ...original };
  writes.length = 0;
  automatic = true;
  assert.equal((await publish(input, [entry])).agent.live_version_id, "v3");
  assert.deepEqual(writes, ["PUT /rasen/agents/demo"]);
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
    denied = false,
    syncStatus = 200;
  const job = { state: "running", total: 1, started_at: "2026-12-28T10:00:00Z" };
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    const path = new URL(url).pathname;
    if (options.method === "POST") {
      posts.push(path);
      if (denied) return Response.json({}, { status: 402 });
      if (path.endsWith("/sync")) return Response.json({}, { status: syncStatus });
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
      language: templates[0].language.toLowerCase(),
      first_message: templates[0].greeting,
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
  posts.length = 0;
  syncStatus = 500;
  await assert.rejects(provider(data), /No calls were placed/);
  assert.deepEqual(posts, ["/rasen/agents/demo/sync"]);
  syncStatus = 401;
  await provider(data);
  assert.equal(posts.at(-1), "/rasen/agents/demo/calls");
  denied = true;
  await assert.rejects(provider(one), (err: unknown) => err instanceof VoiceError && err.status === 402);
});

test("later history pages keep the first page's window and publishing needs its own key", async (t) => {
  const old = { call: process.env.HUMANAWAAZ_API_KEY, write: process.env.HUMANAWAAZ_PUBLISH_KEY };
  process.env.HUMANAWAAZ_API_KEY = "local-test-only";
  delete process.env.HUMANAWAAZ_PUBLISH_KEY;
  t.after(() => {
    if (old.call) process.env.HUMANAWAAZ_API_KEY = old.call;
    else delete process.env.HUMANAWAAZ_API_KEY;
    if (old.write) process.env.HUMANAWAAZ_PUBLISH_KEY = old.write;
    else delete process.env.HUMANAWAAZ_PUBLISH_KEY;
  });
  const span = { window_start: "2026-11-28T10:00:00Z", window_end: "2026-12-28T10:00:00Z" };
  const seen: URLSearchParams[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith("/bootstrap")) return Response.json({}, { status: 401 });
    if (pathname.endsWith("/agents")) return Response.json({ agents: [] });
    seen.push(searchParams);
    return Response.json({ calls: [], next_cursor: searchParams.has("cursor") ? null : "a+b/c=", ...span });
  });
  const first = (await provider({ action: "calls", agent: "demo" })) as { next_cursor: string };
  const last = (await provider({ action: "calls", agent: "demo", cursor: first.next_cursor })) as {
    next_cursor: string | null;
  };
  assert.deepEqual(Object.fromEntries(seen[0]), { days: "30" });
  assert.deepEqual(Object.fromEntries(seen[1]), { cursor: "a+b/c=", ...span });
  assert.equal(last.next_cursor, null);
  assert.equal(((await provider({ action: "overview" })) as { publishing: boolean }).publishing, false);
  process.env.HUMANAWAAZ_PUBLISH_KEY = "local-write-test";
  assert.equal(((await provider({ action: "overview" })) as { publishing: boolean }).publishing, true);
});

test("numbers from call records can be matched and dialled again", async (t) => {
  const old = process.env.HUMANAWAAZ_API_KEY;
  process.env.HUMANAWAAZ_API_KEY = "local-test-only";
  t.after(() => {
    if (old) process.env.HUMANAWAAZ_API_KEY = old;
    else delete process.env.HUMANAWAAZ_API_KEY;
  });
  const seen: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    seen.push(new URL(url).search);
    // The live service returns numbers without the leading +.
    return Response.json({
      calls: [
        { call_id: "a", to_number: "919876543210", dial_outcome: "no_answer", duration_seconds: 0 },
        { call_id: "b", to_number: "6591234567", dial_outcome: "no_answer", duration_seconds: 0 },
        { call_id: "c", to_number: "919876543211", dial_outcome: "answered", duration_seconds: 90 },
      ],
    });
  });
  const { calls } = (await provider({ action: "calls", agent: "demo", days: 90 })) as { calls: Call[] };
  assert.equal(seen[0], "?days=90");
  assert.deepEqual(retryNumbers(calls, "no_answer"), ["+919876543210", "+6591234567"]);
  assert.deepEqual(numbersFor("919876543210\n912345678901").numbers, ["+919876543210"]);
  assert.deepEqual(totals(calls), { answered: 1, minutes: 1.5 });
  const csv = callsCsv([{ ...calls[2], created_at: "2026-12-28T10:00:00Z", end_reason: 'said "no"' }]);
  assert.equal(csv.split("\r\n")[1], '"+919876543211","2026-12-28 15:30:00","answered","said ""no""","90","no"');
});

test("retry workflows exclude tests and people reached since a missed call", () => {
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
