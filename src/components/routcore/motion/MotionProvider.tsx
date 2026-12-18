"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Lenis from "lenis";
import { MotionConfig } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scene } from "./store";
import { detectQuality, type Quality } from "./quality";

const QualityContext = createContext<Quality>("static");

/** The device tier. "static" during server render and the first client render, then the real tier. */
export function useQuality(): Quality {
  return useContext(QualityContext);
}

let activeLenis: Lenis | null = null;

/**
 * Scroll the page to a document y position. Goes through Lenis when it is
 * running (so the two never fight), otherwise uses the browser, which honours
 * the reduced-motion scroll behaviour set below.
 */
export function scrollToY(y: number) {
  if (activeLenis) activeLenis.scrollTo(y);
  else window.scrollTo({ top: y });
}

/**
 * Owns page-level motion: the quality tier, Lenis smooth scrolling (fine
 * pointers only) wired into GSAP's ticker, in-page anchor scrolling and the
 * whole-page progress value. Everything is undone on unmount, so the rest of
 * the site never inherits Routcore's scroll setup.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [quality, setQuality] = useState<Quality>("static");

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setQuality(detectQuality());
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const useLenis = quality !== "static" && finePointer && !reduced;

    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;

    if (useLenis) {
      root.style.scrollBehavior = "auto";
      lenis = new Lenis({
        duration: 1.1,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on("scroll", ScrollTrigger.update);
      activeLenis = lenis;
      tick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    } else {
      root.style.scrollBehavior = reduced ? "auto" : "smooth";
    }

    function onAnchorClick(e: MouseEvent) {
      if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      const id = a?.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector<HTMLElement>(id);
      if (!target) return;
      e.preventDefault();
      // Lenis reads the section's responsive scroll-margin-top.
      lenis.scrollTo(target);
      history.replaceState(null, "", id);
    }
    document.addEventListener("click", onAnchorClick);

    const progress = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        scene.progress = self.progress;
      },
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      window.removeEventListener("load", refresh);
      progress.kill();
      if (tick) gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      if (activeLenis === lenis) activeLenis = null;
      lenis?.destroy();
      root.style.scrollBehavior = previousBehavior;
    };
  }, [quality]);

  // framer-motion drops movement (keeps fades) when the visitor asks for reduced motion.
  return (
    <QualityContext.Provider value={quality}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QualityContext.Provider>
  );
}
