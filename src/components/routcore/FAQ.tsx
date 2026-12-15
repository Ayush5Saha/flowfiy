"use client";

import { useRef } from "react";
import { Clock, MessageCircle, Phone } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading, TYPE } from "./kit/layout";
import { Panel } from "./kit/surface";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./kit/accordion";
import { cn } from "./kit/cn";
import { CONTACT, CONTACT_LABELS, FAQS, FAQ_HEADER } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

const LINK =
  "inline-flex min-h-11 items-center gap-3 rounded-rc-control text-[16px] font-medium text-rc-blue-deep underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2";

export function FAQ() {
  const ref = useRef<HTMLElement>(null);
  useBeat("faq", ref);
  useReveal(ref);
  const firstFounder = CONTACT.founders[0];

  return (
    <section id="faq" ref={ref} className={cn(SECTION_PAD)}>
      <Container>
        <Panel className="p-6 sm:p-10 lg:p-14">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
              <SectionHeading title={FAQ_HEADER.title} body={FAQ_HEADER.body} />

              <div data-reveal className="mt-6">
                <ul className="flex flex-col items-start">
                  <li>
                    <a href={"tel:" + firstFounder.phoneHref} className={cn(LINK, "tabular-nums")}>
                      <Phone aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 shrink-0" />
                      {firstFounder.phone}
                    </a>
                  </li>
                  <li>
                    <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className={LINK}>
                      <MessageCircle aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 shrink-0" />
                      {CONTACT_LABELS.whatsappShort}
                    </a>
                  </li>
                </ul>
                <p className={cn(TYPE.caption, "mt-2 flex items-center gap-3 py-2")}>
                  <Clock aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 shrink-0" />
                  <span>
                    {CONTACT_LABELS.callingHours}: {CONTACT.callingHours}
                  </span>
                </p>
              </div>
            </div>

            <div data-reveal className="lg:col-span-7 lg:col-start-6">
              <Accordion type="multiple" defaultValue={["faq-0"]} className="border-t border-rc-line">
                {FAQS.map((faq, i) => (
                  <AccordionItem key={faq.q} value={"faq-" + i}>
                    <AccordionTrigger className="text-[17px] leading-snug">{faq.q}</AccordionTrigger>
                    <AccordionContent className="max-w-[65ch] text-[16px] leading-[1.6]">{faq.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </Panel>
      </Container>
    </section>
  );
}
