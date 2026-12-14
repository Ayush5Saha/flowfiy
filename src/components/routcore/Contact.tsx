"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, ChevronDown, Clock, Loader2, Mail, MessageCircle, Phone } from "lucide-react";
import { Container, SECTION_PAD, SectionHeading, TYPE } from "./kit/layout";
import { Panel } from "./kit/surface";
import { Button } from "./kit/button";
import { cn } from "./kit/cn";
import { useBeat } from "./motion/store";
import { useReveal } from "./motion/reveal";
import { CONTACT, CONTACT_LABELS, CONTACT_SECTION, FOCUS_OPTIONS } from "./content";
import { trackMetaPixel } from "@/lib/meta-pixel";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  companyName: "",
  packageTier: "",
  message: "",
  company: "", // honeypot
};

const FIELD =
  "h-12 w-full rounded-rc-control border border-rc-line bg-white px-4 text-[16px] text-rc-ink placeholder:text-rc-muted transition-[border-color,box-shadow] duration-200 ease-rc-out hover:border-rc-faint focus:border-rc-blue-deep focus:outline-none focus:ring-4 focus:ring-rc-blue/15";
const LABEL = "mb-2 block text-[14px] font-medium text-rc-ink";
const LINK =
  "inline-flex min-h-11 items-center gap-2.5 rounded-md text-[15px] text-rc-body transition-colors hover:text-rc-blue-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2";

/**
 * The end of the route. An open section: the route arrives from behind the
 * form and ends in a glowing node right behind it, so the frosted form card
 * picks up a faint blue light at its edges. Form logic is unchanged from the
 * previous Contact.tsx (PLAN.md section 7.4): only the markup and classes are new.
 */
