"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RouteData } from "./world";
import type { Quality } from "../motion/quality";
import { scene, SECTION_ORDER } from "../motion/store";
import { DRAW_AHEAD } from "./Route";

/** 0 to 1 as the drawn line reaches a landmark at distance `s`, so landmarks grow in with the route instead of waiting in the distance. */
const reach = (cameraS: number, s: number) => THREE.MathUtils.smoothstep(cameraS + DRAW_AHEAD - s, 0, 6);

/** The lanes sit just behind the Problem pile, so they only fade in once the camera leaves the pile for Services. */
const laneFade = (route: RouteData, cameraS: number) => {
  const from = route.marks.pile.s;
  return THREE.MathUtils.smoothstep(cameraS, from + 1, from + 0.5 * (route.marks.lanes.s - from));
};

const BLUE = new THREE.Color("#2E9CFF");
const PALE = new THREE.Color("#A9BCCD");
const GREY = "#9AABBB";
/** Landmarks further than this along the route from the camera are not drawn (fog hides them anyway). */
const NEAR = 60;

const damp = (from: number, to: number, dt: number, rate = 6) => THREE.MathUtils.damp(from, to, rate, dt);

/**
 * Services: the route splits into one lane per service area between two
 * junctions. The area picked in the tabs carries the route, in blue; the
 * other lanes stay pale.
 */
export function Lanes({ route, cameraS, quality }: { route: RouteData; cameraS: { current: number }; quality: Quality }) {
  const group = useRef<THREE.Group>(null);
  const lanes = useMemo(
    () =>
      route.lanes.map((lane) => ({
        core: new THREE.TubeGeometry(lane.curve, 80, 0.024, 8, false),
        glow: quality === "full" ? new THREE.TubeGeometry(lane.curve, 80, 0.1, 8, false) : null,
        coreMat: new THREE.MeshBasicMaterial({ color: PALE.clone(), transparent: true, opacity: 0.6, toneMapped: false }),
        glowMat: new THREE.MeshBasicMaterial({
          color: "#45B0FF",
          transparent: true,
          opacity: 0,
          depthWrite: false,
          toneMapped: false,
        }),
        k: 0,
      })),
    [route, quality],
  );

  useFrame((_, dt) => {
    const fade = laneFade(route, cameraS.current);
    const near = fade > 0.001 && Math.abs(cameraS.current - (route.sLanesStart + route.sLanesEnd) / 2) < NEAR;
    if (group.current) group.current.visible = near;
    if (!near) return;
    const active = scene.activeLane ?? 0;
    lanes.forEach((lane, i) => {
      lane.k = damp(lane.k, i === active ? 1 : 0, dt);
      lane.coreMat.color.lerpColors(PALE, BLUE, lane.k);
      lane.coreMat.opacity = (0.6 + 0.4 * lane.k) * fade;
      lane.glowMat.opacity = 0.14 * lane.k * fade;
    });
  });

  return (
    <group ref={group}>
      {lanes.map((lane, i) => (
        <group key={i}>
          <mesh geometry={lane.core} material={lane.coreMat} />
          {lane.glow && <mesh geometry={lane.glow} material={lane.glowMat} />}
        </group>
      ))}
    </group>
  );
}

/** Scoping: a grey branch leaves the route and ends in a ring: the work that stays with your team. */
export function Fork({ route, cameraS }: { route: RouteData; cameraS: { current: number } }) {
  const group = useRef<THREE.Group>(null);
  const ringMesh = useRef<THREE.Mesh>(null);
  const { tube, ringQuat, mat } = useMemo(() => {
    const tangent = route.branch.curve.getTangentAt(1);
    return {
      tube: new THREE.TubeGeometry(route.branch.curve, 48, 0.026, 8, false),
      ringQuat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent),
      mat: new THREE.MeshStandardMaterial({ color: GREY, roughness: 0.5 }),
    };
  }, [route]);

  useFrame(() => {
    if (!group.current) return;
    const grow = reach(cameraS.current, route.marks.fork.s + 4);
    group.current.visible = grow > 0.001 && Math.abs(cameraS.current - route.marks.fork.s) < NEAR;
    ringMesh.current?.scale.setScalar(Math.max(0.001, grow));
  });

  return (
    <group ref={group}>
      <mesh geometry={tube} material={mat} />
      <mesh ref={ringMesh} position={route.ring} quaternion={ringQuat} material={mat}>
        <torusGeometry args={[0.34, 0.045, 12, 48]} />
      </mesh>
    </group>
  );
}

