"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MARK_SCALE, type RouteData } from "./world";
import { markBounds, markYaw } from "./RMark";
import type { Quality } from "../motion/quality";
import { entrance } from "./timing";

/** Real kinds of work Routcore systems handle. Labels only, no figures. */
const LABELS = ["Invoice", "Purchase order", "WhatsApp message", "Joining form", "Daily report", "Payment reminder"];

const SPAN_BEFORE = 7;
const SPAN_AFTER = 9;
const SPEED = 0.42;
const LIFT = 0.55;
const UP = new THREE.Vector3(0, 1, 0);

const textures = new Map<string, THREE.CanvasTexture>();

/** A card face drawn in the page font: loose (grey header) or done (blue header and a tick). Cached per label and state. */
function cardTexture(label: string, done: boolean) {
  const key = `${label}|${done}`;
  const hit = textures.get(key);
  if (hit) return hit;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = 240;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FFFFFF";
  g.fillRect(0, 0, 360, 240);
  g.fillStyle = done ? "#E8F3FE" : "#F3F6F8";
  g.fillRect(0, 0, 360, 46);
  g.fillStyle = "#0B1F3B";
  g.font = `600 22px ${font}`;
  g.fillText(label, 22, 31);
  g.fillStyle = "#D6DFE6";
  for (let i = 0; i < 4; i++) g.fillRect(22, 74 + i * 34, i % 2 ? 200 : 290, 12);
  if (done) {
    g.fillStyle = "#1592F5";
    g.beginPath();
    g.arc(318, 23, 13, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#FFFFFF";
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(311, 23);
    g.lineTo(316, 28);
    g.lineTo(325, 18);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  textures.set(key, t);
  return t;
}

let sharedGeometry: RoundedBoxGeometry | null = null;
const cardGeometry = () => (sharedGeometry ??= new RoundedBoxGeometry(1.2, 0.8, 0.025, 4, 0.06));

function useCards(count: number, offset = 0) {
  return useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.6 });
    const cards = Array.from({ length: count }, (_, i) => {
      const label = LABELS[(i + offset) % LABELS.length];
      const loose = cardTexture(label, false);
      const done = cardTexture(label, true);
      const face = new THREE.MeshStandardMaterial({ map: loose, roughness: 0.5 });
      return { loose, done, face, phase: i / count, wobble: (i + offset) * 1.37 };
    });
    return { side, cards };
  }, [count, offset]);
}

/** Deterministic noise in [0, 1), so the pile looks the same on every visit. */
const noise = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Work items riding the route through an R: loose and tumbling before it,
 * flat and ticked after it. Used at the hero R (with the entrance) and at the
 * gate R behind "What changes".
 */
