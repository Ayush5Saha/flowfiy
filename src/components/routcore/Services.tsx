"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Check } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading } from "./kit/layout";
import { Panel } from "./kit/surface";
import { Button } from "./kit/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./kit/tabs";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./kit/accordion";
import { cn } from "./kit/cn";
import { FLOW_LABELS, SERVICES } from "./content";
import { setLane, useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

type Area = (typeof SERVICES.areas)[number];

const EASE = [0.16, 1, 0.3, 1] as const;

function FlowStep({ label, text, highlight = false }: { label: string; text: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-rc-control border p-4", highlight ? "border-transparent bg-rc-blue-soft" : "border-rc-line bg-white")}>
      <p
        className={cn(
          "text-[12px] font-semibold uppercase tracking-[0.1em]",
          highlight ? "text-rc-blue-deep" : "text-rc-muted",
        )}
      >
        {label}
      </p>
      <p className="mt-2 text-[15px] leading-snug text-rc-ink">{text}</p>
    </div>
  );
}

function FlowJoin() {
  return (
    <div className="flex items-center justify-center text-rc-muted" aria-hidden="true">
      <ArrowRight className="hidden size-[18px] md:block" strokeWidth={1.75} />
      <ArrowDown className="size-[18px] md:hidden" strokeWidth={1.75} />
    </div>
  );
}

/** The summary, the when / Routcore / result flow, the examples and the CTA for one area. */
function AreaDetail({ area }: { area: Area }) {
  return (
    <>
      <p className="text-pretty text-[16px] leading-[1.65] text-rc-body sm:text-[18px]">{area.summary}</p>

      <div className="mt-8 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch md:gap-3">
        <FlowStep label={FLOW_LABELS.when} text={area.flow.when} />
        <FlowJoin />
        <FlowStep label={FLOW_LABELS.does} text={area.flow.does} highlight />
        <FlowJoin />
        <FlowStep label={FLOW_LABELS.result} text={area.flow.result} />
      </div>

      <ul className="mt-8 grid gap-x-8 gap-y-3 text-[15px] text-rc-body md:grid-cols-2">
        {area.examples.map((example) => (
          <li key={example} className="flex items-start gap-3">
            <Check aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-5 shrink-0 text-rc-blue-deep" />
            <span>{example}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <Button asChild variant="secondary" size="sm">
          <a href="#contact">
            {SERVICES.cta}
            <ArrowRight aria-hidden="true" strokeWidth={1.75} />
          </a>
        </Button>
      </div>
    </>
  );
}

export function Services() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(0);
  useBeat("services", ref);
  useReveal(ref);

  // The 3D route lights the lane of whichever area is open.
  useEffect(() => {
    setLane(active);
  }, [active]);
  useEffect(() => () => setLane(null), []);

  const areas = SERVICES.areas;
  const shown = areas[active ?? 0];

  return (
    <section id="services" ref={ref} data-rc-open className={cn(SECTION_PAD)}>
      <Container>
        <div className="grid lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-7">
            <SectionHeading title={SERVICES.title} body={SERVICES.body} />
          </div>
        </div>

        {/* lg and up: vertical tabs */}
        <div data-reveal className="mt-14 hidden lg:mt-[56px] lg:block">
          <Tabs
            orientation="vertical"
            value={areas[active ?? 0].id}
            onValueChange={(id) => setActive(areas.findIndex((a) => a.id === id))}
            className="grid grid-cols-12 items-start gap-6"
          >
            <Panel className="col-span-4 p-2">
              <TabsList aria-label={SERVICES.eyebrow} className="flex w-full flex-col flex-nowrap items-stretch gap-1">
                {areas.map((area) => (
                  <TabsTrigger
                    key={area.id}
                    value={area.id}
                    className="relative h-auto min-h-14 w-full justify-start gap-4 whitespace-normal rounded-rc-control px-4 py-3 text-left text-[16px] text-rc-body hover:bg-white/60 hover:text-rc-ink data-[state=active]:bg-white data-[state=active]:text-rc-ink data-[state=active]:shadow-rc-card"
                  >
                    <span>{area.title}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Panel>

            <Panel className="col-span-8 p-8 lg:p-10">
              <TabsContent value={areas[active ?? 0].id} className="rounded-rc-control">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={shown.id}
                    initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.26, ease: EASE } }}
                    exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE } }}
                  >
                    <h3 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-rc-ink">
                      {shown.title}
                    </h3>
                    <div className="mt-3">
                      <AreaDetail area={shown} />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </TabsContent>
            </Panel>
          </Tabs>
        </div>

        {/* below lg: accordion */}
        <div data-reveal className="mt-12 lg:hidden">
          <Panel className="px-5 sm:px-8">
            <Accordion
              type="single"
              collapsible
              value={active === null ? "" : areas[active].id}
              onValueChange={(id) => setActive(id ? areas.findIndex((a) => a.id === id) : null)}
            >
              {areas.map((area) => (
                <AccordionItem key={area.id} value={area.id} className="last:border-b-0">
                  <AccordionTrigger className="gap-4 text-[17px] font-semibold">
                    <span>{area.title}</span>
                  </AccordionTrigger>
                  <AccordionContent className="pr-0 pt-1">
                    <AreaDetail area={area} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Panel>
        </div>
      </Container>
    </section>
  );
}