export function Contact() {
  const ref = useRef<HTMLElement>(null);
  useBeat("contact", ref);
  useReveal(ref);
  const id = useId();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // Ported from the pre-redesign RoutcoreContact.tsx: same endpoint, same JSON
  // keys, same loading/error/success handling. Only the packageTier fallback
  // ("Not specified" instead of defaulting to the first option) is new, to
  // match this form's unselected placeholder state.
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/routcore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          packageTier: form.packageTier || "Not specified",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? `Something went wrong. Please email us directly at ${CONTACT.email}`);
        return;
      }
      // The conversion the Meta ads optimise on. Fired only once the enquiry is
      // accepted; a no-op when the visitor declined tracking or blocks the pixel.
      trackMetaPixel("Lead", {
        content_name: "Routcore consultation request",
        content_category: form.packageTier || "Not specified",
      });
      setSent(true);
      setForm(EMPTY_FORM);
    } catch {
      setError(`Something went wrong. Please email us directly at ${CONTACT.email}`);
    } finally {
      setLoading(false);
    }
  }

  const f = (name: string) => `${id}-${name}`;

  return (
    <section id="contact" ref={ref} data-rc-open className={cn(SECTION_PAD, "pb-28 md:pb-36")}>
      <Container>
        {/*
          Phones read heading, form, then the steps and contact details, so the
          form is never buried under a screen of copy. On lg the heading and the
          details stack in the left column and the form spans both rows on the right.
        */}
        <div className="grid gap-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-14">
          <div className="lg:col-span-5 lg:row-start-1">
            <SectionHeading
              title={CONTACT_SECTION.title}
              body={CONTACT_SECTION.body}
            />
          </div>

          <div data-reveal data-rc-target="contact-form" className="lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 xl:col-span-6 xl:col-start-7">
            <Panel className="p-6 sm:p-10">
              {sent ? (
                <div role="status" className="flex min-h-[26rem] flex-col items-center justify-center text-center">
                  <span className="mb-5 grid size-14 place-items-center rounded-full bg-rc-blue-soft">
                    <Check aria-hidden="true" className="size-6 text-rc-blue-deep" strokeWidth={2} />
                  </span>
                  <p className={TYPE.h3}>{CONTACT_SECTION.success.title}</p>
                  <p className={cn(TYPE.body, "mt-3 max-w-sm")}>{CONTACT_SECTION.success.body}</p>
                  <p className={cn(TYPE.caption, "mt-4 text-[14px]")}>
                    {CONTACT_LABELS.callingHours}: {CONTACT.callingHours}
                  </p>
                  <Button asChild variant="secondary" className="mt-6">
                    <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                      <MessageCircle aria-hidden="true" strokeWidth={1.75} />
                      {CONTACT_LABELS.whatsapp}
                    </a>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-2 inline-flex min-h-11 items-center rounded-md px-2 text-[14px] text-rc-muted transition-colors hover:text-rc-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep focus-visible:ring-offset-2"
                  >
                    Send another request
                  </button>
                </div>
              ) : (
                <>
                  <h3 className={cn(TYPE.h3, "text-[22px]")}>{CONTACT_SECTION.formTitle}</h3>
                  <p className={cn(TYPE.caption, "mt-1.5 text-[14px]")}>{CONTACT_SECTION.formBody}</p>

                  <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                    {/* Honeypot: hidden from humans, catches bots */}
                    <input
                      type="text"
                      name="company"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="absolute left-[-9999px] h-px w-px opacity-0"
                    />

                    {error && (
                      <div role="alert" className="rounded-rc-control bg-red-50 px-4 py-3 text-[14px] text-red-700">
                        <p>{error}</p>
                        <a
                          href={CONTACT.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rc-blue-deep"
                        >
                          <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.75} />
                          {CONTACT_LABELS.whatsapp}
                        </a>
                      </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor={f("name")} className={LABEL}>
                          Name*
                        </label>
                        <input
                          id={f("name")}
                          type="text"
                          required
                          maxLength={120}
                          autoComplete="name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Jane Smith"
                          className={FIELD}
                        />
                      </div>
                      <div>
                        <label htmlFor={f("email")} className={LABEL}>
                          Email*
                        </label>
                        <input
                          id={f("email")}
                          type="email"
                          required
                          maxLength={200}
                          autoComplete="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@company.com"
                          className={FIELD}
                        />
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor={f("company")} className={LABEL}>
                          Company
                        </label>
                        <input
                          id={f("company")}
                          type="text"
                          maxLength={160}
                          autoComplete="organization"
                          value={form.companyName}
                          onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                          placeholder="Acme Inc."
                          className={FIELD}
                        />
                      </div>
                      <div>
                        <label htmlFor={f("phone")} className={LABEL}>
                          Phone
                        </label>
                        <input
                          id={f("phone")}
                          type="tel"
                          maxLength={40}
                          autoComplete="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+91 90000 00000"
                          className={FIELD}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor={f("focus")} className={LABEL}>
                        What do you want to automate first?
                      </label>
                      <div className="relative">
                        <select
                          id={f("focus")}
                          value={form.packageTier}
                          onChange={(e) => setForm({ ...form, packageTier: e.target.value })}
                          className={cn(FIELD, "appearance-none pr-11", !form.packageTier && "text-rc-muted")}
                        >
                          <option value="">Select an area</option>
                          {FOCUS_OPTIONS.map((option) => (
                            <option key={option} value={option} className="text-rc-ink">
                              {option}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-rc-muted"
                          strokeWidth={1.75}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor={f("message")} className={LABEL}>
                        What does your team do over and over every day?*
                      </label>
                      <textarea
                        id={f("message")}
                        required
                        rows={5}
                        maxLength={5000}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        className={cn(FIELD, "h-auto resize-none py-3 leading-relaxed")}
                      />
                    </div>

                    <Button type="submit" disabled={loading} className="mt-2 w-full">
                      {loading ? (
                        <>
                          <Loader2 aria-hidden="true" className="animate-spin" strokeWidth={2} />
                          {CONTACT_SECTION.sending}
                        </>
                      ) : (
                        <>
                          {CONTACT_SECTION.submit}
                          <ArrowRight aria-hidden="true" strokeWidth={1.75} />
                        </>
                      )}
                    </Button>

                    <p className={cn(TYPE.caption, "text-center")}>{CONTACT_SECTION.privacyNote}</p>
                  </form>
                </>
              )}
            </Panel>
          </div>

          <div className="lg:col-span-5 lg:row-start-2">
            <div data-reveal>
              <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-rc-muted">
                {CONTACT_SECTION.stepsTitle}
              </p>
              <ol className="mt-5 space-y-4">
                {CONTACT_SECTION.steps.map((step, i) => (
                  <li key={step} className="flex items-center gap-4">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rc-blue-soft text-[13px] font-semibold tabular-nums text-rc-blue-deep">
                      {i + 1}
                    </span>
                    <span className="text-[16px] text-rc-ink">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div data-reveal data-reveal-delay="1" className="mt-10 border-t border-rc-line pt-8">
              <ul className="space-y-1">
                {CONTACT.founders.map((founder) => (
                  <li key={founder.name}>
                    <a href={`tel:${founder.phoneHref}`} className={LINK}>
                      <Phone aria-hidden="true" className="size-[18px] text-rc-blue-deep" strokeWidth={1.75} />
                      <span>
                        <span className="font-medium text-rc-ink">{founder.name}</span>{" "}
                        <span className="tabular-nums">{founder.phone}</span>
                      </span>
                    </a>
                  </li>
                ))}
                <li>
                  <a href={`mailto:${CONTACT.email}`} className={LINK}>
                    <Mail aria-hidden="true" className="size-[18px] text-rc-blue-deep" strokeWidth={1.75} />
                    {CONTACT.email}
                  </a>
                </li>
                <li className="flex min-h-11 items-center gap-2.5 text-[15px] text-rc-body">
                  <Clock aria-hidden="true" className="size-[18px] text-rc-blue-deep" strokeWidth={1.75} />
                  <span>
                    <span className="font-medium text-rc-ink">{CONTACT_LABELS.callingHours}</span>{" "}
                    {CONTACT.callingHours}
                  </span>
                </li>
              </ul>
              <Button asChild variant="secondary" className="mt-6">
                <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden="true" strokeWidth={1.75} />
                  {CONTACT_LABELS.whatsapp}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
