/**
 * The scene's entrance clock. It starts when the canvas first renders (the
 * poster has already shown the R), so the entrance is the route drawing in
 * and the cards starting to ride, never the R itself appearing.
 */
const DELAY = 0.25;
const DURATION = 1.6;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** 0 to 1 over the entrance, from the canvas clock's elapsed seconds. */
export function entrance(elapsed: number) {
  return easeOutCubic(Math.min(1, Math.max(0, (elapsed - DELAY) / DURATION)));
}

export const smoothstep = (t: number) => t * t * (3 - 2 * t);
