"use client";

import { useRef } from "react";
import { Container } from "./kit/layout";
import { TRUST } from "./content";
import { useBeat } from "./motion/store";

/** The quiet band right under the hero: what Routcore automates, and what it plugs into. */
export function TrustStrip() {
  const ref = useRef<HTMLElement>(null);
  useBeat("trust", ref);

  return (
    <section
      id="trust"
      ref={ref}
      data-rc-open
      className="relative scroll-mt-16 border-y border-rc-line bg-white py-6 supports-[backdrop-filter]:bg-white/70 supports-[backdrop-filter]:backdrop-blur-md"
    >
      <Container className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
          <p className="shrink-0 text-[14px] text-rc-muted sm:w-40">{TRUST.functionsLabel}</p>
          {/* Each item owns a leading dot; the list is pulled left inside a clipping wrapper, so a dot that lands at the start of a line is clipped and never shows. */}
          <div className="overflow-hidden">
            <ul className="-ml-6 flex flex-wrap text-[14.5px] font-medium text-rc-ink-2">
              {TRUST.functions.map((fn) => (
                <li
                  key={fn}
                  className="relative whitespace-nowrap pl-6 before:absolute before:left-[10px] before:top-1/2 before:size-[3px] before:-translate-y-1/2 before:rounded-full before:bg-rc-muted"
                >
                  {fn}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <p className="shrink-0 text-[14px] text-rc-muted sm:w-40">{TRUST.toolsLabel}</p>
          <ul className="flex flex-wrap gap-1.5">
            {TRUST.tools.map((tool) => (
              <li
                key={tool}
                className="whitespace-nowrap rounded-full border border-rc-line px-2.5 py-1 text-[13px] leading-snug text-rc-body"
              >
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
