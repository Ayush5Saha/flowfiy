"use client";

/** Full and lite control the particle density and pixel ratio.
 * Static retains the complete page without the extra scroll distance. */
export type Quality = "full" | "lite" | "static";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "static";

  const forced = new URLSearchParams(window.location.search).get("rc3d");
  if (forced === "full" || forced === "lite" || forced === "static") return forced;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";

  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return "static";

  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory; // Chromium only; Safari leaves it undefined
  const touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

  if (touch || (memory !== undefined && memory < 4)) return "lite";
  return cores >= 4 ? "full" : "lite";
}
