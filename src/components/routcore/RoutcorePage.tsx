"use client";

import { useEffect, useState } from "react";
import { RoutcoreHeader } from "./RoutcoreHeader";
import { Hero } from "./Hero";
import { TrustStrip } from "./TrustStrip";
import { Problem } from "./Problem";
import { Services } from "./Services";
import { VoiceAgents } from "./VoiceAgents";
import { Systems } from "./Systems";
import { Comparison } from "./Comparison";
import { Scoping } from "./Scoping";
import { Process } from "./Process";
import { Commitments } from "./Commitments";
import { FAQ } from "./FAQ";
import { Contact } from "./Contact";
import { RoutcoreFooter } from "./RoutcoreFooter";
import { MobileCtaBar } from "./MobileCtaBar";
import { MotionProvider } from "./motion/MotionProvider";
import { ScrollScenes } from "./motion/ScrollScenes";
import "./glass.css";
import "./motion/scroll.css";
import { SKIP_LINK } from "./content";

export function RoutcorePage() {
  const [active, select] = useState(0);
  useEffect(() => {
    const previousBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#F5F8FA";
    return () => {
      document.body.style.backgroundColor = previousBg;
    };
  }, []);

  return (
    <MotionProvider>
      <div className="rc-site relative min-h-screen font-sans text-rc-body antialiased" style={{ colorScheme: "light" }}>
        <div className="relative z-10">
          <a
            href="#main"
            className="sr-only rounded-rc-control bg-rc-ink text-[14px] font-medium text-white focus:not-sr-only focus:fixed focus:px-4 focus:py-3 focus:left-4 focus:top-3 focus:z-[60] focus:outline-none focus:ring-2 focus:ring-rc-blue focus:ring-offset-2"
          >
            {SKIP_LINK}
          </a>
          <RoutcoreHeader />
          <main id="main" tabIndex={-1} className="focus:outline-none">
            <Hero active={active} select={select} />
            <TrustStrip />
            <Services active={active} select={select} />
            <VoiceAgents />
            <Problem />
            <Systems />
            <Comparison />
            <Scoping />
            <Process />
            <Commitments />
            <FAQ />
            <Contact />
          </main>
          <RoutcoreFooter />
        </div>
        <ScrollScenes />
        <MobileCtaBar />
      </div>
    </MotionProvider>
  );
}
