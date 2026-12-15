"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { MARK_BLUE_PATHS, MARK_CENTRE, MARK_NAVY_PATHS } from "./markPaths";
import { BLUE_DEPTH, BLUE_Z, MARK_SCALE, MARK_YAW, NAVY_DEPTH } from "./world";
import type { Quality } from "../motion/quality";

function shapesFrom(paths: readonly string[]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
  const data = new SVGLoader().parse(svg);
  return data.paths.flatMap((p) => p.toShapes());
}

function extrude(shapes: THREE.Shape[], depth: number, z: number) {
  const geos = shapes.map((shape) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 6,
      bevelSize: 5,
      bevelSegments: 6,
      curveSegments: 24,
    });
    g.translate(-MARK_CENTRE.x, -MARK_CENTRE.y, z);
    return g;
  });
  return geos;
}

let geometry: { navy: THREE.ExtrudeGeometry[]; blue: THREE.ExtrudeGeometry[] } | null = null;
/** Built once and shared by every R on the page. */
const markGeometry = () =>
  (geometry ??= {
    navy: extrude(shapesFrom(MARK_NAVY_PATHS), NAVY_DEPTH, 0),
    blue: extrude(shapesFrom(MARK_BLUE_PATHS), BLUE_DEPTH, BLUE_Z),
  });

let bounds: THREE.Box3 | null = null;
/** The R's extent in its own (logo pixel) space, front bevel included. Cards use it to stay clear of the letter. */
export const markBounds = () => {
  if (bounds) return bounds;
  const { navy, blue } = markGeometry();
  const box = new THREE.Box3();
  for (const g of [...navy, ...blue]) {
    g.computeBoundingBox();
    box.union(g.boundingBox!);
  }
  return (bounds = box);
};

/** The R's slow sway, shared with the cards so their clearance tracks the letter exactly. */
export const markYaw = (t: number) => MARK_YAW + Math.sin(t * 0.3) * 0.04;

/**
 * The Routcore R, extruded: a navy letterform with the two blue route strokes
 * floating on their own plane in front. `position` places a second R (the gate);
 * `cameraS` and `nearS` hide it while the camera is far away along the route.
 */
export function RMark({
  quality,
  poster = false,
  position,
  shadows = true,
  cameraS,
  nearS,
  near = 60,
}: {
  quality: Quality;
  poster?: boolean;
  position?: THREE.Vector3;
  shadows?: boolean;
  cameraS?: { current: number };
  nearS?: number;
  near?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const full = quality === "full";
  const { navy, blue } = markGeometry();

  const materials = useMemo(() => {
    if (full) {
      return {
        navy: new THREE.MeshPhysicalMaterial({
          color: "#0B1F3B",
          roughness: 0.28,
          metalness: 0.15,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
        }),
        blue: new THREE.MeshPhysicalMaterial({
          color: "#0A6ED8",
          emissive: "#0A4FA8",
          emissiveIntensity: 0.22,
          roughness: 0.24,
          metalness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
          envMapIntensity: 0.55,
        }),
      };
    }
    return {
      navy: new THREE.MeshStandardMaterial({ color: "#0B1F3B", roughness: 0.3, metalness: 0.2 }),
      blue: new THREE.MeshStandardMaterial({
        color: "#0A6ED8",
        emissive: "#0A4FA8",
        emissiveIntensity: 0.22,
        roughness: 0.26,
        envMapIntensity: 0.55,
      }),
    };
  }, [full]);

  useFrame(({ clock }) => {
    if (!group.current || poster) return;
    if (cameraS && nearS !== undefined) {
      group.current.visible = Math.abs(cameraS.current - nearS) < near;
      if (!group.current.visible) return;
    }
    group.current.rotation.y = markYaw(clock.elapsedTime);
  });

  const cast = full && shadows;
  return (
    <group ref={group} position={position} scale={[MARK_SCALE, -MARK_SCALE, MARK_SCALE]} rotation={[0, MARK_YAW, 0]}>
      {navy.map((g, i) => (
        <mesh key={`n${i}`} geometry={g} material={materials.navy} castShadow={cast} receiveShadow={cast} />
      ))}
      {blue.map((g, i) => (
        <mesh key={`b${i}`} geometry={g} material={materials.blue} castShadow={cast} />
      ))}
    </group>
  );
}
