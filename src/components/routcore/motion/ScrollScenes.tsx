"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useQuality } from "./MotionProvider";

/** Choreograph the stable section wrappers, leaving interactive children
 * free to re-render when filters, demo choices and accordion states change. */
export function ScrollScenes() {
  const quality = useQuality();
  useGSAP(
    () => {
      if (quality === "static") return;
      const main = document.querySelector<HTMLElement>(".rc-site main");
      if (!main) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const find = gsap.utils.selector(main);
        const entrance = (target: string, end = "top 55%") =>
          gsap.timeline({
            scrollTrigger: { trigger: find(target)[0], start: "top bottom", end, scrub: 0.24 },
            defaults: { ease: "power2.out" },
          });

        entrance(".rc-tools", "top 70%").from(find(".rc-tools li"), {
          y: 38,
          rotationX: -80,
          stagger: 0.06,
        });
        entrance(".rc-console", "top 69%").from(find(".rc-console"), {
          transformOrigin: "50% 0%",
          transformPerspective: 1450,
          rotationX: -18,
          scale: 0.94,
          y: 32,
        });
        entrance("#voice-agent", "top 35%")
          .from(find(".rc-recording"), { scale: 0.94, y: 48, rotationX: -14, transformPerspective: 1200 })
          .from(find(".rc-voice-art"), { scale: 1.65, rotation: -30 }, 0);
      });
      // Changing the system filter or opening an FAQ changes section offsets.
      let frame = 0;
      const resize = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => ScrollTrigger.refresh());
      });
      resize.observe(main);
      return () => {
        resize.disconnect();
        cancelAnimationFrame(frame);
        mm.revert();
      };
    },
    { dependencies: [quality], revertOnUpdate: true },
  );
  return null;
}
