import Link from "next/link";
import { RoutcoreLogo } from "./RoutcoreLogo";
import { Container } from "./kit/layout";
import { CONTACT, CONTACT_LABELS, FOOTER } from "./content";

const LINK =
  "inline-flex min-h-11 items-center rounded-rc-control text-[15px] text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-rc-ink";

export function RoutcoreFooter() {
  return (
    <footer id="footer" className="bg-rc-ink">
      <Container className="py-14 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <RoutcoreLogo onDark />
            <p className="mt-4 max-w-[40ch] text-[15px] leading-[1.6] text-white/75">{FOOTER.blurb}</p>
          </div>

          <nav aria-label="Footer" className="lg:col-span-3 lg:col-start-7 lg:-mt-3">
            <ul className="flex flex-col items-start">
              {FOOTER.links.map((link) => (
                <li key={link.href}>
                  {link.href.startsWith("#") ? (
                    <a href={link.href} className={LINK}>
                      {link.label}
                    </a>
                  ) : (
                    <Link href={link.href} className={LINK}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <p className="text-[13px] text-white/75">{CONTACT_LABELS.email}</p>
            <ul className="mt-1 flex flex-col items-start">
              <li>
                <a href={"mailto:" + CONTACT.email} className={LINK}>
                  {CONTACT.email}
                </a>
              </li>
              <li>
                <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {CONTACT_LABELS.whatsapp}
                </a>
              </li>
            </ul>
            <p className="mt-3 text-[13px] leading-snug text-white/75">
              {CONTACT_LABELS.callingHours}: {CONTACT.callingHours}
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6">
          <p className="text-[13px] text-white/60">© {new Date().getFullYear()} Flowfiy. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
