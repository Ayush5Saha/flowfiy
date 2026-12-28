import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { templates, blank, workflowSchema, scriptFor, instructionLimit, type Workflow } from "@/lib/voice/workflow";
import type { Saved } from "@/lib/voice/library";
import type { Agent } from "@/lib/voice/provider";
import { Publish } from "./Publish";
import { message, request } from "./client";
import { campaigns, type Campaign } from "@/lib/voice/workflow";

function Rehearsal({ w, publishing }: { w: Workflow; publishing: boolean }) {
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState<number>();
  const lines = [w.greeting, ...w.questions];
  return (
    <aside className="vd-preview">
      <h3>Rehearse the call</h3>
      <p className="vd-small">Walk through the script without dialing.</p>
      <div className="vd-paper">
        <span>
          {step === 0
            ? "Opening"
            : step < lines.length
              ? "Question " + step + " of " + w.questions.length
              : outcome === undefined
                ? "Choose a response"
                : "Agent instruction"}
        </span>
        {step < lines.length ? (
          <blockquote>{lines[step] || "Fill in the script to preview this step."}</blockquote>
        ) : outcome === undefined ? (
          w.routes.map((route, i) => (
            <button className="vd-option" key={i} onClick={() => setOutcome(i)}>
              {route.when || "Outcome " + (i + 1)}
            </button>
          ))
        ) : (
          <blockquote>{w.routes[outcome]?.action || "Add an instruction for this outcome."}</blockquote>
        )}
        <div className="vd-row">
          {step > 0 && (
            <button
              onClick={() => {
                setStep(0);
                setOutcome(undefined);
              }}
            >
              Restart
            </button>
          )}
          {step < lines.length && (
            <button className="vd-secondary" onClick={() => setStep(step + 1)}>
              {step === lines.length - 1 ? "Try an outcome" : "Next"}
            </button>
          )}
        </div>
      </div>
      <h3>Script draft</h3>
      <p className="vd-small">
        {publishing
          ? "Save your workflow, then review and publish it to the selected agent. Saving alone keeps your changes private."
          : "Saving keeps this script in Routcore. It doesn’t change what your live agent says. Check the agent before dialing."}
      </p>
      <details>
        <summary>Read the full script</summary>
        <pre>{scriptFor(w)}</pre>
      </details>
    </aside>
  );
}