export function WorkCards({
  route,
  quality,
  gateS,
  markAt,
  cameraS,
  withEntrance = false,
  offset = 0,
}: {
  route: RouteData;
  quality: Quality;
  gateS: number;
  /** Where this R stands, so the cards can pass in front of it instead of through it. */
  markAt: THREE.Vector3;
  cameraS: { current: number };
  withEntrance?: boolean;
  offset?: number;
}) {
  const count = quality === "full" ? 8 : 4;
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const p = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => ({ q: new THREE.Vector3(), n: new THREE.Vector3(), a: new THREE.Vector3() }), []);
  const { side, cards } = useCards(count, offset);

  useFrame(({ clock, camera }) => {
    const near = Math.abs(cameraS.current - gateS) < 30;
    if (group.current) group.current.visible = near;
    if (!near) return;
    const t = clock.elapsedTime;
    const appear = withEntrance ? entrance(t - 0.9) : 1;
    const span = SPAN_BEFORE + SPAN_AFTER;
    cards.forEach((card, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const along = (card.phase * span + t * SPEED) % span;
      const s = gateS - SPAN_BEFORE + along;
      route.curve.getPointAt(THREE.MathUtils.clamp(s / route.length, 0, 1), p);
      mesh.position.copy(p).addScaledVector(UP, LIFT);
      mesh.lookAt(camera.position);

      if (s > gateS) {
        if (card.face.map !== card.done) card.face.map = card.done;
      } else {
        if (card.face.map !== card.loose) card.face.map = card.loose;
        mesh.rotateZ(0.35 + Math.sin(t * 0.7 + card.wobble) * 0.25);
        mesh.rotateX(0.25 + Math.sin(t * 0.5 + card.wobble) * 0.15);
      }
      const edge = Math.min(along, span - along);
      const fade = THREE.MathUtils.smoothstep(edge, 0, 1.4);
      const k = (quality === "full" ? 1.12 : 0.9) * fade * appear;
      mesh.scale.setScalar(k);
      mesh.visible = k > 0.01;

      // The route runs along the R's blue stroke, so a card riding it would cut through the
      // letter. Inside the R's outline, hold the card just in front of the strokes, allowing
      // for its tilt; outside, ease it back onto the route.
      const yaw = markYaw(t);
      const box = markBounds();
      v.q.copy(mesh.position).sub(markAt).applyAxisAngle(UP, -yaw);
      const gx = v.q.x / MARK_SCALE;
      const gy = -v.q.y / MARK_SCALE;
      const off = Math.hypot(
        Math.max(box.min.x - gx, 0, gx - box.max.x) * MARK_SCALE,
        Math.max(box.min.y - gy, 0, gy - box.max.y) * MARK_SCALE,
      );
      const reach = Math.hypot(0.6, 0.4) * k;
      const w = 1 - THREE.MathUtils.smoothstep(off, reach, reach + 0.6);
      if (w > 0) {
        v.n.set(0, 0, 1).applyAxisAngle(UP, yaw);
        const depth =
          Math.abs(v.a.set(1, 0, 0).applyQuaternion(mesh.quaternion).dot(v.n)) * 0.6 * k +
          Math.abs(v.a.set(0, 1, 0).applyQuaternion(mesh.quaternion).dot(v.n)) * 0.4 * k +
          Math.abs(v.a.set(0, 0, 1).applyQuaternion(mesh.quaternion).dot(v.n)) * 0.0125 * k;
        const need = box.max.z * MARK_SCALE + depth + 0.06 - v.q.z;
        if (need > 0) mesh.position.addScaledVector(v.n, need * w);
      }
    });
  });

  return (
    <group ref={group}>
      {cards.map((card, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={cardGeometry()}
          material={[side, side, side, side, card.face, side]}
          castShadow={quality === "full" && withEntrance}
        />
      ))}
    </group>
  );
}

/**
 * Problem: work piling up. Loose cards jammed along a short stretch of the
 * route, tilted every which way and fidgeting in place, going nowhere.
 */
export function WorkPile({ route, quality, cameraS }: { route: RouteData; quality: Quality; cameraS: { current: number } }) {
  const count = quality === "full" ? 11 : 6;
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const { side, cards } = useCards(count, 2);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), tan: new THREE.Vector3(), side: new THREE.Vector3() }), []);
  const sPile = route.marks.pile.s;

  const places = useMemo(
    () =>
      cards.map((_, i) => ({
        s: sPile - 3.4 + (6.8 * i) / Math.max(1, count - 1) + (noise(i, 1) - 0.5) * 0.6,
        sideways: (noise(i, 2) - 0.5) * 1.6,
        lift: 0.35 + noise(i, 3) * 0.9,
        rz: (noise(i, 4) - 0.5) * 1.4,
        rx: (noise(i, 5) - 0.5) * 0.9,
        ry: (noise(i, 6) - 0.5) * 0.8,
      })),
    [cards, count, sPile],
  );

  useFrame(({ clock, camera }) => {
    const near = Math.abs(cameraS.current - sPile) < 45;
    if (group.current) group.current.visible = near;
    if (!near) return;
    const t = clock.elapsedTime;
    places.forEach((pl, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      const u = THREE.MathUtils.clamp(pl.s / route.length, 0, 1);
      route.curve.getPointAt(u, tmp.p);
      route.curve.getTangentAt(u, tmp.tan);
      tmp.side.crossVectors(tmp.tan, UP).normalize();
      mesh.position.copy(tmp.p).addScaledVector(tmp.side, pl.sideways).addScaledVector(UP, pl.lift);
      mesh.lookAt(camera.position);
      const fidget = Math.sin(t * 1.9 + i * 2.1) * 0.05;
      mesh.rotateZ(pl.rz + fidget);
      mesh.rotateX(pl.rx);
      mesh.rotateY(pl.ry + Math.sin(t * 1.3 + i) * 0.04);
      mesh.scale.setScalar(quality === "full" ? 1.05 : 0.9);
    });
  });

  return (
    <group ref={group}>
      {cards.map((card, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={cardGeometry()}
          material={[side, side, side, side, card.face, side]}
        />
      ))}
    </group>
  );
}
