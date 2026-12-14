import * as THREE from "three";
import { LONG_STROKE, MARK_CENTRE, MARK_HEIGHT_PX } from "./markPaths";
import type { SectionId } from "../motion/store";

/**
 * The world's fixed geometry and the camera keyframes. Units: the hero R
 * stands MARK_HEIGHT tall at the origin, and the route carries on away from
 * the viewer (toward -Z) past one landmark per section. Only Opus edits this file.
 */

export const MARK_HEIGHT = 3.6;
export const MARK_SCALE = MARK_HEIGHT / MARK_HEIGHT_PX;
export const MARK_YAW = -0.42;
/** Extrusion depths and the blue strokes' forward offset, in logo pixels. */
export const NAVY_DEPTH = 70;
export const BLUE_DEPTH = 40;
export const BLUE_Z = 105;
export const FLOOR_Y = -MARK_HEIGHT / 2 - 0.12;

const UP = new THREE.Vector3(0, 1, 0);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORIGIN = V(0, 0, 0);

/** The second R: the gate behind "What changes". Same pose as the hero R, further down the route. */
export const GATE_AT = V(1.5, 0.3, -62);

/** The hero camera's direction from the R; spot shots of the gate orbit from it so both Rs read alike. */
export const HERO_DIRECTION = V(-0.12, 0.1, 1).normalize();
export const HERO_LOOK = V(0, 0, 0.35);

/** A point in the logo's pixel space, carried into world space exactly as RMark places a mesh at `origin`. */
export function markToWorld(px: number, py: number, pz: number, origin: THREE.Vector3 = ORIGIN) {
  return V((px - MARK_CENTRE.x) * MARK_SCALE, -(py - MARK_CENTRE.y) * MARK_SCALE, pz * MARK_SCALE)
    .applyAxisAngle(UP, MARK_YAW)
    .add(origin);
}

/** The route's way into and out of an R's long blue stroke (the same shape for both Rs). */
function strokeWay(origin: THREE.Vector3) {
  const midZ = BLUE_Z + BLUE_DEPTH / 2;
  const a = markToWorld(LONG_STROKE.from.x, LONG_STROKE.from.y, midZ, origin);
  const b = markToWorld(LONG_STROKE.to.x, LONG_STROKE.to.y, midZ, origin);
  const dir = b.clone().sub(a).normalize();
  const at = (base: THREE.Vector3, k: number, off: [number, number, number] = [0, 0, 0]) =>
    base.clone().addScaledVector(dir, k).add(V(...off));
  return {
    mid: a.clone().lerp(b, 0.5),
    approach: at(a, -4.6, [5.6, -1.7, 3.0]),
    into: [at(a, -2.2, [2.2, -0.5, 1.0]), at(a, -0.6), at(b, 0.8), at(b, 3.2, [1.5, 0.4, -3])],
  };
}

export type Path = { curve: THREE.CatmullRomCurve3; length: number };
const path = (points: THREE.Vector3[]): Path => {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  return { curve, length: curve.getLength() };
};

export type Landmark = { p: THREE.Vector3; s: number };

export type RouteData = Path & {
  /** Distance along the route where it passes through the hero R's long stroke. */
  sMark: number;
  /** The same for the gate R. */
  sGate: number;
  /** The Services lanes replace the route between these two distances. */
  sLanesStart: number;
  sLanesEnd: number;
  sEnd: number;
  lanes: Path[];
  branch: Path;
  ring: THREE.Vector3;
  stops: Landmark[];
  marks: Record<"hero" | "pile" | "lanes" | "gate" | "fork" | "calm" | "end", Landmark>;
};

export const LANE_COUNT = 8;

