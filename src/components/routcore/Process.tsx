"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Container, SECTION_PAD, SectionHeading, TYPE } from "./kit/layout";
import { GlassEngine } from "./GlassEngine";
import { Card } from "./kit/surface";
import { Button } from "./kit/button";
import { cn } from "./kit/cn";
import { CONSULTATION, PROCESS } from "./content";
import { setStep, useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";
import { scrollToY, useQuality } from "./motion/MotionProvider";

const STEPS = PROCESS.steps;
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2";

/** Pin the animated process only when all its steps fit above the fold. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (min-height: 790px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** The four steps as cards: the server render, the static tier, phones, tablets and reduced motion. */
function StepList() {
  return (
    <ol className="mt-14 grid gap-4 md:grid-cols-2 md:gap-5">
      {STEPS.map((step) => (
        <li key={step.n} data-reveal>
          <Card className="h-full p-6 sm:p-8">
            <span className="grid h-10 min-w-10 place-items-center self-start rounded-full bg-rc-blue-soft px-2 text-[14px] font-semibold tabular-nums text-rc-blue-ink w-fit">
              {step.n}
            </span>
            <h3 className={cn(TYPE.h3, "mt-5 text-[22px]")}>{step.title}</h3>
            <p className={cn(TYPE.body, "mt-2")}>{step.body}</p>
          </Card>
        </li>
      ))}
    </ol>
  );
}

/** One document row in the plan preview. */
function PlanDocument() {
  const plan = CONSULTATION.plan;
  return (
    <Card className="p-6 sm:p-8">
      <p className="text-[13px] font-medium text-rc-muted">{plan.label}</p>
      <p className="mt-1.5 text-[20px] font-semibold tracking-[-0.015em] text-rc-ink">{plan.preparedFor}</p>
      <ol className="mt-6 border-t border-rc-line">
        {plan.sections.map((section, i) => (
          <li key={section} className="flex items-baseline gap-4 border-b border-rc-line py-4">
            <span className="w-6 shrink-0 text-[13px] font-semibold tabular-nums text-rc-muted">{i + 1}</span>
            <span className="text-[16px] font-medium leading-snug text-rc-ink">{section}</span>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-[13px] leading-snug text-rc-muted">{plan.footnote}</p>
    </Card>
  );
}

function ConsultationCard({ className }: { className?: string }) {
  return (
    <div data-reveal className={className}>
      <div className="rounded-rc-panel bg-rc-ink p-5 sm:p-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-12 lg:p-14">
        <div className="lg:col-span-6">
          <h3 className="text-balance text-[36px] font-[620] leading-[1.06] tracking-[-0.035em] text-white lg:text-[44px]">
            {CONSULTATION.title}
          </h3>
          <p className="mt-5 max-w-[520px] text-[16px] leading-[1.65] text-white/75 sm:text-[18px]">
            {CONSULTATION.body}
          </p>
          <Button asChild className="mt-8 max-sm:px-3 max-sm:text-[13px]">
            <a href={CONSULTATION.cta.href}>
              {CONSULTATION.cta.label}
              <ArrowRight aria-hidden="true" />
            </a>
          </Button>
        </div>
        <div className="mt-10 lg:col-span-6 lg:col-start-7 lg:mt-0">
          <PlanDocument />
        </div>
      </div>
    </div>
  );
}

export function Process() {
  const ref = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const quality = useQuality();
  const reduced = useReducedMotion();
  const wide = useWide();
  const [active, setActive] = useState(0);

  const track = quality !== "static" && wide && !reduced;

  useBeat("process", ref);
  useReveal(ref);

  useEffect(() => {
    setStep(0);
  }, []);

  // Process walkthrough: scroll through the sticky track picks the step and grows the rail's line.
  useGSAP(
    () => {
      if (!track || !trackRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        let last = 0;
        setActive(0);
        setStep(0);
        const start = "top 64px";
        const end = "bottom bottom";
        if (fillRef.current) {
          gsap.fromTo(
            fillRef.current,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              transformOrigin: "top",
              scrollTrigger: { trigger: trackRef.current, start, end, scrub: true, invalidateOnRefresh: true },
            },
          );
        }
        ScrollTrigger.create({
          trigger: trackRef.current,
          start,
          end,
          onUpdate: (self) => {
            const next = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
            if (next !== last) {
              last = next;
              setActive(next);
              setStep(next);
            }
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [track], scope: ref },
  );

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + ((i + 0.5) / STEPS.length) * (el.offsetHeight - window.innerHeight));
  };

  const heading = <SectionHeading title={PROCESS.title} />;
  const current = STEPS[active];

  return (
    <section
      id="process"
      ref={ref}
      data-rc-open
      className={cn(track ? "relative scroll-mt-16" : SECTION_PAD)}
    >
      {track ? (
        <>
          <div ref={trackRef} className="relative" style={{ height: `calc(100svh + ${STEPS.length} * 40svh)` }}>
            <div className="sticky top-16 h-[calc(100svh-4rem)]">
              <Container className="grid h-full grid-cols-12 content-center gap-x-6">
                <div className="col-span-5">
                  {heading}

                  <ol className="relative mt-8" aria-label={PROCESS.eyebrow}>
                    <span
                      aria-hidden="true"
                      className="absolute bottom-6 left-[19px] top-6 w-px bg-rc-line"
                    >
                      <span
                        ref={fillRef}
                        data-gsap
                        className="absolute inset-0 origin-top bg-rc-blue-deep"
                        style={{ transform: "scaleY(0)" }}
                      />
                    </span>
                    {STEPS.map((step, i) => {
                      const isActive = i === active;
                      const done = i < active;
                      return (
                        <li key={step.n}>
                          <button
                            type="button"
                            onClick={() => goTo(i)}
                            aria-current={isActive ? "step" : undefined}
                            className={cn(
                              "relative flex min-h-11 w-full items-center gap-4 rounded-rc-control py-1 text-left",
                              FOCUS,
                            )}
                          >
                            <span
                              className={cn(
                                "relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold tabular-nums transition-colors duration-300 ease-rc-out",
                                isActive && "bg-rc-blue-deep text-white",
                                done && "bg-rc-ink text-white",
                                !isActive && !done && "bg-white text-rc-muted ring-1 ring-inset ring-rc-line",
                              )}
                            >
                              {step.n}
                            </span>
                            <span
                              className={cn(
                                "text-[16px] font-medium tracking-[-0.01em] transition-colors duration-300",
                                isActive ? "text-rc-ink" : done ? "text-rc-body" : "text-rc-muted",
                              )}
                            >
                              {step.title}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>

                  <div aria-hidden="true" className="mt-8 min-h-[200px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={current.n}
                        initial={{ opacity: 0, y: reduced ? 0 : 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <p className="text-[60px] font-[620] leading-none tracking-[-0.04em] text-rc-blue tabular-nums">
                          {current.n}
                        </p>
                        <h3 className="mt-3 text-[28px] font-[620] leading-tight tracking-[-0.025em] text-rc-ink">
                          {current.title}
                        </h3>
                        <p className={cn(TYPE.lead, "mt-3 max-w-[460px]")}>{current.body}</p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <ol className="sr-only">
                    {STEPS.map((step) => (
                      <li key={step.n}>
                        <h3>{step.title}</h3>
                        <p>{step.body}</p>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="rc-process-engine" data-step={active}>
                  <GlassEngine />
                </div>
              </Container>
            </div>
          </div>
          <Container className="pb-24 pt-16 md:pb-32">
            <ConsultationCard />
          </Container>
        </>
      ) : (
        <Container>
          {heading}
          <StepList />
          <ConsultationCard className="mt-16 md:mt-20" />
        </Container>
      )}
    </section>
  );
}
