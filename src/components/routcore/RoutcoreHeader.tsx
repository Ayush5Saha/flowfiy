"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Menu, X } from "lucide-react";
import { RoutcoreLogo } from "./RoutcoreLogo";
import { Container } from "./kit/layout";
import { Button } from "./kit/button";
import { cn } from "./kit/cn";
import { CONTACT, CONTACT_LABELS, NAV } from "./content";

/** Sticky header: clear over the hero, frosted white once the page scrolls. */
export function RoutcoreHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu: focus moves in, Tab stays inside, Escape closes and returns focus.
  useEffect(() => {
    if (!open) return;
    const items = () =>
      [toggle.current, ...Array.from(menu.current?.querySelectorAll<HTMLElement>("a") ?? [])].filter(
        Boolean,
      ) as HTMLElement[];
    items()[1]?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const list = items();
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    const onResize = () => window.innerWidth >= 768 && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 h-16 border-b transition-[background-color,border-color] duration-300",
        scrolled || open
          ? "border-rc-line/80 bg-white/80 backdrop-blur-xl supports-[not(backdrop-filter:blur(1px))]:bg-white"
          : "border-transparent bg-transparent",
      )}
    >
      <Container className="flex h-16 items-center justify-between">
        <div className="flex items-center gap-4">
          <RoutcoreLogo />
          <span aria-hidden="true" className="hidden h-4 w-px bg-rc-line lg:block" />
          <Link
            href="/"
            className="hidden rounded text-[13px] text-rc-muted transition-colors hover:text-rc-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep lg:block"
          >
            by Flowfiy
          </Link>
        </div>

        <nav aria-label="Routcore sections" className="hidden items-center gap-6 md:flex lg:gap-8">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded text-[14px] font-medium text-rc-ink-2/80 transition-colors hover:text-rc-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button asChild size="sm" variant="secondary">
            <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" strokeWidth={1.75} />
              <span className="sr-only lg:not-sr-only">{CONTACT_LABELS.whatsappShort}</span>
            </a>
          </Button>
          <Button asChild size="sm">
            <a href="#contact">Book a consultation</a>
          </Button>
        </div>

        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="routcore-mobile-nav"
          onClick={() => setOpen((v) => !v)}
          className="-mr-2 grid h-11 w-11 place-items-center rounded-lg text-rc-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep md:hidden"
        >
          {open ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </Container>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            id="routcore-mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-16 border-b border-rc-line bg-white px-5 pb-6 pt-2 shadow-[0_24px_48px_-24px_rgba(11,31,59,0.25)] md:hidden"
          >
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[48px] items-center border-b border-rc-line text-[16px] text-rc-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep"
              >
                {item.label}
              </a>
            ))}
            <Button asChild className="mt-5 w-full">
              <a href="#contact" onClick={() => setOpen(false)}>
                Book a consultation
              </a>
            </Button>
            <Button asChild variant="secondary" className="mt-3 w-full">
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
                <MessageCircle aria-hidden="true" strokeWidth={1.75} />
                {CONTACT_LABELS.whatsapp}
              </a>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