export function Builder({
  agent,
  publishing,
  published,
  launch,
  onDirty,
  run,
}: {
  agent?: Agent;
  publishing: boolean;
  published: (agent: Agent) => void;
  launch: (w: Workflow) => void;
  onDirty: (v: boolean) => void;
  run: (c: Campaign) => void;
}) {
  const [saved, setSaved] = useState<Saved[]>([]);
  const [w, set] = useState(templates[0]);
  const [active, choose] = useState("0");
  const [dirty, mark] = useState(false);
  const [saving, busy] = useState(false);
  const [error, fail] = useState("");
  const [status, notify] = useState("");
  const current = saved.find((x) => x.id === active);
  useEffect(() => {
    let stale = false;
    request<Saved[]>({ action: "library" })
      .then((items) => {
        if (!stale) setSaved(items);
      })
      .catch((e) => fail(message(e)));
    return () => {
      stale = true;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  function change(value: boolean) {
    mark(value);
    onDirty(value);
  }
  function edit(update: Partial<Workflow>) {
    set({ ...w, ...update });
    change(true);
    notify("");
    fail("");
  }
  function load(next: Workflow, id: string, force = false) {
    if (!force && dirty && !confirm("Discard your unsaved changes?")) return;
    set(next);
    choose(id);
    change(false);
    fail("");
    notify("");
  }
  async function save(copy: boolean) {
    const valid = workflowSchema.safeParse(w);
    if (!valid.success) {
      fail("Fill in the workflow name, greeting, questions and outcomes before saving.");
      return;
    }
    busy(true);
    fail("");
    try {
      const entry = await request<Saved>({
        action: "save",
        workflow: valid.data,
        id: copy ? undefined : current?.id,
      });
      setSaved((list) => [entry, ...list.filter((x) => x.id !== entry.id)]);
      load(entry.workflow, entry.id, true);
      notify("Workflow saved.");
    } catch (e) {
      fail(message(e));
    } finally {
      busy(false);
    }
  }
  function reorder(i: number, j: number) {
    const questions = w.questions.slice();
    [questions[i], questions[j]] = [questions[j], questions[i]];
    edit({ questions });
  }
  const pick = (label: string, value: Workflow, id: string) => (
    <button type="button" key={id} aria-pressed={active === id} onClick={() => load(value, id)}>
      {label}
    </button>
  );
  return (
    <fieldset className="vd-builder" disabled={saving}>
      <aside className="vd-list">
        <button className="vd-primary" onClick={() => load(blank, "new")}>
          <Plus size={17} /> New script
        </button>
        <h3>Live workflows</h3>
        <div>
          {(Object.keys(campaigns) as Campaign[]).map((c) => (
            <button key={c} onClick={() => run(c)}>
              {campaigns[c]} →
            </button>
          ))}
        </div>
        {!!saved.length && (
          <>
            <h3>Saved scripts</h3>
            <div>{saved.map((x) => pick(x.workflow.name, x.workflow, x.id))}</div>
          </>
        )}
        <h3>Script templates</h3>
        <div>{templates.map((x, i) => pick(x.name, x, String(i)))}</div>
      </aside>
      <section className="vd-editor">
        <div className="vd-tools">
          <h2>{current ? "Edit workflow" : active === "new" ? "New workflow" : "Customize template"}</h2>
          {publishing && current && !dirty && agent ? (
            <Publish key={agent.agent_id + current.updated} saved={current} agent={agent}
              published={published} test={() => launch(current.workflow)} />
          ) : (
            <button className="vd-primary" disabled={!!current && !dirty} onClick={() => save(false)}>
              {saving ? "Saving…" : current ? "Save changes" : "Save workflow"}
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <p role="status">{dirty ? "Unsaved changes" : status}</p>
        <div className="vd-pair">
          <label>
            Workflow name
            <input
              maxLength={90}
              placeholder="e.g. Delivery check"
              value={w.name}
              onChange={(e) => edit({ name: e.target.value })}
            />
          </label>
          <label>
            Language
            <select
              value={w.language}
              onChange={(e) => edit({ language: e.target.value as Workflow["language"] })}
            >
              {["English", "Hindi", "Hinglish"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <label htmlFor="agent-instructions">
          Agent instructions
          <span className="vd-instruction-hint" id="instruction-hint">
            Describe the agent’s role, tone, business context and limits. Leave blank to use the default guidance.
          </span>
          <textarea
            id="agent-instructions"
            aria-describedby="instruction-hint"
            rows={5}
            maxLength={instructionLimit}
            value={w.instructions ?? ""}
            placeholder="Speak like a helpful receptionist. Ask one question at a time. Only confirm available slots."
            onChange={(e) => edit({ instructions: e.target.value })}
          />
        </label>
        <label>
          Opening line
          <textarea
            rows={3}
            maxLength={500}
            value={w.greeting}
            placeholder="Introduce your AI assistant and ask permission to continue."
            onChange={(e) => edit({ greeting: e.target.value })}
          />
        </label>
        <h3>Questions</h3>
        {w.questions.map((question, i) => (
          <div key={i} className="vd-question">
            <span>{i + 1}</span>
            <textarea
              rows={2}
              aria-label={"Question " + (i + 1)}
              placeholder="What will the agent ask?"
              maxLength={400}
              value={question}
              onChange={(e) => edit({ questions: w.questions.map((q, k) => (i === k ? e.target.value : q)) })}
            />
            <div>
              <button
                disabled={!i}
                aria-label={"Move question " + (i + 1) + " up"}
                onClick={() => reorder(i, i - 1)}
              >
                <ArrowUp size={15} />
              </button>
              <button
                disabled={i === w.questions.length - 1}
                aria-label={"Move question " + (i + 1) + " down"}
                onClick={() => reorder(i, i + 1)}
              >
                <ArrowDown size={15} />
              </button>
              <button
                disabled={w.questions.length === 1}
                aria-label={"Remove question " + (i + 1)}
                onClick={() => edit({ questions: w.questions.filter((_, k) => k !== i) })}
              >
                <X size={15} />
              </button>
            </div>
          </div>
        ))}
        {w.questions.length < 8 && (
          <button onClick={() => edit({ questions: [...w.questions, ""] })}>
            <Plus size={16} />
            Add question
          </button>
        )}
        <h3>Outcomes</h3>
        {w.routes.map((route, i) => (
          <div key={i} className="vd-branch">
            <label>
              If
              <input
                maxLength={120}
                value={route.when}
                placeholder="the customer needs more time"
                onChange={(e) =>
                  edit({ routes: w.routes.map((r, k) => (k === i ? { ...r, when: e.target.value } : r)) })
                }
              />
            </label>
            <label>
              Then
              <textarea
                rows={2}
                maxLength={400}
                value={route.action}
                placeholder="Ask when to call back."
                onChange={(e) =>
                  edit({ routes: w.routes.map((r, k) => (k === i ? { ...r, action: e.target.value } : r)) })
                }
              />
            </label>
            <button
              disabled={w.routes.length === 1}
              aria-label={"Remove outcome " + (i + 1)}
              onClick={() => edit({ routes: w.routes.filter((_, k) => k !== i) })}
            >
              <X size={16} />
            </button>
          </div>
        ))}
        {w.routes.length < 6 && (
          <button onClick={() => edit({ routes: [...w.routes, { when: "", action: "" }] })}>
            <Plus size={16} />
            Add outcome
          </button>
        )}
        <div className="vd-row vd-end">
          <button className="vd-primary" onClick={() => save(false)}>
            {current ? "Save changes" : "Save workflow"}
          </button>
          {current && (
            <>
              <button disabled={dirty} onClick={() => launch(w)}>
                Check live agent
              </button>
              <button onClick={() => save(true)}>Save copy</button>
              <button
                onClick={async () => {
                  if (!confirm("Delete this saved workflow?")) return;
                  busy(true);
                  try {
                    await request({ action: "remove", id: current.id });
                    setSaved((list) => list.filter((x) => x.id !== current.id));
                    load(templates[0], "0", true);
                  } catch (e) {
                    fail(message(e));
                  } finally {
                    busy(false);
                  }
                }}
              >
                Delete
              </button>
            </>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {status && <p>{status}</p>}
      </section>
      <Rehearsal w={w} publishing={publishing} key={active + "-" + w.questions.length + "-" + w.routes.length} />
    </fieldset>
  );
}
