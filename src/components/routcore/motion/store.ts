"use client";

import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * The one channel between the page and the 3D scene. Sections write scroll
 * state here through `useBeat`; the scene reads it inside `useFrame`. It is a
 * plain mutable object on purpose: no React state changes per frame.
 */

export const SECTION_ORDER = [
  "top",
  "trust",
  "problem",
  "services",
  "systems",
  "outcomes",
  "scoping",
  "process",
  "commitments",
  "faq",
  "contact",
] as const;

export type SectionId = (typeof SECTION_ORDER)[number];

export const scene = {
  /** Whole-page scroll progress, 0 to 1. */
  progress: 0,
  /** The section whose span (its top at the viewport top, to its bottom at the viewport top) holds the scroll. */
  section: "top" as SectionId,
  index: 0,
  /** Progress through that section, 0 to 1. */
  local: 0,
  /** Services tab the reader picked, or null. */
  activeLane: null as number | null,
  /** Process step on screen (0 to 3). Written by the Process section. */
  step: 0,
  /** True while any section marked `data-rc-open` is on screen, so the canvas is worth drawing. */
  visible: true,
  /** Set by the scene once its first frame with the mark has rendered. */
  ready: false,
  /** The hero's mark box in document pixels (centre, size). The hero keeps it current; the camera frames the R inside it. */
  anchor: null as null | { cx: number; cy: number; w: number; h: number },
  /** Scroll position (px) at which each registered section's top meets the viewport top. The camera keys off these. */
  starts: {} as Partial<Record<SectionId, number>>,
};

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

function write(id: SectionId, local: number) {
  scene.section = id;
  scene.index = SECTION_ORDER.indexOf(id);
  scene.local = local;
}

/** Registers a section with the scroll store. Call it once in each section, with the section's root ref. */
export function useBeat(id: SectionId, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom top",
      onRefresh: (self) => {
        scene.starts[id] = self.start;
      },
      onUpdate: (self) => {
        if (self.isActive) write(id, self.progress);
      },
      onToggle: (self) => {
        if (self.isActive) write(id, self.progress);
      },
    });
    scene.starts[id] = st.start;
    if (st.isActive || (id === "top" && window.scrollY <= 0)) write(id, st.progress);
    return () => {
      st.kill();
      delete scene.starts[id];
    };
  }, [id, ref]);
}

/** Services tabs call this so the matching 3D lane lights up. */
export function setLane(i: number | null) {
  scene.activeLane = i;
}

/** The Process section calls this when its visible step changes, so the matching 3D stop lights up. */
export function setStep(i: number) {
  scene.step = i;
}

/** The scene announces its first real frame; the hero swaps its poster for the live canvas. */
export const SCENE_READY_EVENT = "rc:scene-ready";

if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { __rcScene: typeof scene }).__rcScene = scene;
}