/** The one route, from the lower left in front of the hero R to its end behind the contact form. */
export function buildRoute(): RouteData {
  const hero = strokeWay(ORIGIN);
  const gate = strokeWay(GATE_AT);

  const pile = V(0.5, -0.7, -23);
  const lanesIn = V(-0.5, -0.8, -31);
  const lanesMid = V(-0.5, -0.8, -39);
  const lanesOut = V(0, -0.9, -47);
  const fork = V(1.0, -0.6, -80);
  const stops = [V(1.0, -0.6, -92), V(1.0, -0.6, -100), V(1.0, -0.6, -108), V(1.0, -0.6, -116)];
  const calm = V(1.6, -0.6, -136);
  const end = V(1.0, -0.5, -152);

  const main = path([
    hero.approach,
    ...hero.into,
    V(6.6, 2.6, -8.5),
    V(4.2, 0.4, -16),
    pile,
    lanesIn,
    lanesMid,
    lanesOut,
    V(-1.1, -3.7, -56.5),
    ...gate.into,
    V(8.2, 2.0, -70.5),
    V(4.8, 0.0, -76.5),
    fork,
    V(1.0, -0.6, -86),
    ...stops,
    V(1.3, -0.6, -126),
    calm,
    V(1.4, -0.6, -144),
    end,
  ]);

  // Arc-length lookup: the distance along the route closest to a point.
  const samples = 4000;
  const pts = main.curve.getSpacedPoints(samples);
  const sOf = (q: THREE.Vector3) => {
    let best = Infinity;
    let at = 0;
    pts.forEach((p, i) => {
      const d = p.distanceToSquared(q);
      if (d < best) {
        best = d;
        at = i;
      }
    });
    return (at / samples) * main.length;
  };
  const mark = (p: THREE.Vector3): Landmark => ({ p, s: sOf(p) });

  const lanes = Array.from({ length: LANE_COUNT }, (_, i) => {
    const off = (i - (LANE_COUNT - 1) / 2) * 0.62;
    return path([
      lanesIn,
      V(lanesIn.x + off * 0.4, -0.8, -34.5),
      V(lanesMid.x + off, -0.8, -39),
      V(lanesOut.x + off * 0.4, -0.85, -43.5),
      lanesOut,
    ]);
  });

  const branch = path([fork, V(2.4, -0.8, -82.2), V(4.2, -1.0, -83.8), V(6.0, -1.15, -84.8)]);
  const ring = branch.curve.getPointAt(1).clone().add(branch.curve.getTangentAt(1).multiplyScalar(0.36));

  return {
    ...main,
    sMark: sOf(hero.mid),
    sGate: sOf(gate.mid),
    sLanesStart: sOf(lanesIn),
    sLanesEnd: sOf(lanesOut),
    sEnd: main.length,
    lanes,
    branch,
    ring,
    stops: stops.map(mark),
    marks: {
      hero: mark(hero.mid),
      pile: mark(pile),
      lanes: mark(lanesMid),
      gate: { p: GATE_AT.clone().add(HERO_LOOK), s: sOf(gate.mid) },
      fork: mark(fork),
      calm: mark(calm),
      end: { p: end, s: main.length },
    },
  };
}

// ── Camera ─────────────────────────────────────────────────────

type Vec = [number, number, number];
export type Target = keyof RouteData["marks"] | "stop";

/**
 * How the camera frames the page at one keyframe.
 *  - anchor: frame the hero R inside the hero's mark box (the box the poster image fills).
 *    orbit / lift turn the camera around the R (radians), so it shows its depth as the page moves.
 *  - spot: look at a landmark from `offset` (camera position relative to it). "stop" is the
 *    Process stop on screen. sx / sy shift the picture's centre (NDC units) into the space the
 *    section's layout leaves empty. `narrow` overrides phones and tall windows.
 */
export type Cam =
  | { kind: "anchor"; orbit?: number; lift?: number }
  | {
      kind: "spot";
      target: Target;
      offset: Vec;
      look?: Vec;
      fov?: number;
      sx: number;
      sy: number;
      narrow?: { offset?: Vec; fov?: number; sx?: number; sy?: number };
      /** Centre the landmark on this page element instead (`data-rc-target`), tracking it as the page scrolls. */
      follow?: string;
    };

