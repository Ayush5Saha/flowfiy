import type { ReactNode } from "react";
import { cn } from "./cn";

/** The v3 content column: 1240px wide with 24px gutters (20px on phones). */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-5 sm:px-6", className)}>{children}</div>;
}

/** Vertical rhythm and anchor offset shared by every section root. */
export const SECTION_PAD = "relative scroll-mt-16 py-24 md:py-32";

/** Type roles from PLAN.md section 1, for the rare heading that can't use SectionHeading. */
export const TYPE = {
  h2: "text-balance text-[32px] font-[620] leading-[1.06] tracking-[-0.035em] text-rc-ink sm:text-[40px] lg:text-[clamp(40px,3.4vw,52px)]",
  h3: "text-[20px] font-semibold leading-snug tracking-[-0.015em] text-rc-ink",
  lead: "text-pretty text-[16px] leading-[1.65] text-rc-body sm:text-[18px]",
  body: "text-[16px] leading-[1.6] text-rc-body",
  caption: "text-[13px] leading-snug text-rc-muted",
} as const;

/**
 * Every section opens with this: H2, then an optional lead. No label above the
 * heading: the heading names the section itself. Each line is marked
 * `data-reveal`, so it rises in once when the section calls useReveal.
 */
export function SectionHeading({
  title,
  body,
  align = "left",
  className,
  titleId,
}: {
  title: ReactNode;
  body?: ReactNode;
  align?: "left" | "center";
  className?: string;
  /** Give the H2 an id when the section uses it as its accessible name (aria-labelledby). */
  titleId?: string;
}) {
  const centred = align === "center";
  return (
    <div className={cn("max-w-[720px]", centred && "mx-auto text-center", className)}>
      <h2 id={titleId} data-reveal className={TYPE.h2}>
        {title}
      </h2>
      {body ? (
        <p data-reveal className={cn(TYPE.lead, "mt-5 max-w-[620px]", centred && "mx-auto")}>
          {body}
        </p>
      ) : null}
    </div>
  );
}
