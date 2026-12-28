import { useEffect, useState } from "react";
import type { Agent, Call, History, Job } from "@/lib/voice/provider";
import { campaigns, retryNumbers, matchesWorkflow, type Campaign, type Workflow } from "@/lib/voice/workflow";
import { message, request } from "./client";

type Status = { job: Job | null; minutes?: number | null };
function date(when?: string | null) {
  return when
    ? new Date(when).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })
    : "Time unavailable";
}
function readable(value?: string | null) {
  return value?.replaceAll("_", " ") || "Unknown";
}
function summary(value: unknown) {
  return typeof value === "string"
    ? value
    : value
      ? JSON.stringify(value, null, 2)
      : "Summary pending or unavailable.";
}

export function Calling({
  agent,
  publishing,
  minutes,
  setMinutes,
  workflow,
  campaign,
  history,
}: {
  agent: Agent;
  publishing: boolean;
  minutes: number | null;
  setMinutes: (v: number) => void;
  workflow?: Workflow;
  campaign?: Campaign;
  history: () => void;
}) {
  const id = agent.agent_id;
  const [live, setLive] = useState<Agent>();
  const [job, setJob] = useState<Job | null>(null);
  const [mode, modeTo] = useState<"test" | "start">(campaign ? "start" : "test");
  const [source, chooseSource] = useState<Campaign>(campaign ?? "list");
  const [raw, enter] = useState("");
  const [name, setName] = useState("");
  const [review, setReview] = useState<{ numbers: string[]; duplicates: number }>();
  const [checking, check] = useState(true);
  const [error, fail] = useState("");
  const [info, tell] = useState("");
  const [busy, wait] = useState(false);
  const [rev, refresh] = useState(0);
  const running = job?.state === "running";
  const matches = !workflow || !!(live && matchesWorkflow(live, workflow));
  const enabled =
    matches &&
    live?.state === "live" &&
    live.call_direction !== "inbound" &&
    live.live_version_id &&
    !running &&
    !checking &&
    (minutes === null || minutes > 0);
  useEffect(() => {
    let cancelled = false;
    check(true);
    fail("");
    setReview(undefined);
    Promise.all([request<Agent>({ action: "agent", agent: id }), request<Status>({ action: "status", agent: id })])
      .then(([a, s]) => {
        if (cancelled) return;
        setLive(a);
        setJob(s.job);
        if (s.minutes != null) setMinutes(s.minutes);
      })
      .catch((e) => {
        if (!cancelled) {
          setLive(undefined);
          fail(message(e));
        }
      })
      .finally(() => {
        if (!cancelled) check(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, rev, setMinutes]);
  useEffect(() => {
    if (!running || busy || checking) return;
    let cancel = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const s = await request<Status>({ action: "status", agent: id });
        if (cancel) return;
        setJob(s.job);
        if (s.minutes != null) setMinutes(s.minutes);
        if (s.job?.state === "running") timer = setTimeout(poll, 8000);
      } catch (e) {
        if (!cancel) fail(message(e) + " Refresh to resume updates.");
      }
    };
    timer = setTimeout(poll, 8000);
    return () => {
      cancel = true;
      clearTimeout(timer);
    };
  }, [running, busy, checking, id, setMinutes]);
  async function perform(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    tell("");
    try {
      await fn();
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  function launch() {
    if (!review || !enabled || !live?.live_version_id) return;
    const version = live.live_version_id;
    const base = { agent: id, version, confirmed: true, workflow } as const;
    perform(async () => {
      setReview(undefined);
      if (mode === "test") {
        await request({ ...base, action: "test", number: review.numbers[0], name });
        tell("Test call requested. Check call history for the result.");
      } else {
        const res = await request<Status>({
          ...base,
          action: "start",
          numbers: review.numbers.join("\n"),
        });
        setJob(res.job);
        if (res.minutes != null) setMinutes(res.minutes);
        tell("Batch submitted. Dispatch counts show how many calls the agent attempted.");
      }
      enter("");
      setName("");
    });
  }
  return (
    <div className="vd-columns">
      <section>
        <div className="vd-tools">
          <h2>{agent.name}</h2>
          <button disabled={checking || busy} onClick={() => refresh((n) => n + 1)}>
            Refresh status
          </button>
        </div>
        <p>
          {readable(live?.language ?? agent.language)} · {readable(live?.call_direction ?? agent.call_direction)} ·{" "}
          {live?.state ?? agent.state}
        </p>
        {checking ? (
          <p>Checking the published agent…</p>
        ) : (
          live && (
            <>
              {workflow && (
                <p className="vd-note">
                  {matches ? "Published script matches " : "The live prompt does not match "}
                  <b>{workflow.name}</b>.{" "}
                  {!matches &&
                    (publishing
                      ? "Return to Workflows to review and publish the saved script, or select a matching agent."
                      : "Choose an agent already running this script.")}
                </p>
              )}
              <details>
                <summary>Review live agent instructions</summary>
                <pre>
                  {live.first_message}
                  {"\n\n"}
                  {live.prompt || "No script returned."}
                </pre>
              </details>
              {!enabled && matches && !running && (
                <p role="alert">
                  {minutes === 0
                    ? "Recharge your calling minutes."
                    : "Select a live outbound agent with a published version."}
                </p>
              )}
              <fieldset disabled={busy || !enabled}>
                <div className="vd-row vd-modes">
                  {(["test", "start"] as const).map((m) => (
                    <button
                      key={m}
                      aria-pressed={m === mode}
                      onClick={() => {
                        modeTo(m);
                        setReview(undefined);
                        enter("");
                        fail("");
                        tell("");
                      }}
                    >
                      {m === "test" ? "Test call" : "Call a list"}
                    </button>
                  ))}
                </div>
                {mode === "test" ? (
                  <>
                    <label>
                      Your test number
                      <input
                        value={raw}
                        onChange={(e) => {
                          enter(e.target.value);
                          setReview(undefined);
                        }}
                        type="tel"
                        maxLength={40}
                        placeholder="+91…"
                      />
                    </label>
                    <label>
                      Recipient name (optional)
                      <input
                        maxLength={80}
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setReview(undefined);
                        }}
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Workflow
                      <select
                        value={source}
                        onChange={(e) => {
                          chooseSource(e.target.value as Campaign);
                          enter("");
                          setReview(undefined);
                          tell("");
                          fail("");
                        }}
                      >
                        {Object.entries(campaigns).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {source !== "list" && (
                      <>
                        <p className="vd-small">
                          Use each number’s latest non-test call in the last 30 days. Review the list before
                          dialing.
                        </p>
                        <button
                          className="vd-secondary"
                          onClick={() =>
                            perform(async () => {
                              setReview(undefined);
                              enter("");
                              const calls: Call[] = [];
                              let cursor: string | undefined;
                              for (let page = 0; page < 10; page++) {
                                const batch: History = await request({ action: "calls", agent: id, cursor });
                                calls.push(...batch.calls);
                                cursor = batch.next_cursor || undefined;
                                if (!cursor) break;
                              }
                              const numbers = retryNumbers(calls, source);
                              enter(numbers.join("\n"));
                              tell(
                                numbers.length +
                                  " matching numbers from " +
                                  calls.length +
                                  " recent calls. " +
                                  (cursor ? "Only the latest 10 pages were checked." : ""),
                              );
                            })
                          }
                        >
                          Find matching numbers
                        </button>
                      </>
                    )}
                    <label>
                      Phone numbers
                      <textarea
                        rows={6}
                        maxLength={20000}
                        value={raw}
                        placeholder="Paste one phone number per line"
                        onChange={(e) => {
                          enter(e.target.value);
                          setReview(undefined);
                        }}
                      />
                    </label>
                    <label>
                      Or upload a single phone column (.csv or .txt)
                      <input
                        type="file"
                        accept=".txt,.csv"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          e.target.value = "";
                          enter("");
                          setReview(undefined);
                          await perform(async () => {
                            if (file.size > 20000)
                              throw new Error("Upload up to 500 numbers in a file smaller than 20 KB.");
                            const text = await file.text();
                            enter(
                              text
                                .trim()
                                .replace(/^"?(phone|mobile|number|phone_number)"?\s*\r?\n/i, "")
                                .replace(/"/g, ""),
                            );
                          });
                        }}
                      />
                    </label>
                  </>
                )}
                <p className="vd-small">
                  10-digit numbers use +91. Include the country code for other destinations.{" "}
                  {mode === "start" && "Up to 500 numbers. Duplicates are removed."}
                </p>
                {!review ? (
                  <button
                    disabled={!raw.trim()}
                    className="vd-primary"
                    onClick={() =>
                      perform(async () =>
                        setReview(await request({ action: "review", raw, single: mode === "test" })),
                      )
                    }
                  >
                    Review {mode === "test" ? "test call" : "recipients"}
                  </button>
                ) : (
                  <form
                    className="vd-review"
                    onSubmit={(e) => {
                      e.preventDefault();
                      launch();
                    }}
                  >
                    <h3>
                      {agent.name} will dial {review.numbers.length}{" "}
                      {review.numbers.length === 1 ? "number" : "numbers"} now
                    </h3>
                    <pre>{review.numbers.join("\n")}</pre>
                    {!!review.duplicates && <p>{review.duplicates} duplicates removed.</p>}

                    <label>
                      <input type="checkbox" required />I confirmed Elite access and reviewed the live script. I
                      have permission to call these numbers and approve usage charges.
                    </label>
                    <button className="vd-primary">
                      {mode === "test" ? "Place test call" : "Start " + review.numbers.length + " calls"}
                    </button>
                    <button type="button" onClick={() => setReview(undefined)}>
                      Cancel
                    </button>
                  </form>
                )}
              </fieldset>
            </>
          )
        )}
        {error && <p role="alert">{error}</p>}
        <p role="status">{busy ? "Working…" : info}</p>
      </section>
      <aside>
        <h3>Calling minutes</h3>
        <p>{minutes === null ? "Remaining minutes unavailable." : minutes + " minutes left."}</p>
        <p className="vd-small">Only answered calls use minutes. Each call rounds up to the next whole minute.</p>
        <h3>Batch status</h3>
        {job ? (
          <>
            <p>
              {readable(job.state)} · {job.dispatched ?? 0} of {job.total ?? "—"} dispatched · {job.failed ?? 0}{" "}
              failed
            </p>
            {job.started_at && <p className="vd-small">Started {date(job.started_at)} IST</p>}
            {running && (
              <>
                <progress max={job.total || 1} value={job.dispatched ?? 0} />
                <button
                  className="vd-secondary"
                  disabled={busy}
                  onClick={() =>
                    perform(async () => {
                      if (!job.started_at) throw new Error("Refresh the batch status before stopping.");
                      if (!confirm("Stop remaining calls? Active conversations will continue.")) return;
                      const data = await request<Status>({ action: "stop", agent: id, started: job.started_at });
                      setJob(data.job);
                      tell("Stop requested.");
                    })
                  }
                >
                  Stop remaining calls
                </button>
              </>
            )}
          </>
        ) : (
          <p>{checking ? "Checking status…" : "No batch in progress."}</p>
        )}
        <button onClick={history}>View call history →</button>
      </aside>
    </div>
  );
}

export function HistoryView({ agent }: { agent: Agent }) {
  const [data, set] = useState<History>({ calls: [] });
  const [selected, select] = useState<Call>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(true);
  const [filter, change] = useState("");
  const [query, search] = useState({ phone: "", rev: 0, cursor: "" });
  useEffect(() => {
    let stale = false;
    wait(true);
    fail("");
    if (!query.cursor) {
      select(undefined);
      set({ calls: [] });
    }
    request<History>({
      action: "calls",
      agent: agent.agent_id,
      phone: query.phone,
      cursor: query.cursor || undefined,
    })
      .then((v) => {
        if (!stale) set((prev) => ({ ...v, calls: query.cursor ? [...prev.calls, ...v.calls] : v.calls }));
      })
      .catch((e) => {
        if (!stale) fail(message(e));
      })
      .finally(() => {
        if (!stale) wait(false);
      });
    return () => {
      stale = true;
    };
  }, [agent.agent_id, query]);
  async function open(call: string) {
    wait(true);
    fail("");
    select(undefined);
    try {
      select(await request<Call>({ action: "detail", call }));
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="vd-columns vd-history">
      <section>
        <h2>{agent.name} · Last 30 days</h2>
        <form
          className="vd-row"
          onSubmit={(e) => {
            e.preventDefault();
            search({ phone: filter.trim(), cursor: "", rev: query.rev + 1 });
          }}
        >
          <input
            type="tel"
            maxLength={32}
            placeholder="Filter by phone number"
            aria-label="Filter by phone number"
            value={filter}
            onChange={(e) => change(e.target.value)}
          />
          <button className="vd-secondary" disabled={busy}>
            {filter ? "Search" : "Refresh"}
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {!busy && !error && !data.calls.length && <p>No calls found.</p>}
        {data.calls.map((c) => (
          <button
            disabled={busy}
            className="vd-call"
            key={c.call_id}
            aria-pressed={selected?.call_id === c.call_id}
            onClick={() => open(c.call_id)}
          >
            <span>
              {c.to_number} {c.is_test ? "· Test" : ""}
              <small>{date(c.created_at)} IST</small>
            </span>
            <span>
              {readable(c.dial_outcome || c.status || c.state)}
              <small>{c.duration_seconds ?? 0} sec</small>
            </span>
          </button>
        ))}
        {busy && <p role="status">Loading…</p>}
        {data.next_cursor && (
          <button disabled={busy} onClick={() => search({ ...query, cursor: data.next_cursor! })}>
            Older calls
          </button>
        )}
      </section>
      <aside>
        {!selected ? (
          <p>Select a call to read the summary and transcript.</p>
        ) : (
          <>
            <div className="vd-tools">
              <h3>{selected.to_number}</h3>
              <button disabled={busy} onClick={() => open(selected.call_id)}>
                Refresh
              </button>
            </div>
            <pre>{summary(selected.summary)}</pre>
            <h3>Transcript</h3>
            {Array.isArray(selected.transcript) && selected.transcript.length ? (
              selected.transcript.map((line, i) => (
                <p key={i}>
                  <strong>{line.speaker}</strong> {line.text}
                </p>
              ))
            ) : (
              <pre>
                {typeof selected.transcript === "string"
                  ? selected.transcript
                  : "Transcript pending or unavailable."}
              </pre>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
