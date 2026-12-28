import { useEffect, useRef, useState } from "react";
import type { Agent, Call, History } from "@/lib/voice/provider";
import { callsCsv, totals } from "@/lib/voice/workflow";
import { date, message, readable, request } from "./client";

const ranges = { 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days" };
type Days = 7 | 30 | 90;
const outcome = (c: Call) => c.dial_outcome || c.status || c.state || "unknown";

function text(value: unknown) {
  return typeof value === "string" ? value : value ? JSON.stringify(value, null, 2) : "";
}
function clock(ms?: number | null) {
  if (ms == null) return "";
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
// Collected answers arrive as loosely shaped records, so label them by whichever name field is present.
function answers(rows?: Record<string, unknown>[] | null) {
  return (rows ?? []).map((row) => {
    const label = row.name ?? row.key ?? row.field ?? row.label;
    return typeof label === "string"
      ? { label: readable(label), value: text(row.value ?? row.answer) || "Not collected" }
      : { label: "Answer", value: text(row) };
  });
}

function Detail({ call }: { call: Call }) {
  const context = call.variables?.find((v) => v.key === "recipient_context")?.value;
  const collected = answers(call.extraction);
  return (
    <>
      <dl className="vd-facts">
        <div>
          <dt>Outcome</dt>
          <dd>{readable(outcome(call))}</dd>
        </div>
        <div>
          <dt>How it ended</dt>
          <dd>{readable(call.end_reason)}</dd>
        </div>
        <div>
          <dt>Length</dt>
          <dd>{call.duration_seconds ?? 0} sec</dd>
        </div>
      </dl>
      {!!call.poll_after_seconds && <p role="status">Still processing. This updates by itself.</p>}
      <h3>Summary</h3>
      <pre>{text(call.summary) || "Summary pending or unavailable."}</pre>
      {!!collected.length && (
        <>
          <h3>Answers collected</h3>
          <dl className="vd-facts">
            {collected.map((a, i) => (
              <div key={i}>
                <dt>{a.label}</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h3>Transcript</h3>
      {Array.isArray(call.transcript) && call.transcript.length ? (
        call.transcript.map((line, i) => (
          <p key={i}>
            <strong className="vd-speaker">{readable(line.speaker)}</strong> <span className="vd-small">{clock(line.start_ms)}</span>
            <br />
            {line.text}
          </p>
        ))
      ) : (
        <pre>
          {typeof call.transcript === "string" && call.transcript
            ? call.transcript
            : "Transcript pending or unavailable."}
        </pre>
      )}
      {typeof context === "string" && context && (
        <details>
          <summary>What the agent knew before calling</summary>
          <pre>{context}</pre>
        </details>
      )}
    </>
  );
}

export function HistoryView({ agent }: { agent: Agent }) {
  const [data, set] = useState<History>({ calls: [] });
  const [selected, select] = useState<Call>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(true);
  const [filter, change] = useState("");
  const [only, limit] = useState("");
  const [query, search] = useState({ phone: "", days: 30 as Days, rev: 0, cursor: "" });
  const polls = useRef(0);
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
      phone: query.phone || undefined,
      days: query.days,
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
  // A call that just ended has no summary yet. Follow the service's own retry hint until it is ready.
  useEffect(() => {
    if (!selected?.poll_after_seconds || polls.current >= 20) return;
    let stale = false;
    const timer = setTimeout(
      () => {
        polls.current++;
        request<Call>({ action: "detail", call: selected.call_id })
          .then((c) => {
            if (!stale) select(c);
          })
          .catch((e) => {
            if (!stale) fail(message(e));
          });
      },
      Math.max(5, selected.poll_after_seconds) * 1000,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [selected]);
  async function open(call: string) {
    wait(true);
    fail("");
    select(undefined);
    polls.current = 0;
    try {
      select(await request<Call>({ action: "detail", call }));
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob(["\ufeff" + callsCsv(shown)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "routcore-calls.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const outcomes = [...new Set(data.calls.map(outcome))].sort();
  const shown = only && outcomes.includes(only) ? data.calls.filter((c) => outcome(c) === only) : data.calls;
  const sum = totals(shown);
  return (
    <div className="vd-columns vd-history">
      <section>
        <h2>{agent.name}</h2>
        <form
          className="vd-row"
          onSubmit={(e) => {
            e.preventDefault();
            search({ ...query, phone: filter.trim(), cursor: "", rev: query.rev + 1 });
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
        <div className="vd-row vd-filters">
          <select
            aria-label="Date range"
            value={query.days}
            disabled={busy}
            onChange={(e) => search({ ...query, days: Number(e.target.value) as Days, cursor: "" })}
          >
            {Object.entries(ranges).map(([days, label]) => (
              <option key={days} value={days}>
                {label}
              </option>
            ))}
          </select>
          <select aria-label="Outcome" value={only} onChange={(e) => limit(e.target.value)}>
            <option value="">All outcomes</option>
            {outcomes.map((o) => (
              <option key={o} value={o}>
                {readable(o)}
              </option>
            ))}
          </select>
          <button type="button" disabled={!shown.length} onClick={download}>
            Export CSV
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!busy && !error && !shown.length && <p>No calls found.</p>}
        {!!shown.length && (
          <p className="vd-small">
            {shown.length} {shown.length === 1 ? "call" : "calls"} · {sum.answered} answered · {sum.minutes} min on
            calls{data.next_cursor ? ". Older calls aren’t counted until you load them." : ""}
          </p>
        )}
        {shown.map((c) => (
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
              {readable(outcome(c))}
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
            <Detail call={selected} />
          </>
        )}
      </aside>
    </div>
  );
}
