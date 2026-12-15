"use client";

import { useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading, TYPE } from "./kit/layout";
import { Card } from "./kit/surface";
import { cn } from "./kit/cn";
import { COMMITMENTS, CONTACT } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

export function Commitments() {
  const ref = useRef<HTMLElement>(null);
  useBeat("commitments", ref);
  useReveal(ref);

  return (
    <section id="commitments" ref={ref} data-rc-open className={SECTION_PAD}>
      <Container>
        <div className="lg:grid lg:grid-cols-12">
          <SectionHeading
            className="lg:col-span-8 lg:max-w-none"
            title={COMMITMENTS.title}
          />
        </div>

        <div className="mt-12 grid gap-4 md:mt-14 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-4 lg:col-span-7 lg:gap-6">
          <div data-reveal>
            <Card className="h-full p-6 sm:p-8 lg:p-10">
              <h3 className={cn(TYPE.h3, "text-[22px]")}>{COMMITMENTS.needs.title}</h3>
              <ol className="mt-6 space-y-5 lg:mt-8 lg:space-y-6">
                {COMMITMENTS.needs.items.map((item, i) => (
                  <li key={item} className="flex items-start gap-4">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rc-blue-soft text-[13px] font-semibold tabular-nums text-rc-blue-ink">
                      {i + 1}
                    </span>
                    <span className={cn(TYPE.lead, "text-rc-ink")}>{item}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div data-reveal className="flex-1">
            <Card className="h-full p-6 sm:p-8 lg:p-10">
              <h3 className={cn(TYPE.h3, "text-[22px]")}>{COMMITMENTS.foundersTitle}</h3>
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 sm:gap-8">
                {CONTACT.founders.map((founder) => (
                  <li key={founder.name} className="flex items-center gap-4">
                    <span
                      aria-hidden="true"
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-rc-ink text-[16px] font-semibold tracking-[0.02em] text-white"
                    >
                      {founder.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[17px] font-semibold tracking-[-0.01em] text-rc-ink">{founder.name}</p>
                      <p className={TYPE.caption}>{founder.role}</p>
                      <a
                        href={"tel:" + founder.phoneHref}
                        className="-mb-2 mt-0.5 inline-flex min-h-11 items-center rounded-rc-control text-[16px] font-medium tabular-nums text-rc-blue-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2"
                      >
                        {founder.phone}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-5 lg:gap-6">
          <div data-reveal data-reveal-delay="1">
            <Card className="h-full p-6 sm:p-8">
              <h3 className={cn(TYPE.h3, "text-[22px]")}>{COMMITMENTS.promise.title}</h3>
              <div className="mt-4 space-y-4">
                {COMMITMENTS.promise.paragraphs.map((paragraph) => (
                  <p key={paragraph} className={TYPE.body}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </Card>
          </div>

          <div data-reveal data-reveal-delay="2" className="flex-1">
            <Card className="h-full p-6 sm:p-8">
              <span className="grid h-11 w-11 place-items-center rounded-rc-control bg-rc-blue-soft">
                <ShieldCheck aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 text-rc-blue-deep" />
              </span>
              <h3 className={cn(TYPE.h3, "mt-5 text-[22px]")}>{COMMITMENTS.data.title}</h3>
              <p className={cn(TYPE.body, "mt-3")}>{COMMITMENTS.data.body}</p>
            </Card>
          </div>
          </div>

        </div>
      </Container>
    </section>
  );
}
