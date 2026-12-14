"use client";

import { useRef } from "react";
import { Check } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading } from "./kit/layout";
import { Card } from "./kit/surface";
import { cn } from "./kit/cn";
import { COMPARISON } from "./content";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";

/** Screen-reader labels (UI, not in content.ts). */
const CAPTION = "Before and after Routcore, by task";
const TOPIC_HEAD = "Task";

const label = "text-[12.5px] font-semibold uppercase tracking-[0.1em]";

export function Comparison() {
  const ref = useRef<HTMLElement>(null);

  useBeat("outcomes", ref);
  useReveal(ref);

  return (
    <section id="outcomes" ref={ref} data-rc-open className={cn(SECTION_PAD)}>
      <Container className="grid gap-x-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SectionHeading title={COMPARISON.title} body={COMPARISON.body} />

          <Card className="mt-10 overflow-hidden lg:mt-12">
            <table className="hidden w-full border-collapse text-left md:table">
              <caption className="sr-only">{CAPTION}</caption>
              <colgroup>
                <col className="w-[28%]" />
                <col className="w-[36%]" />
                <col className="w-[36%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-rc-line">
                  <th scope="col" className="px-6 py-4">
                    <span className="sr-only">{TOPIC_HEAD}</span>
                  </th>
                  <th scope="col" className={cn(label, "px-6 py-4 text-rc-muted")}>
                    {COMPARISON.columns.before}
                  </th>
                  <th scope="col" className={cn(label, "bg-rc-blue-soft/50 px-6 py-4 text-rc-blue-ink")}>
                    {COMPARISON.columns.after}
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.rows.map((row) => (
                  <tr key={row.topic} data-reveal className="border-b border-rc-line last:border-b-0">
                    <th scope="row" className="px-6 py-5 align-top text-[15px] font-semibold leading-snug text-rc-ink">
                      {row.topic}
                    </th>
                    <td className="px-6 py-5 align-top text-[15px] leading-snug text-rc-muted">{row.before}</td>
                    <td className="bg-rc-blue-soft/50 px-6 py-5 align-top text-[15px] leading-snug text-rc-ink">
                      <span className="flex items-start gap-2.5">
                        <Check
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="mt-[1px] size-[18px] shrink-0 text-rc-blue-deep"
                        />
                        <span>{row.after}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="md:hidden">
              {COMPARISON.rows.map((row) => (
                <li key={row.topic} data-reveal className="border-b border-rc-line p-5 last:border-b-0">
                  <p className="text-[16px] font-semibold text-rc-ink">{row.topic}</p>
                  <p className="mt-3 text-[15px] leading-snug text-rc-muted">
                    <span className={cn(label, "mb-0.5 block text-[11.5px]")}>{COMPARISON.columns.before}</span>
                    {row.before}
                  </p>
                  <p className="mt-3 rounded-rc-control bg-rc-blue-soft/50 px-3 py-2.5 text-[15px] leading-snug text-rc-ink">
                    <span className={cn(label, "mb-0.5 block text-[11.5px] text-rc-blue-ink")}>
                      {COMPARISON.columns.after}
                    </span>
                    <span className="flex items-start gap-2">
                      <Check
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="mt-[1px] size-[18px] shrink-0 text-rc-blue-deep"
                      />
                      <span>{row.after}</span>
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Container>
    </section>
  );
}
