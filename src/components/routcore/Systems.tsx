"use client";

import { useRef, useState } from "react";
import { Container, SECTION_PAD, SectionHeading } from "./kit/layout";
import { SYSTEMS, SYSTEM_CATEGORIES, SYSTEMS_HEADER } from "./content";
import { useBeat } from "./motion/store";

export function Systems() {
  const ref = useRef<HTMLElement>(null);
  useBeat("systems", ref);
  const [active, select] = useState<string>(SYSTEM_CATEGORIES[0]);
  const [expanded, setExpanded] = useState(false);
  const groups = [...SYSTEM_CATEGORIES, "All"];
  const items = SYSTEMS.filter((x) => active === "All" || x.category === active);
  const visible = expanded ? items : items.slice(0, 6);
  return (
    <section id="systems" ref={ref} className={SECTION_PAD}>
      <Container>
        <SectionHeading title={SYSTEMS_HEADER.title} body={SYSTEMS_HEADER.body} />
        <div className="rc-directory">
          <div role="group" aria-label="Choose a department">
            {groups.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={active === name}
                onClick={() => {
                  select(name);
                  setExpanded(false);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div>
            <p className="sr-only" aria-live="polite">
              Showing {visible.length} systems for {active}
            </p>
            <ul>
              {visible.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <div>
                    {active === "All" && <small>{item.category}</small>}
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            {visible.length < items.length && (
              <button type="button" onClick={() => setExpanded(true)}>
                Show all {items.length} systems
              </button>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
