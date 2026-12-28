import { MARK_BLUE_PATHS, MARK_NAVY_PATHS, MARK_VIEWBOX } from "./three/markPaths";

/**
 * The Routcore logo: the R mark (navy letterform, blue route strokes) and the
 * wordmark with its blue R. `onDark` swaps the navy for white on the footer band.
 */
export function RoutcoreLogo({ onDark = false, href = "#top" }: { onDark?: boolean; href?: string }) {
  const navy = onDark ? "#FFFFFF" : "#0B1F3B";
  const blue = onDark ? "#45B0FF" : "#1592F5";
  return (
    <a
      href={href}
      aria-label="Routcore home"
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        onDark ? "focus-visible:ring-white focus-visible:ring-offset-rc-ink" : "focus-visible:ring-rc-blue-deep"
      }`}
    >
      <svg width="30" height="27" viewBox={MARK_VIEWBOX} aria-hidden="true">
        {MARK_NAVY_PATHS.map((d) => (
          <path key={d} d={d} fill={navy} />
        ))}
        {MARK_BLUE_PATHS.map((d) => (
          <path key={d} d={d} fill={blue} />
        ))}
      </svg>
      <span className={`text-[18px] font-semibold tracking-[-0.02em] ${onDark ? "text-white" : "text-rc-ink"}`}>
        <span style={{ color: blue }}>R</span>outcore
      </span>
    </a>
  );
}
