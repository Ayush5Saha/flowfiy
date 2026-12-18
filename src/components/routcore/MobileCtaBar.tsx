"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "./kit/button";
import { cn } from "./kit/cn";
import { CONTACT, CONTACT_LABELS } from "./content";

/**
 * Phones only: WhatsApp and booking stay one tap away once the hero (which
 * has its own buttons) has scrolled off. Hidden while the form or the footer
 * is on screen, so it never covers the thing it points to.
 */
export function MobileCtaBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const watched = ["top", "contact", "footer"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (watched.length === 0) return;
    const onScreen = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) onScreen.set(e.target, e.isIntersecting);
      setShow(watched.every((el) => !onScreen.get(el)));
    });
    watched.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div
      inert={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-rc-line bg-white/90 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-12px_32px_-20px_rgba(11,31,59,0.25)] backdrop-blur-xl transition-[transform,opacity] duration-300 ease-rc-out motion-reduce:transition-none md:hidden",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-md gap-3">
        <Button asChild variant="secondary" className="flex-1 rounded-full px-4 max-[410px]:px-2 max-[410px]:text-[13px]">
          <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" strokeWidth={1.75} />
            {CONTACT_LABELS.whatsappShort}
          </a>
        </Button>
        <Button asChild className="flex-1 rounded-full px-4 max-[410px]:px-2 max-[410px]:text-[13px]">
          <a href="#contact">Book a consultation</a>
        </Button>
      </div>
    </div>
  );
}
