"use client";

/**
 * Which version of the page this device gets. Decided once, on the client.
 *  - full:   desktop with WebGL2. Every beat, shadows.
 *  - lite:   capable phones and tablets. Same beats, lighter materials, no shadows.
 *  - static: reduced motion, Save-Data, no WebGL2 or a low-end device. Poster images only.
 * `?rc3d=full|lite|static` overrides it, for testing.
 */
export type Quality = "full" | "lite" | "static";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/**
 * Feature check only. Creating a throwaway WebGL context to test it costs a
 * GPU round trip (hundreds of ms on slow devices) before the real canvas makes
 * its own; if the real one then fails, SceneLayer's boundary keeps the poster.
 */
function hasWebGL2(): boolean {
  return typeof window.WebGL2RenderingContext === "function";
}

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "static";

  const forced = new URLSearchParams(window.location.search).get("rc3d");
  if (forced === "full" || forced === "lite" || forced === "static") return forced;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";

  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return "static";
  if (!hasWebGL2()) return "static";

  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory; // Chromium only; Safari leaves it undefined
  const touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

  if (touch) {
    if (memory === undefined) return cores >= 4 ? "lite" : "static";
    return memory >= 4 && cores >= 6 ? "lite" : "static";
  }
  if (memory !== undefined && memory < 4) return "lite";
  return cores >= 4 ? "full" : "lite";
}
