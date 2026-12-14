"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HERO_DIRECTION, HERO_LOOK, KEYS, MARK_HEIGHT, type Cam, type RouteData } from "./world";
import { scene, SECTION_ORDER } from "../motion/store";
import { smoothstep } from "./timing";

/** The hero camera always sits at this distance from the R, so the live R and the poster image match exactly. */
const HERO_DISTANCE = 12;
const FILL = 0.8;
/** The poster is rendered with margin: its mark box is the middle 75% of the image, so the R's tips are never cropped. */
export const POSTER_INNER = 0.75;
const UP = new THREE.Vector3(0, 1, 0);
const DAMPING = 4;

type Shot = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; sx: number; sy: number; s: number };
const makeShot = (): Shot => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, sx: 0, sy: 0, s: 0 });

type Placed = { y: number; cam: Cam; linear: boolean };

const followed = new Map<string, HTMLElement>();
/** The page element a shot follows (cached; looked up again if React replaced it). */
function followEl(name: string) {
  let el = followed.get(name);
  if (!el || !el.isConnected) {
    el = document.querySelector<HTMLElement>(`[data-rc-target="${name}"]`) ?? undefined;
    if (el) followed.set(name, el);
  }
  return el;
}
const LEAD = 0.15;

/** Where each keyframe sits on the page right now, in scroll pixels (sections register their starts in the store). */
function placeKeys(): Placed[] {
  const starts = scene.starts;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const out: Placed[] = [];
  for (const key of KEYS) {
    const start = starts[key.at];
    if (start === undefined) continue;
    // A section's shot is reached while its top is still 15% down the screen, as its heading is read.
    let y = key.at === "top" ? start : start - LEAD * window.innerHeight;
    if (key.frac > 0) {
      let next = max;
      for (let i = SECTION_ORDER.indexOf(key.at) + 1; i < SECTION_ORDER.length; i++) {
        const s = starts[SECTION_ORDER[i]];
        if (s !== undefined) {
          next = s;
          break;
        }
      }
      y += key.frac * Math.max(0, next - start);
    }
    if (out.length && y <= out[out.length - 1].y) y = out[out.length - 1].y + 1;
    out.push({ y, cam: key.cam, linear: key.ease === "linear" });
  }
  return out;
}

/**
 * Drives the camera from the page's scroll position: finds the two keyframes
 * either side of it, blends their shots, then damps toward the result so wheel
 * judder never reaches the picture. Lens shift (an off-centre projection)
 * places the subject in the space a section's layout leaves empty, without
 * changing its perspective.
 */
export function CameraRig({
  route,
  cameraS,
  poster = false,
}: {
  route: RouteData;
  cameraS: MutableRefObject<number>;
  poster?: boolean;
}) {
  const size = useThree((s) => s.size);
  const a = useMemo(makeShot, []);
  const b = useMemo(makeShot, []);
  const goal = useMemo(makeShot, []);
  const current = useRef<Shot | null>(null);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);

  function shotFor(cam: Cam, out: Shot) {
    const vw = size.width;
    const vh = size.height;
    if (cam.kind === "anchor") {
      const box = poster
        ? { cx: vw / 2, cy: vh / 2 + window.scrollY, w: vw * POSTER_INNER, h: vh * POSTER_INNER }
        : scene.anchor ?? { cx: vw * 0.72, cy: vh * 0.55, w: vw * 0.4, h: vh * 0.6 };
      const cyScreen = box.cy - window.scrollY;
      const markPx = FILL * Math.min(box.w, box.h);
      const frameH = (MARK_HEIGHT * vh) / markPx;
      out.fov = THREE.MathUtils.radToDeg(2 * Math.atan(frameH / (2 * HERO_DISTANCE)));
      out.look.copy(HERO_LOOK);
      dir.copy(HERO_DIRECTION).applyAxisAngle(UP, cam.orbit ?? 0);
      right.crossVectors(UP, dir).normalize();
      dir.applyAxisAngle(right, -(cam.lift ?? 0));
      out.pos.copy(HERO_LOOK).addScaledVector(dir, HERO_DISTANCE);
      out.sx = (2 * box.cx) / vw - 1;
      out.sy = 1 - (2 * cyScreen) / vh;
      out.s = route.sMark;
      return out;
    }
    const mark =
      cam.target === "stop"
        ? route.stops[THREE.MathUtils.clamp(scene.step, 0, route.stops.length - 1)]
        : route.marks[cam.target];
    const narrow = vw / vh < 0.85;
    const off = narrow ? cam.narrow?.offset : undefined;
    const k = narrow && !off ? 1.25 : 1;
    const o = off ?? cam.offset;
    out.pos.set(mark.p.x + o[0] * k, mark.p.y + o[1] * k, mark.p.z + o[2] * k);
    out.look.copy(mark.p);
    if (cam.look) out.look.add(dir.set(cam.look[0], cam.look[1], cam.look[2]));
    out.fov = narrow ? cam.narrow?.fov ?? 44 : cam.fov ?? 32;
    out.sx = narrow ? cam.narrow?.sx ?? 0 : cam.sx;
    out.sy = narrow ? cam.narrow?.sy ?? 0 : cam.sy;
    const el = cam.follow ? followEl(cam.follow) : undefined;
    if (el) {
      const r = el.getBoundingClientRect();
      out.sx = (2 * (r.left + r.width / 2)) / vw - 1;
      out.sy = 1 - (2 * (r.top + r.height / 2)) / vh;
    }
    out.s = mark.s;
    return out;
  }

  function mix(x: Shot, y: Shot, t: number, out: Shot) {
    out.pos.lerpVectors(x.pos, y.pos, t);
    out.look.lerpVectors(x.look, y.look, t);
    out.fov = THREE.MathUtils.lerp(x.fov, y.fov, t);
    out.sx = THREE.MathUtils.lerp(x.sx, y.sx, t);
    out.sy = THREE.MathUtils.lerp(x.sy, y.sy, t);
    out.s = THREE.MathUtils.lerp(x.s, y.s, t);
  }

  useFrame(({ camera }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const keys = poster ? [] : placeKeys();
    const y = window.scrollY;

    if (keys.length === 0) {
      shotFor({ kind: "anchor" }, goal);
    } else {
      let i = -1;
      while (i + 1 < keys.length && keys[i + 1].y <= y) i++;
      if (i < 0) shotFor(keys[0].cam, goal);
      else if (i === keys.length - 1) shotFor(keys[i].cam, goal);
      else {
        const k0 = keys[i];
        const k1 = keys[i + 1];
        const raw = THREE.MathUtils.clamp((y - k0.y) / (k1.y - k0.y), 0, 1);
        shotFor(k0.cam, a);
        shotFor(k1.cam, b);
        mix(a, b, k0.linear ? raw : smoothstep(raw), goal);
      }
    }

    if (!current.current || poster) {
      current.current = makeShot();
      mix(goal, goal, 0, current.current);
    } else {
      const k = 1 - Math.exp(-DAMPING * Math.min(dt, 0.1));
      mix(current.current, goal, k, current.current);
    }
    const c = current.current;
    cam.position.copy(c.pos);
    cam.lookAt(c.look);
    cam.fov = c.fov;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -c.sx;
    cam.projectionMatrix.elements[9] = -c.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cameraS.current = c.s;
  });

  return null;
}