/**
 * A keyframe sits at a section's start plus `frac` of the way to the next
 * section's start. Between keyframes the camera eases (smoothstep) or moves
 * at an even pace ("linear", for flight waypoints). Two equal keyframes in
 * a row hold the shot while that part of the section is read.
 */
export type Key = { at: SectionId; frac: number; cam: Cam; ease?: "smooth" | "linear" };

/** Camera offset from an R that matches the hero view, turned by yaw and pitch (radians). */
function around(dist: number, yaw: number, pitch: number): Vec {
  const d = HERO_DIRECTION.clone().applyAxisAngle(UP, yaw);
  const right = new THREE.Vector3().crossVectors(UP, d).normalize();
  d.applyAxisAngle(right, -pitch).multiplyScalar(dist);
  return [d.x, d.y, d.z];
}

const spot = (
  target: Target,
  offset: Vec,
  sx: number,
  sy: number,
  more: Partial<Extract<Cam, { kind: "spot" }>> = {},
): Cam => ({ kind: "spot", target, offset, sx, sy, ...more });

// Desktop shift targets come from each section's layout (PLAN.md section 3):
// Problem leaves the left column under its heading empty, Services the space
// right of its heading, Comparison columns 8 to 12, Scoping the gap between
// its two cards, Process columns 6 to 12.
// The pile sits in the empty column under the Problem heading and drifts up
// with the page while the list is read, so the heading never scrolls over it.
const PILE_IN = spot("pile", [3, 3.4, 12], -0.5, -0.76, { look: [0, 0.3, 0] });
const PILE_OUT = spot("pile", [3, 3.4, 12], -0.5, -0.02, { look: [0, 0.3, 0] });
const LANES = spot("lanes", [2.2, 6.5, 13], 0.48, 0.4, { look: [0, 0, -1] });
const GATE = spot("gate", around(15, -0.32, 0.1), 0.5, 0.0, { fov: 30 });
const FORK = spot("fork", [-0.4, 4.2, 9], 0.15, 0.1, { look: [0.6, -0.3, -5] });
const STOP = spot("stop", [0.9, 3.0, 7.5], 0.4, 0.02, { look: [0, 0, -3] });
const CALM = spot("calm", [-3, 3.2, 9.5], 0.42, 0.36, { look: [0, 0, -4] });
// The route arrives from the lower right, behind the form, and ends right behind its centre.
const END = spot("end", [-2.5, 1.6, 7.5], 0.43, 0, { follow: "contact-form" });

export const KEYS: readonly Key[] = [
  { at: "top", frac: 0, cam: { kind: "anchor" } },
  // Leaving the hero, the R scrolls up with its box and turns to show its depth...
  { at: "top", frac: 0.6, cam: { kind: "anchor", orbit: 0.45, lift: 0.18 }, ease: "linear" },
  // ...then the camera rises past it and settles on the pile of loose work.
  { at: "problem", frac: 0, cam: PILE_IN, ease: "linear" },
  { at: "problem", frac: 0.45, cam: PILE_OUT },
  { at: "services", frac: 0, cam: LANES },
  { at: "systems", frac: 0.2, cam: LANES },
  // The Systems panel covers the screen (the canvas pauses) while the camera moves on to the gate.
  { at: "outcomes", frac: 0, cam: GATE },
  { at: "outcomes", frac: 0.45, cam: GATE },
  { at: "scoping", frac: 0, cam: FORK },
  { at: "scoping", frac: 0.4, cam: FORK },
  // Process: the camera follows the step on screen from stop to stop, then moves on under the consultation card.
  { at: "process", frac: 0, cam: STOP },
  { at: "process", frac: 0.55, cam: STOP },
  { at: "commitments", frac: 0, cam: CALM },
  { at: "commitments", frac: 0.5, cam: CALM },
  { at: "contact", frac: 0, cam: END },
];
