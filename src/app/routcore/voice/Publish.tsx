import { useRef, useState } from "react";
import type { Agent } from "@/lib/voice/provider";
import type { Publication } from "@/lib/voice/publish";
import type { Saved } from "@/lib/voice/library";
import { matchesWorkflow, scriptFor } from "@/lib/voice/workflow";
import { message, request } from "./client";

export function Publish({
  saved,
  agent,
  published,
  test,
}: {
  saved: Saved;
  agent: Agent;
  published: (agent: Agent) => void;
  test: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<Agent>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [done, finish] = useState(false);
  const { workflow } = saved;
  const live = target?.state === "live" && !!target.live_version_id && matchesWorkflow(target, workflow);

  async function review() {
    dialog.current?.showModal();
    setTarget(undefined);
    fail("");
    wait(true);
    try {
      const current = await request<Agent>({ action: "agent", agent: agent.agent_id });
      if (current.agent_id !== agent.agent_id || !current.updated_at || !["live", "draft"].includes(current.state))
        throw new Error("This agent is unavailable for publishing. Refresh or choose another agent.");
      setTarget(current);
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }

  async function publish() {
    if (!target?.updated_at || busy) return;
    wait(true);
    fail("");
    try {
      const result = await request<Publication>({
        action: "publish",
        agent: target.agent_id,
        agentUpdated: target.updated_at,
        version: target.live_version_id ?? null,
        confirmed: true,
        id: saved.id,
        savedAt: saved.updated,
      });
      setTarget(result.agent);
      finish(result.changed);
      published(result.agent);
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }

  return (
    <>
      <button
        className="vd-primary"
        type="button"
        onClick={() => {
          finish(false);
          void review();
        }}
      >
        Review &amp; publish
      </button>
      <dialog
        className="vd-publish"
        ref={dialog}
        aria-labelledby="publication-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2 id="publication-title">
          {live ? (done ? "Workflow published" : "Already live") : "Review before publishing"}
        </h2>
        <p>
          <strong>{workflow.name}</strong> → {target?.name ?? agent.name}
        </p>
        {busy && (
          <p role="status">{target ? "Publishing and verifying the live version…" : "Checking the agent…"}</p>
        )}
        {target &&
          (live ? (
            <p role="status">The live greeting, language and script match this workflow. No calls were placed.</p>
          ) : (
            <>
              <p>
                This replaces the agent’s script, purpose, greeting and language for future calls. Its voice, phone
                number and routing stay the same. No calls will start.
              </p>
              <div className="vd-opening">
                <strong>New greeting · {workflow.language}</strong>
                <p>{workflow.greeting}</p>
              </div>
              <details>
                <summary>Review new instructions</summary>
                <pre>{scriptFor(workflow)}</pre>
              </details>
              <details>
                <summary>Current agent script · {target.language}</summary>
                <pre>
                  {target.first_message}
                  {"\n\n"}
                  {target.prompt}
                </pre>
              </details>
            </>
          ))}
        {error && <p role="alert">{error}</p>}
        <div className="vd-row vd-end">
          <button disabled={busy} onClick={() => dialog.current?.close()}>
            {live || error ? "Close" : "Cancel"}
          </button>
          {error ? (
            <button className="vd-secondary" onClick={review}>
              Refresh agent
            </button>
          ) : live ? (
            target.call_direction !== "inbound" && (
              <button className="vd-primary" onClick={test}>
                Set up a test call
              </button>
            )
          ) : (
            target && (
              <button className="vd-primary" disabled={busy} onClick={publish}>
                Publish to {target.name}
              </button>
            )
          )}
        </div>
      </dialog>
    </>
  );
}
