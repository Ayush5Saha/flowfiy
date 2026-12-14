"use client";

import type { RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useQuality } from "./MotionProvider";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The page's one entrance: elements marked `data-reveal` inside `scope` fade in
 * and rise 14px, once, as they come on screen. Siblings marked together stagger
 * by 70ms. `data-reveal-delay="2"` adds two steps (140ms) of delay.
 *
 * Safe by default: nothing is hidden on the server, in the static tier, under
 * reduced motion, or when the element is already on screen at mount, so the
 * words are always there even when JavaScript or the animation never runs.
 * GSAP owns `opacity` and `transform` on these nodes: never animate them
 * another way. Only opacity hides them (never `visibility`), so links, buttons
 * and form fields below the fold stay in the Tab order; if focus lands in one
 * before it has risen in, it shows at once.
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  const quality = useQuality();

  useGSAP(
    () => {
      if (quality === "static") return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const nodes = gsap.utils.toArray<HTMLElement>("[data-reveal]", scope.current);
        const fold = window.innerHeight * 0.92;
        const pending = nodes.filter((el) => el.getBoundingClientRect().top > fold);
        if (!pending.length) return;
        gsap.set(pending, { opacity: 0, y: 14 });
        const showFocused = (e: FocusEvent) => {
          const node = pending.find((el) => el.contains(e.target as Node));
          if (node && Number(gsap.getProperty(node, "opacity")) < 1) {
            gsap.to(node, { opacity: 1, y: 0, duration: 0.25, ease: "expo.out", overwrite: true, clearProps: "transform" });
          }
        };
        const root = scope.current;
        root?.addEventListener("focusin", showFocused);
        ScrollTrigger.batch(pending, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: "expo.out",
              stagger: 0.07,
              delay: (_i: number, el: Element) => Number((el as HTMLElement).dataset.revealDelay || 0) * 0.07,
              overwrite: true,
              clearProps: "transform",
            }),
        });
        return () => root?.removeEventListener("focusin", showFocused);
      });
      return () => mm.revert();
    },
    { dependencies: [quality], scope },
  );
}
