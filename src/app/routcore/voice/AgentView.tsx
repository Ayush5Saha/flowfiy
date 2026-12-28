import { useEffect, useState } from "react";
import type { Agent } from "@/lib/voice/provider";
import { date, message, readable, request } from "./client";

const onOff = (value?: boolean | null) => (value == null ? "Not reported" : value ? "On" : "Off");

export function AgentView({ agent, publishing }: { agent: Agent; publishing: boolean }) {
  const [live, set] = useState<Agent>();
  const [error, fail] = useState("");
  const [rev, refresh] = useState(0);
  useEffect(() => {
    let stale = false;
    fail("");
    request<Agent>({ action: "agent", agent: agent.agent_id })
      .then((a) => {
        if (!stale) set(a);
      })
      .catch((e) => {
        if (!stale) fail(message(e));
      });
    return () => {
      stale = true;
    };
  }, [agent.agent_id, rev]);
  const limit = live?.max_call_duration_seconds;
  const rows: [string, string][] = live
    ? [
        ["Status", readable(live.state)],
        ["Calls", readable(live.call_direction)],
        ["Phone number", live.phone_number || "None assigned"],
        ["Language", readable(live.language)],
        ["Voice", [live.voice_name, live.gender && readable(live.gender)].filter(Boolean).join(" · ") || "Default"],
        ["Longest call", limit ? (limit % 60 ? limit + " seconds" : limit / 60 + " min") : "Not reported"],
        ["Voicemail detection", onOff(live.voicemail_detection)],
        ["Hang up on phone menus", onOff(live.ivr_hangup)],
        ["Background sound", !live.bg_audio || live.bg_audio === "none" ? "Off" : readable(live.bg_audio)],
        ["Transfer to a person", live.transfer_number || "Not set"],
        ["Time zone", live.timezone || "Not reported"],
        ["Minutes used", live.minutes_used == null ? "Not reported" : String(live.minutes_used)],
        ["Last changed", date(live.updated_at)],
      ]
    : [];
  return (
    <div className="vd-columns">
      <section>
        <div className="vd-tools">
          <h2>{live?.name ?? agent.name}</h2>
          <button onClick={() => refresh((n) => n + 1)}>Refresh</button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!live && !error && <p role="status">Loading agent settings…</p>}
        {live?.description && <p>{live.description}</p>}
        <dl className="vd-facts">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <aside>
        <h3>What the agent says</h3>
        <p className="vd-small">
          {publishing
            ? "Publish a saved workflow to change the greeting, language and script."
            : "You can read the live script here. It can’t be changed from this dashboard yet."}
        </p>
        {live && (
          <>
            <div className="vd-opening">
              <strong>Greeting</strong>
              <p>{live.first_message || "No greeting returned."}</p>
            </div>
            <h3>Live script</h3>
            <pre>{live.prompt || "No script returned."}</pre>
          </>
        )}
      </aside>
    </div>
  );
}
