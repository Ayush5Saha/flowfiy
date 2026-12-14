"use client";

import { useRef } from "react";
import { Container, SECTION_PAD, SectionHeading } from "./kit/layout";
import { Card } from "./kit/surface";
import { cn } from "./kit/cn";
import { PROBLEM } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

/** Open section: heading on the left, the six rows in one card on the right. The 3D piles work cards under the heading. */
export function Problem() {
  const ref = useRef<HTMLElement>(null);
  useBeat("problem", ref);
  useReveal(ref);

  return (
    <section id="problem" ref={ref} data-rc-open className={cn(SECTION_PAD)}>
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <SectionHeading title={PROBLEM.title} body={PROBLEM.body} />
        </div>

        <Card className="lg:col-span-6 lg:col-start-7">
          <ul className="divide-y divide-rc-line px-6 sm:px-8">
            {PROBLEM.rows.map((row) => (
              <li
                key={row.title}
                data-reveal
                className="py-5 sm:py-6"
              >
                <div>
                  <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.01em] text-rc-ink">
                    {row.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-[1.6] text-rc-body sm:text-[16px]">{row.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </Container>
    </section>
  );
}
