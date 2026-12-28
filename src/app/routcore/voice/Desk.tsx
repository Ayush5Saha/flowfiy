"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LogOut, RefreshCw } from "lucide-react";
import { RoutcoreLogo } from "@/components/routcore/RoutcoreLogo";
import type { Agent } from "@/lib/voice/provider";
import type { Workflow, Campaign } from "@/lib/voice/workflow";
import { request, message } from "./client";
import { Builder } from "./Builder";
import { Calling } from "./Calling";
import { HistoryView } from "./History";
import { AgentView } from "./AgentView";

export function SignIn() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="vd-gate">
      <div className="vd-login">
        <RoutcoreLogo href="/routcore" />
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const res = await fetch("/routcore/voice/session", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
              });
              if (!res.ok) throw new Error((await res.json()).error || "Sign in failed.");
              window.location.reload();
            } catch (e) {
              setError(message(e));
              setBusy(false);
            }
          }}
        >
          <h1>Voice workspace</h1>
          <p>Sign in to manage your agents and calls.</p>
          <label>
            Admin email
            <input name="email" required type="email" autoComplete="username" />
          </label>
          <label>
            Password
            <input name="password" type="password" required autoComplete="current-password" />
          </label>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className="vd-primary">
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight size={17} />
          </button>
        </form>
        <a href="/routcore#voice-agent">Back to sample calls</a>
      </div>
      <div className="vd-print" aria-hidden="true">
        <svg viewBox="0 0 600 700" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 126 }, (_, i) => (
            <path
              key={i}
              d={`M -20 ${120 + i * 3} C 200 ${600 - i * 4}, 320 ${-240 + i * 8}, 620 ${580 - i * 3}`}
              stroke="currentColor"
              strokeWidth=".85"
              fill="none"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

type View = "Workflows" | "Make calls" | "Call history" | "Agent";
const views: View[] = ["Workflows", "Make calls", "Call history", "Agent"];
export function Desk() {
  const [view, setView] = useState<View>("Workflows");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, select] = useState("");
  const [minutes, setMinutes] = useState<number | null>(null);
  const [workflow, setWorkflow] = useState<Workflow>();
  const [campaign, setCampaign] = useState<Campaign>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const agent = agents.find((a) => a.agent_id === selected);
  function refresh() {
    setBusy(true);
    setError("");
    request<{ agents: Agent[]; minutes: number | null; publishing: boolean }>({ action: "overview" })
      .then((data) => {
        setAgents(data.agents);
        setMinutes(data.minutes);
        setPublishing(data.publishing);
        select((old) => (data.agents.some((a) => a.agent_id === old) ? old : (data.agents[0]?.agent_id ?? "")));
      })
      .catch((e) => setError(message(e)))
      .finally(() => setBusy(false));
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    function back(e: PageTransitionEvent) {
      if (e.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  function navigate(next: View, flow?: Workflow, plan?: Campaign) {
    if (next === view) return;
    if (editing && !confirm("Discard unsaved workflow edits?")) return;
    setEditing(false);
    setWorkflow(flow);
    setCampaign(plan);
    setView(next);
  }
  return (
    <>
      <header className="vd-header">
        <RoutcoreLogo href="/routcore" />
        <nav aria-label="Voice workspace">
          {views.map((v) => (
            <button key={v} aria-current={view === v ? "page" : undefined} onClick={() => navigate(v)}>
              {v}
            </button>
          ))}
        </nav>
        <button
          onClick={async () => {
            if (editing && !confirm("Sign out and discard unsaved edits?")) return;
            try {
              const res = await fetch("/routcore/voice/session", {
                method: "DELETE",
                headers: { "content-type": "application/json" },
              });
              if (res.ok) window.location.replace("/routcore/voice");
              else setError("Could not sign out. Try again.");
            } catch {
              setError("Could not sign out. Check your connection.");
            }
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </header>
      <div className="vd-shell">
        <div className="vd-bar">
          <h1>{view}</h1>
          <div className="vd-row">
            <label className="vd-agent">
              Agent
              <select
                aria-label="Active agent"
                value={selected}
                onChange={(e) => select(e.target.value)}
                disabled={busy || !agents.length}
              >
                {!agents.length && <option>{busy ? "Connecting…" : "No agents"}</option>}
                {agents.map((a) => (
                  <option key={a.agent_id} value={a.agent_id}>
                    {a.name} · {a.state}
                  </option>
                ))}
              </select>
            </label>
            <button aria-label="Refresh agents" onClick={refresh} disabled={busy}>
              <RefreshCw size={17} />
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {view === "Workflows" ? (
          <Builder
            agent={agent}
            publishing={publishing}
            published={(a) => setAgents((list) => list.map((item) => item.agent_id === a.agent_id ? { ...item, ...a } : item))}
            onDirty={setEditing}
            launch={(w) => navigate("Make calls", w)}
            run={(plan) => navigate("Make calls", undefined, plan)}
          />
        ) : !agent ? (
          <p>{busy ? "Loading your agents…" : "Select a connected agent to continue."}</p>
        ) : view === "Make calls" ? (
          <Calling
            key={agent.agent_id}
            agent={agent}
            publishing={publishing}
            minutes={minutes}
            setMinutes={setMinutes}
            workflow={workflow}
            campaign={campaign}
            history={() => navigate("Call history")}
          />
        ) : view === "Call history" ? (
          <HistoryView key={agent.agent_id} agent={agent} />
        ) : (
          <AgentView key={agent.agent_id} agent={agent} publishing={publishing} />
        )}
      </div>
    </>
  );
}
