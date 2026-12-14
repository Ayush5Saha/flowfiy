"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Container, SECTION_PAD, SectionHeading } from "./kit/layout";
import { Card, Panel } from "./kit/surface";
import { cn } from "./kit/cn";
import { Button } from "./kit/button";
import { SYSTEMS, SYSTEMS_HEADER, SYSTEM_CATEGORIES } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

/** Cards shown on phones before "Show all" when the filter is "All". */
const MOBILE_PREVIEW = 6;

/** UI label for the first filter chip (not in content.ts). */
const ALL_LABEL = "All";

const chip =
  "inline-flex min-h-11 shrink-0 snap-start items-center justify-center whitespace-nowrap rounded-full border px-5 lg:px-4 text-[14px] font-medium tracking-[-0.005em] transition-colors duration-200 ease-rc-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2";

export function Systems() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string>(ALL_LABEL);
  // Phones: "All" opens with the first few cards, so 21 stacked cards don't become a 5,000px wall.
  const [expanded, setExpanded] = useState(false);
  const collapsed = active === ALL_LABEL && !expanded;
  const reduce = useReducedMotion();

  useBeat("systems", ref);
  useReveal(ref);

  const items = active === ALL_LABEL ? SYSTEMS : SYSTEMS.filter((s) => s.category === active);
  const filters = [ALL_LABEL, ...SYSTEM_CATEGORIES];

  return (
    <section id="systems" ref={ref} className={cn(SECTION_PAD)}>
      <Container>
        <Panel className="p-6 sm:p-10 lg:p-14">
          <SectionHeading
            title={SYSTEMS_HEADER.title}
            body={SYSTEMS_HEADER.body}
          />

          <div className="-mx-6 mt-10 sm:-mx-10 md:mx-0 lg:mt-12">
            <div
              role="group"
              aria-label={SYSTEMS_HEADER.eyebrow}
              className="flex snap-x gap-2 overflow-x-auto px-6 py-1 [scrollbar-width:none] sm:px-10 md:flex-wrap md:overflow-visible md:px-0 lg:grid lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
            >
              {filters.map((label) => {
                const on = label === active;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActive(label)}
                    className={cn(
                      chip,
                      on
                        ? "border-rc-ink bg-rc-ink text-white"
                        : "border-rc-line bg-white text-rc-ink-2 hover:border-rc-ink/25",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="sr-only" aria-live="polite">
            {`Showing ${items.length} of ${SYSTEMS.length} systems`}
          </p>

          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false} mode={reduce ? "sync" : "popLayout"}>
              {items.map((system, i) => (
                <motion.li
                  key={system.title}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className={cn("flex", collapsed && i >= MOBILE_PREVIEW && "max-md:hidden")}
                >
                  <Card interactive className="flex w-full flex-col items-start p-6">
                    <span className="rounded-full bg-rc-blue-soft px-3 py-1 text-[12px] font-medium leading-none text-rc-blue-ink">
                      {system.category}
                    </span>
                    <h3 className="mt-4 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-rc-ink">
                      {system.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-rc-body">{system.body}</p>
                  </Card>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {collapsed ? (
            <div className="mt-6 flex justify-center md:hidden">
              <Button variant="secondary" onClick={() => setExpanded(true)}>
                {`Show all ${SYSTEMS.length} systems`}
              </Button>
            </div>
          ) : null}
        </Panel>
      </Container>
    </section>
  );
}
