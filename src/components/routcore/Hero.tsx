"use client";

import { useRef } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { voyage } from "./motion/voyage";
import { GlassEngine } from "./GlassEngine";
import { HERO, SERVICES } from "./content";
import { useQuality } from "./motion/MotionProvider";
import { DEMOS, type DemoProps } from "./workflows";

export function Hero({ active, select }: DemoProps) {
  const ref = useRef<HTMLElement>(null);
  const quality = useQuality();
  const { input: Input, output: Output, title } = DEMOS[active];

  useGSAP(
    () => {
      if (quality === "static") return;
      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: "(min-width: 768px)",
          phone: "(max-width: 767px)",
          animate: "(prefers-reduced-motion: no-preference) and (min-height: 480px)",
        },
        (context) => {
          if (context.conditions?.animate) return voyage(ref.current!, quality);
        },
      );
      mm.add("(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const root = ref.current!;
        const assembly = root.querySelector(".rc-machine")!;
        const rotateX = gsap.quickTo(assembly, "rotationX", { duration: 0.8, ease: "power3.out" });
        const rotateY = gsap.quickTo(assembly, "rotationY", { duration: 0.8, ease: "power3.out" });
        const tilt = (e: PointerEvent) => {
          const bounds = root.querySelector(".rc-hero")!.getBoundingClientRect();
          rotateX((0.5 - (e.clientY - bounds.top) / bounds.height) * 10);
          rotateY(((e.clientX - bounds.left) / bounds.width - 0.5) * 12);
        };
        const reset = () => {
          rotateX(0);
          rotateY(0);
        };
        root.addEventListener("pointermove", tilt);
        root.addEventListener("pointerleave", reset);
        return () => {
          root.removeEventListener("pointermove", tilt);
          root.removeEventListener("pointerleave", reset);
        };
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [quality], revertOnUpdate: true },
  );

  return (
    <section ref={ref} id="top" className="rc-voyage">
      <div className="rc-hero">
        <div className="rc-orbit" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="rc-wrap">
          <div className="rc-stage">
            <div className="rc-intro">
              <p className="rc-eyebrow">
                <span className="rc-beacon" />
                {HERO.badge}
              </p>
              <h1>
                <span>Put routine</span> <span>work on</span> <span className="rc-accent">autopilot.</span>
              </h1>
              <p className="rc-summary">{HERO.body}</p>
              <div className="rc-actions">
                <a className="rc-action" href="#contact">
                  {HERO.primaryCta.label}
                  <ArrowUpRight size={18} />
                </a>
                <a className="rc-watch" href="#services">
                  <span>
                    <Play size={13} fill="currentColor" />
                  </span>
                  {HERO.secondaryCta.label}
                </a>
              </div>
            </div>
            <div className="rc-engine">
              <div className="rc-engine-inner">
                <GlassEngine />
                <div key={active} aria-hidden="true" className="rc-ports">
                  <span>
                    <Input />
                  </span>
                  <span>
                    <Output />
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="rc-meter">
            <a href="#services" className="rc-scroll">
              <ArrowDown size={17} />
              Explore workflows
            </a>
            <div className="rc-example">
              <a href="#services" aria-live="polite" aria-label={"Explore " + title}>
                <span className="rc-count">
                  {SERVICES.areas[active].n} <span>/ {String(DEMOS.length).padStart(2, "0")}</span>
                </span>
                <span className="rc-example-name" key={title}>
                  {title}
                </span>
                <ArrowRight size={15} />
              </a>
              <div className="rc-switch">
                <button
                  aria-label="Previous workflow"
                  onClick={() => select((active + DEMOS.length - 1) % DEMOS.length)}
                >
                  <ChevronLeft />
                </button>
                <button aria-label="Next workflow" onClick={() => select((active + 1) % DEMOS.length)}>
                  <ChevronRight />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="rc-flight" aria-hidden="true">
          <canvas />
          <div className="rc-flight-title">One connected workflow.</div>
        </div>
        <a href="#services" className="rc-skip-flight">
          Skip to demo <ArrowDown size={15} />
        </a>
      </div>
    </section>
  );
}
