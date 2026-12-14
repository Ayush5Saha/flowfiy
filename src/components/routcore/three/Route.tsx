"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RouteData } from "./world";
import { entrance } from "./timing";

const RADIAL = 12;
/** How far past the camera's place on the route the line is drawn. */
export const DRAW_AHEAD = 20;

/** The distance along the route drawn so far: in from nothing to just past the R during the entrance, then ahead of the camera. */
export function drawnTo(route: RouteData, elapsed: number, cameraS: number) {
  return Math.max(entrance(elapsed) * (route.sMark + 16), cameraS + DRAW_AHEAD);
}

/**
 * The blue route: a thin core tube with a soft glow tube around it. It draws
 * itself in, then keeps ahead of the camera. Between the Services junctions
 * the main line is hidden: the lanes (Lanes.tsx) carry the route there.
 */
export function Route({ route, cameraS }: { route: RouteData; cameraS: { current: number } }) {
  const tubular = Math.round(route.length * 9);

  const geos = useMemo(() => {
    const core = new THREE.TubeGeometry(route.curve, tubular, 0.035, RADIAL, false);
    const glow = new THREE.TubeGeometry(route.curve, tubular, 0.12, RADIAL, false);
    const per = RADIAL * 6;
    const from = Math.floor((route.sLanesStart / route.length) * tubular) * per;
    const to = Math.ceil((route.sLanesEnd / route.length) * tubular) * per;
    for (const g of [core, glow]) {
      g.clearGroups();
      g.addGroup(0, from, 0);
      g.addGroup(from, to - from, 1);
      g.addGroup(to, Infinity, 0);
    }
    return { core, glow };
  }, [route, tubular]);

  const mats = useMemo(() => {
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    return {
      core: [new THREE.MeshBasicMaterial({ color: "#2E9CFF", toneMapped: false }), hidden],
      glow: [
        new THREE.MeshBasicMaterial({
          color: "#45B0FF",
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          toneMapped: false,
        }),
        hidden,
      ],
    };
  }, []);

  useFrame(({ clock }) => {
    const frac = Math.min(1, drawnTo(route, clock.elapsedTime, cameraS.current) / route.length);
    const count = Math.floor(frac * tubular) * RADIAL * 6;
    geos.core.setDrawRange(0, count);
    geos.glow.setDrawRange(0, count);
  });

  return (
    <group>
      <mesh geometry={geos.core} material={mats.core} frustumCulled={false} />
      <mesh geometry={geos.glow} material={mats.glow} frustumCulled={false} />
    </group>
  );
}
