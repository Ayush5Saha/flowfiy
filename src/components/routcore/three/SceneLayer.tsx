"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useQuality } from "../motion/MotionProvider";
import { scene } from "../motion/store";

const RouteCanvas = dynamic(() => import("./RouteCanvas"), { ssr: false });

/** If WebGL fails on this device, drop the canvas quietly: the hero keeps its poster and the page reads as the static tier. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The fixed stage behind the whole page: a soft studio backdrop (always, it
 * is plain CSS) and the one WebGL canvas (full and lite tiers only). three.js
 * is fetched only after the page has loaded and gone idle (on phones, after
 * the first touch or scroll), so it never competes with the first paint.
 */
export function SceneLayer() {
  const quality = useQuality();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(true);
  const [poster, setPoster] = useState(false);
  const [dim, setDim] = useState(false);

  useEffect(() => {
    setPoster(new URLSearchParams(window.location.search).has("rc-poster"));
  }, []);

  // Phones (lite) wait for the visitor's first touch, scroll or key: creating
  // a WebGL context blocks a phone's main thread for a moment, and that moment
  // should not land while the page is still loading. The hero shows the
  // matching poster of the R until the live scene's first frame.
  useEffect(() => {
    if (quality === "static") return;
    let idle = 0;
    let timer = 0;
    const start = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(() => setMounted(true), { timeout: 1500 });
      } else {
        timer = window.setTimeout(() => setMounted(true), 300);
      }
    };
    const intents = ["pointerdown", "touchstart", "wheel", "keydown", "scroll"] as const;
    const wake = () => {
      intents.forEach((e) => window.removeEventListener(e, wake));
      start();
    };
    if (quality === "lite") {
      intents.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    } else if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      intents.forEach((e) => window.removeEventListener(e, wake));
      window.removeEventListener("load", start);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [quality]);

  // Only draw while an "open" section (one the scene shows through) is on screen.
  useEffect(() => {
    const open = Array.from(document.querySelectorAll<HTMLElement>("[data-rc-open]"));
    if (!open.length) return;
    const showing = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) showing.add(e.target);
        else showing.delete(e.target);
      }
      const v = showing.size > 0;
      scene.visible = v;
      setVisible(v);
    });
    open.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Below lg every section stacks its text full width, so after the hero the
  // scene steps back to a soft wash and never competes with what is being read.
  useEffect(() => {
    const hero = document.getElementById("top");
    const mq = window.matchMedia("(max-width: 1023px)");
    if (!hero) return;
    let heroOn = true;
    const update = () => setDim(mq.matches && !heroOn);
    const io = new IntersectionObserver(
      ([e]) => {
        heroOn = e.isIntersecting;
        update();
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    io.observe(hero);
    mq.addEventListener("change", update);
    return () => {
      io.disconnect();
      mq.removeEventListener("change", update);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_74%_42%,#FFFFFF_0%,rgba(255,255,255,0)_70%),linear-gradient(90deg,#F7F9FB_0%,#F2F6FA_55%,#E7EFF6_100%)]" />
      {mounted && quality !== "static" && (
        <div
          className="absolute inset-0 transition-opacity duration-700 ease-rc-out"
          style={{ opacity: visible ? (dim ? 0.28 : 1) : 0 }}
        >
          <SceneBoundary>
            <RouteCanvas quality={quality} visible={visible} poster={poster} />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
