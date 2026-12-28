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
        gsap.set(
          find(".rc-tools li, .rc-brief h2, .rc-console, #process .rounded-rc-panel, #contact .rounded-rc-panel"),
          {
            transformPerspective: 1450,
          },
        );
        entrance(".rc-tools", "top 70%").from(find(".rc-tools li"), {
          y: 38,
          rotationX: -80,
          stagger: 0.06,
        });
        entrance(".rc-brief")
          .from(find(".rc-brief h2"), {
            scale: 0.62,
            y: 54,
            rotationX: -54,
          })
          .from(find(".rc-brief p"), { y: 26, stagger: 0.075 }, 0);
        entrance(".rc-picker", "top 69%").from(find(".rc-picker button"), {
          y: 46,
          scale: 0.62,
          rotation: -8,
          stagger: 0.05,
        });
        entrance(".rc-console", "top 69%").from(find(".rc-console"), {
          transformOrigin: "50% 0%",
          rotationX: -44,
          scale: 0.75,
          y: 32,
        });
        entrance("#voice-agent", "top 35%")
          .from(find(".rc-industries button"), { y: 32, scale: 0.84, stagger: 0.035 })
          .from(find(".rc-recording"), { scale: 0.87, y: 55, rotationX: -18, transformPerspective: 1200 }, 0)
          .from(find(".rc-voice-art"), { scale: 1.65, rotation: -30 }, 0);
        entrance("#systems", "top 15%").from(find("#systems .rounded-rc-panel"), {
          y: 68,
          scale: 0.83,
          rotation: -5,
          transformOrigin: "center 30%",
        });
        entrance("#outcomes .rounded-rc-card", "top 30%").from(
          find("#outcomes td:last-child svg, #outcomes li svg"),
          {
            scale: 0.1,
            rotation: -140,
            stagger: 0.045,
            ease: "back.out(2)",
          },
        );
        entrance("#scoping", "top 12%").from(find("#scoping .rounded-rc-card"), {
          xPercent: (i: number) => (i ? 35 : -35),
          rotation: (i: number) => (i ? 12 : -12),
          scale: 0.85,
          transformOrigin: "50% 100%",
        });
        entrance("#process .rounded-rc-panel").from(find("#process .rounded-rc-panel"), {
          rotationX: -34,
          scale: 0.82,
          transformOrigin: "50% 0%",
        });
        entrance("#contact", "top 15%")
          .from(find("#contact .rounded-rc-panel"), {
            y: 120,
            rotationY: -28,
            scale: 0.88,
            transformOrigin: "right center",
          })
          .from(find("#contact h2"), { scale: 0.8, transformOrigin: "left center" }, 0);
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