/**
 * Process: four rings on the route, one per step. Steps already passed are
 * blue; the step on screen also glows and breathes.
 */
export function Stops({ route, cameraS }: { route: RouteData; cameraS: { current: number } }) {
  const group = useRef<THREE.Group>(null);
  const process = SECTION_ORDER.indexOf("process");
  const stops = useMemo(
    () =>
      route.stops.map(() => ({
        ring: new THREE.MeshBasicMaterial({ color: PALE.clone(), toneMapped: false }),
        node: new THREE.MeshBasicMaterial({ color: PALE.clone(), toneMapped: false }),
        halo: new THREE.MeshBasicMaterial({
          color: "#45B0FF",
          transparent: true,
          opacity: 0,
          depthWrite: false,
          toneMapped: false,
        }),
        k: 0,
        h: 0,
        mesh: null as THREE.Mesh | null,
        group: null as THREE.Group | null,
      })),
    [route],
  );

  useFrame(({ clock }, dt) => {
    const near = Math.abs(cameraS.current - route.stops[1].s) < NEAR + 20;
    if (group.current) group.current.visible = near;
    if (!near) return;
    // Lit from when the Process heading comes into view (the rail shows step 1 then), all lit once it has gone.
    const y = window.scrollY;
    const vh = window.innerHeight;
    const from = scene.starts.process;
    const past = scene.starts.commitments;
    const step =
      from === undefined || y < from - 0.6 * vh
        ? scene.index > process
          ? route.stops.length
          : -1
        : past !== undefined && y > past - 0.5 * vh
          ? route.stops.length
          : scene.step;
    stops.forEach((stop, i) => {
      const grow = reach(cameraS.current, route.stops[i].s);
      if (stop.group) {
        stop.group.scale.setScalar(Math.max(0.001, grow));
        stop.group.visible = grow > 0.001;
      }
      stop.k = damp(stop.k, i <= step ? 1 : 0, dt);
      stop.h = damp(stop.h, i === step ? 1 : 0, dt);
      stop.ring.color.lerpColors(PALE, BLUE, stop.k);
      stop.node.color.lerpColors(PALE, BLUE, stop.k);
      stop.halo.opacity = stop.h * (0.16 + 0.06 * Math.sin(clock.elapsedTime * 2.4));
      if (stop.mesh) stop.mesh.scale.setScalar(1 + stop.h * 0.12 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 2.4)));
    });
  });

  return (
    <group ref={group}>
      {route.stops.map((stop, i) => (
        <group
          key={i}
          position={stop.p}
          ref={(g) => {
            stops[i].group = g;
          }}
        >
          <mesh
            ref={(m) => {
              stops[i].mesh = m;
            }}
            material={stops[i].ring}
          >
            <torusGeometry args={[0.5, 0.03, 12, 64]} />
          </mesh>
          <mesh material={stops[i].halo}>
            <torusGeometry args={[0.5, 0.11, 12, 64]} />
          </mesh>
          <mesh material={stops[i].node}>
            <sphereGeometry args={[0.075, 16, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

let glowTexture: THREE.CanvasTexture | null = null;
/** A soft radial falloff, drawn once: the light the end node throws around the form card. */
function glowMap() {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 10; i++) {
    const r = i / 10;
    grad.addColorStop(r, `rgba(255,255,255,${(Math.pow(1 - r, 1.3)).toFixed(3)})`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

/**
 * Contact: the route ends in a glowing node right behind the form card. A
 * large soft glow, shaped like the card, bleeds out around its edges and
 * tints the frosted card from behind. It comes up as the camera arrives.
 */
export function EndNode({ route, cameraS }: { route: RouteData; cameraS: { current: number } }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const glow = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowMap(),
        color: "#45B0FF",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [],
  );
  const mats = useMemo(
    () => ({
      node: new THREE.MeshBasicMaterial({ color: "#1592F5", toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({
        color: "#45B0FF",
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        toneMapped: false,
      }),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const grow = reach(cameraS.current, route.marks.end.s);
    if (group.current) {
      group.current.visible = grow > 0.001;
      group.current.scale.setScalar(Math.max(0.001, grow));
    }
    if (halo.current) halo.current.scale.setScalar(1 + 0.12 * Math.sin(clock.elapsedTime * 1.8));
    const s = route.marks.end.s;
    glow.opacity = 0.95 * THREE.MathUtils.smoothstep(cameraS.current, s - 8, s - 1) * (1 + 0.05 * Math.sin(clock.elapsedTime * 1.2));
  });

  return (
    <group ref={group} position={route.marks.end.p}>
      <mesh material={mats.node}>
        <sphereGeometry args={[0.2, 24, 16]} />
      </mesh>
      <mesh ref={halo} material={mats.halo}>
        <sphereGeometry args={[0.55, 24, 16]} />
      </mesh>
      <sprite material={glow} scale={[5.6, 6.8, 1]} renderOrder={-1} />
    </group>
  );
}

/**
 * Small beads of light running along the route after the hero, so work is
 * always visibly moving. Through the Services junction they take the active
 * lane; a few grey ones peel off along the Scoping branch.
 */
export function Beads({ route, cameraS, quality }: { route: RouteData; cameraS: { current: number }; quality: Quality }) {
  const count = quality === "full" ? 44 : 26;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const side = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }), []);
  const start = route.sMark + 10;
  const span = route.sEnd - start;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const cs = cameraS.current;
    const drawn = cs + DRAW_AHEAD;
    const lane = route.lanes[scene.activeLane ?? 0];
    const lanes = laneFade(route, cs);
    if (mesh.current) {
      for (let i = 0; i < count; i++) {
        const s = start + ((i / count) * span + t * 1.5) % span;
        let scale = 0;
        if (s < drawn && Math.abs(s - cs) < 55) {
          const inLanes = s > route.sLanesStart && s < route.sLanesEnd;
          if (inLanes) {
            lane.curve.getPointAt((s - route.sLanesStart) / (route.sLanesEnd - route.sLanesStart), tmp.p);
          } else {
            route.curve.getPointAt(s / route.length, tmp.p);
          }
          scale = Math.min(1, (route.sEnd - s) / 2) * (inLanes ? lanes : 1);
        }
        tmp.s.setScalar(scale);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        mesh.current.setMatrixAt(i, tmp.m);
      }
      mesh.current.instanceMatrix.needsUpdate = true;
    }
    if (side.current) {
      const near = Math.abs(cs - route.marks.fork.s) < 25 && reach(cs, route.marks.fork.s + 4) > 0.5;
      for (let i = 0; i < 3; i++) {
        const u = (i / 3 + t * 0.12) % 1;
        route.branch.curve.getPointAt(u, tmp.p);
        tmp.s.setScalar(near ? Math.min(1, (1 - u) * 6) : 0);
        tmp.m.compose(tmp.p, tmp.q, tmp.s);
        side.current.setMatrixAt(i, tmp.m);
      }
      side.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.06, 12, 8]} />
        <meshBasicMaterial color="#5DB8FF" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={side} args={[undefined, undefined, 3]} frustumCulled={false}>
        <sphereGeometry args={[0.055, 12, 8]} />
        <meshBasicMaterial color={GREY} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
