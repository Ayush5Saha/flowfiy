"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { PROBLEM } from "./content";
import { useQuality } from "./motion/MotionProvider";

// Thin glass fins follow a circle in local 3D space. Rotating the entire
// object changes the visible edges without recalculating each fin on scroll.
function GlassLoop({ side }: { side: "left" | "right" }) {
  return (
    <div className={"rc-loop rc-loop-" + side} aria-hidden="true">
      <div>
        {Array.from({ length: 48 }, (_, index) => (
          <i
            key={index}
            style={{ transform: "rotateZ(" + index * 7.5 + "deg) translateX(160%) rotateY(70deg)" }}
          />
        ))}
      </div>
    </div>
  );
}

export function Problem() {
  const ref = useRef<HTMLElement>(null);
  const quality = useQuality();

  useGSAP(
    () => {
      if (quality === "static") return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.28 },
          })
          .fromTo(
            ".rc-loop-right > div",
            { rotationY: 42, rotationX: 75, rotationZ: -155 },
            { rotationY: -44, rotationX: -60, rotationZ: 180 },
            0,
          )
          .fromTo(
            ".rc-loop-left > div",
            { rotationY: -68, rotationX: -30, rotationZ: 175 },
            { rotationY: 35, rotationX: 83, rotationZ: -180 },
            0,
          )
          .fromTo(".rc-loop-right", { yPercent: 85, xPercent: 65 }, { yPercent: -85, xPercent: -65 }, 0)
          .fromTo(".rc-loop-left", { yPercent: 65, xPercent: -75 }, { yPercent: -65, xPercent: 75 }, 0);
        const animation = gsap.timeline({
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 12%", scrub: 0.5 },
        });
        animation
          .from(".rc-statement span:first-child", { xPercent: -68, rotation: -8, ease: "power2.out" }, 0)
          .from(".rc-statement span:last-child", { xPercent: 68, rotation: 8, ease: "power2.out" }, 0)
          .from(".rc-stack-line", { scaleX: 0, stagger: 0.05, transformOrigin: "left" }, 0);
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [quality], revertOnUpdate: true },
  );

  return (
    <section id="problem" className="rc-kinetic" ref={ref}>
      <div className="rc-wrap">
        <div className="rc-type-stage">
          <GlassLoop side="right" />
          <GlassLoop side="left" />
          <h2 className="rc-statement">
            <span>Less repeat.</span> <span>More time.</span>
          </h2>
        </div>
        <div className="rc-repeats">
          <p>{PROBLEM.title}</p>
          <ul>
            {PROBLEM.rows.map((row) => (
              <li key={row.title}>
                <div className="rc-stack-line" />
                {row.title}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
