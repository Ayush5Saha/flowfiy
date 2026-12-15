"use client";

import { useRef } from "react";
import { Check, UserRound, UsersRound, Workflow } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading, TYPE } from "./kit/layout";
import { Card } from "./kit/surface";
import { cn } from "./kit/cn";
import { SCOPING } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

const icon = { strokeWidth: 1.75, "aria-hidden": true } as const;

export function Scoping() {
  const ref = useRef<HTMLElement>(null);

  useBeat("scoping", ref);
  useReveal(ref);

  return (
    <section id="scoping" ref={ref} data-rc-open className={cn(SECTION_PAD)}>
      <Container>
        <div className="grid lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading title={SCOPING.title} body={SCOPING.body} />
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:mt-14 lg:grid-cols-12 lg:gap-x-6">
          <Card data-reveal className="p-7 lg:col-span-5 lg:col-start-1">
            <span className="grid size-10 place-items-center rounded-rc-control bg-rc-blue-soft">
              <Workflow {...icon} className="size-5 text-rc-blue-deep" />
            </span>
            <h3 className={cn(TYPE.h3, "mt-5")}>{SCOPING.automate.title}</h3>
            <ul className="mt-5 space-y-3.5">
              {SCOPING.automate.points.map((point) => (
                <li key={point} className="flex items-start gap-3 text-[16px] leading-[1.5] text-rc-body">
                  <Check {...icon} className="mt-[3px] size-[18px] shrink-0 text-rc-blue-deep" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card data-reveal data-reveal-delay="1" className="p-7 lg:col-span-5 lg:col-start-8">
            <span className="grid size-10 place-items-center rounded-rc-control bg-rc-bg">
              <UsersRound {...icon} className="size-5 text-rc-ink-2" />
            </span>
            <h3 className={cn(TYPE.h3, "mt-5")}>{SCOPING.keep.title}</h3>
            <ul className="mt-5 space-y-3.5">
              {SCOPING.keep.points.map((point) => (
                <li key={point} className="flex items-start gap-3 text-[16px] leading-[1.5] text-rc-body">
                  <UserRound {...icon} className="mt-[3px] size-[18px] shrink-0 text-rc-ink-2" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Container>
    </section>
  );
}
