"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, CircleCheck, Play, RotateCcw, ScanLine } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { scrollToY } from "./motion/MotionProvider";
import { SERVICES } from "./content";
import { DEMOS, type DemoProps } from "./workflows";

function Simulation({ active }: Pick<DemoProps, "active">) {
  const area = SERVICES.areas[active];
  const { title, input, output, events } = DEMOS[active];
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(-1);
  const reduce = useReducedMotion();
  const stages = [
    { label: "Trigger", icon: input, text: area.flow.when },
    { label: "Routcore", icon: ScanLine, text: area.flow.does },
    { label: "Result", icon: output, text: area.flow.result },
  ];
  const complete = step === stages.length;
  const running = step >= 0 && !complete;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep((s) => s + 1), 1450);
    return () => clearTimeout(timer);
  }, [step, running]);

  function run() {
    const box = panel.current?.getBoundingClientRect();
    const mobile = window.innerWidth < 768;
    const top = mobile ? 76 : 96;
    // Bring all three steps into view when the demo starts near the fold.
    if (!reduce && box && box.top > top && box.bottom > window.innerHeight - (mobile ? 80 : 16)) {
      scrollToY(window.scrollY + box.top - top);
    }
    setStep(reduce ? stages.length : 0);
  }

  return (
    <div ref={panel} className="rc-simulation">
      <div className="rc-toolbar">
        <div>
          <p className="rc-mono">Interactive example</p>
          <h3>{title}</h3>
        </div>
        <button onClick={run} disabled={running}>
          {complete ? <RotateCcw size={15} /> : <Play size={13} fill="currentColor" />}
          {running ? "Running…" : complete ? "Replay" : "Run demo"}
        </button>
      </div>
      <ol className="rc-flow">
        {stages.map(({ label, text, icon: Icon }, index) => (
          <li key={label} data-state={step > index ? "done" : step === index ? "current" : "idle"}>
            <div>
              <Icon size={22} />
              <span>{label}</span>
              {step > index && <CircleCheck size={17} />}
            </div>
            <p>{step >= index ? events[index] : text}</p>
          </li>
        ))}
      </ol>
      <div className="rc-log" role="status">
        <span />
        {complete
          ? "Demo complete. " + events[2]
          : running
            ? stages[step].label + " · " + events[step]
            : area.summary}
      </div>
    </div>
  );
}

export function Services({ active, select }: DemoProps) {
  const area = SERVICES.areas[active];
  return (
    <section id="services" className="rc-services scroll-mt-16">
      <div className="rc-wrap">
        <div className="rc-brief">
          <p className="rc-eyebrow">
            <span className="rc-beacon" />
            {SERVICES.eyebrow}
          </p>
          <h2>
            See it <span className="rc-accent">in action.</span>
          </h2>
          <p>Choose a department and run a sample workflow.</p>
        </div>
        <div className="rc-picker" role="group" aria-label="Department">
          {SERVICES.areas.map((a, i) => (
            <button key={a.id} aria-pressed={i === active} onClick={() => select(i)}>
              {a.title.split(" & ")[0]}
            </button>
          ))}
        </div>
        <div className="rc-console">
          <Simulation key={active} active={active} />
        </div>
        <div className="rc-usecases">
          <ul>
            {area.examples.map((example) => (
              <li key={example}>
                <Check size={17} />
                {example}
              </li>
            ))}
          </ul>
          <a href="#contact" className="rc-action">
            {SERVICES.cta}
            <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
    </section>
  );
}
