"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { Container } from "./kit/layout";
import { Button } from "./kit/button";
import { HERO } from "./content";
import { scene, useBeat, SCENE_READY_EVENT } from "./motion/store";
import { useQuality } from "./motion/MotionProvider";

/** Staggered CSS entrance for the copy (CSS-owned; GSAP owns the wrappers' scroll fade). */
const rise = (i: number) => ({ animationDelay: `${120 + i * 70}ms` });

/**
 * Direction B hero: copy on the left, the 3D R and its route on the right.
 * The mark box shows a pre-rendered poster of the R at once; when the live
 * scene has drawn the same R in the same place, the poster fades away.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const stats = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const quality = useQuality();
  const [live, setLive] = useState(false);

  useBeat("top", ref);

  // Keep the camera's framing box in step with the layout.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      scene.anchor = {
        cx: r.left + r.width / 2 + window.scrollX,
        cy: r.top + r.height / 2 + window.scrollY,
        w: r.width,
        h: r.height,
      };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      scene.anchor = null;
    };
  }, []);

  useEffect(() => {
    if (scene.ready) setLive(true);
    const onReady = () => setLive(true);
    window.addEventListener(SCENE_READY_EVENT, onReady);
    return () => window.removeEventListener(SCENE_READY_EVENT, onReady);
  }, []);

  // Scrolling away: the copy lifts at most 4vh and fades, a layer over the world.
  useGSAP(
    () => {
      if (quality === "static") return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
        gsap.to([copy.current, stats.current], {
          opacity: 0,
          y: () => -0.04 * window.innerHeight,
          ease: "none",
          scrollTrigger: {
            trigger: ref.current,
            start: "top top",
            end: "65% top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });
      return () => mm.revert();
    },
    { dependencies: [quality], scope: ref },
  );

  return (
    <section id="top" ref={ref} data-rc-open className="relative scroll-mt-16 overflow-x-clip">
      <Container className="grid min-h-[calc(100svh-4rem)] content-center gap-x-6 gap-y-8 pb-14 pt-8 lg:grid-cols-12 lg:grid-rows-[auto_auto] lg:pb-20 lg:pt-4">
        <div ref={copy} data-gsap className="lg:col-span-6 lg:row-start-1 lg:self-end">
          <h1
            className="text-balance text-[44px] font-[640] leading-[1.02] tracking-[-0.04em] text-rc-ink motion-safe:animate-rc-settle sm:text-[58px] lg:text-[clamp(52px,5vw,76px)]"
          >
            {HERO.titleLead} <span className="text-rc-blue">{HERO.titleAccent}</span>
          </h1>
          <p
            style={rise(1)}
            className="mt-6 max-w-[520px] text-[16px] leading-[1.65] text-rc-body motion-safe:animate-rc-rise sm:text-[18px]"
          >
            {HERO.body}
          </p>
          <div style={rise(2)} className="mt-9 flex flex-col gap-3 motion-safe:animate-rc-rise sm:flex-row">
            <Button asChild>
              <a href={HERO.primaryCta.href}>
                {HERO.primaryCta.label}
                <ArrowRight aria-hidden="true" />
              </a>
            </Button>
            <Button asChild variant="secondary">
              <a href={HERO.secondaryCta.href}>{HERO.secondaryCta.label}</a>
            </Button>
          </div>
        </div>

        <div
          ref={box}
          className="relative aspect-square w-full lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:aspect-auto lg:h-[min(620px,72svh)] lg:self-center"
        >
          {/* The poster is 4/3 the size of the box: its middle 75% is the box (see POSTER_INNER). */}
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded WebP with alpha; no image optimiser needed */}
          <img
            src="/routcore/hero-mark-1600.webp"
            srcSet="/routcore/hero-mark-800.webp 800w, /routcore/hero-mark-1600.webp 1600w"
            sizes="(min-width: 1024px) 830px, 133vw"
            width={1600}
            height={1600}
            alt=""
            fetchPriority="high"
            draggable={false}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[133.334%] w-[133.334%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-contain transition-opacity duration-500"
            style={{ opacity: live && quality !== "static" ? 0 : 1 }}
          />
        </div>

        <div
          ref={stats}
          data-gsap
          style={rise(3)}
          className="max-w-[600px] border-t border-rc-ink/10 pt-6 motion-safe:animate-rc-rise lg:col-span-6 lg:row-start-2 lg:self-start"
        >
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
            {HERO.points.map((point) => (
              <li key={point} className="flex gap-2.5 text-[15px] leading-snug text-rc-ink-2">
                <Check aria-hidden="true" className="mt-0.5 size-[18px] shrink-0 text-rc-blue-deep" strokeWidth={2} />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
