"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RMark } from "./RMark";
import { Route } from "./Route";
import { WorkCards, WorkPile } from "./WorkCards";
import { Beads, EndNode, Fork, Lanes, Stops } from "./Landmarks";
import { CameraRig } from "./CameraRig";
import { buildRoute, FLOOR_Y, GATE_AT } from "./world";
import { entrance } from "./timing";
import { scene, SCENE_READY_EVENT } from "../motion/store";
import type { Quality } from "../motion/quality";

/** The hero R stands at the world origin. */
const HERO_AT = new THREE.Vector3(0, 0, 0);

/**
 * Gets the scene ready before the first frame, one step per task so no single
 * task blocks the page for long: studio reflections from three's procedural
 * room (nothing downloaded, so the CSP stays as it is), then every shader
 * compiled in the background. The hero shows its matching poster until then.
 */
function Prepare({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const threeScene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let cancelled = false;
    let env: THREE.Texture | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    const step = (fn: () => void) => window.setTimeout(() => !cancelled && fn(), 0);
    const t = step(() => {
      pmrem = new THREE.PMREMGenerator(gl);
      env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      threeScene.environment = env;
      threeScene.environmentIntensity = 0.9;
      step(() => {
        gl.compileAsync(threeScene, camera)
          .catch(() => undefined)
          .then(() => !cancelled && onReady());
      });
    });
    return () => {
      cancelled = true;
      window.clearTimeout(t);
      threeScene.environment = null;
      env?.dispose();
      pmrem?.dispose();
    };
  }, [gl, threeScene, camera, onReady]);
  return null;
}

/** A soft shadow under the R, faded in with the entrance. */
function Floor() {
  const mat = useMemo(() => new THREE.ShadowMaterial({ opacity: 0 }), []);
  useFrame(({ clock }) => {
    mat.opacity = 0.09 * entrance(clock.elapsedTime);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={FLOOR_Y} receiveShadow material={mat}>
      <planeGeometry args={[60, 60]} />
    </mesh>
  );
}

/** Steps the pixel ratio down when frames drop, and back up when there is headroom. */
function FrameGovernor({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ time: 0, frames: 0, dpr: Math.min(max, typeof window === "undefined" ? 1 : window.devicePixelRatio) });
  useFrame((_, dt) => {
    if (dt > 0.5) return;
    const a = acc.current;
    a.time += dt;
    a.frames += 1;
    if (a.time < 2) return;
    const fps = a.frames / a.time;
    if (fps < 45 && a.dpr > 1) {
      a.dpr = Math.max(1, a.dpr - 0.25);
      setDpr(a.dpr);
    } else if (fps > 58 && a.dpr < max && a.dpr < window.devicePixelRatio) {
      a.dpr = Math.min(max, a.dpr + 0.25);
      setDpr(a.dpr);
    }
    a.time = 0;
    a.frames = 0;
  });
  return null;
}

/** Tells the page the R is on screen, so the hero can drop its poster image. */
function ReadySignal() {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 3 && !scene.ready) {
      scene.ready = true;
      window.dispatchEvent(new Event(SCENE_READY_EVENT));
    }
  });
  return null;
}

export default function RouteCanvas({
  quality,
  visible,
  poster = false,
}: {
  quality: Quality;
  visible: boolean;
  poster?: boolean;
}) {
  const route = useMemo(buildRoute, []);
  const cameraS = useRef(route.sMark);
  const full = quality === "full";
  const maxDpr = full ? 1.75 : 1.5;
  const [prepared, setPrepared] = useState(false);
  const onPrepared = useMemo(() => () => setPrepared(true), []);

  useEffect(() => () => {
    scene.ready = false;
  }, []);

  return (
    <Canvas
      dpr={[1, poster ? 2 : maxDpr]}
      shadows={full && !poster ? "percentage" : false}
      frameloop={visible && prepared ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: poster }}
      camera={{ fov: 30, near: 0.1, far: 400, position: [0, 0, 12] }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        // Each shader check is a blocking GPU round trip; keep them for development only.
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      }}
    >
      {/* Atmospheric depth: distant parts of the route fade into the page's light ground. */}
      {!poster && <fog attach="fog" args={["#EEF3F8", 18, 46]} />}
      <Prepare onReady={onPrepared} />
      <directionalLight
        position={[-5, 8, 7]}
        intensity={2}
        castShadow={full && !poster}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={10}
        shadow-bias={-0.0005}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[6, 3, -6]} intensity={1.2} color="#9FD0FF" />
      <hemisphereLight args={["#FFFFFF", "#D6E4EF", 0.45]} />

      <RMark quality={quality} poster={poster} />
      {!poster && (
        <>
          <Route route={route} cameraS={cameraS} />
          <WorkCards route={route} quality={quality} gateS={route.sMark} markAt={HERO_AT} cameraS={cameraS} withEntrance />
          <WorkPile route={route} quality={quality} cameraS={cameraS} />
          <Lanes route={route} cameraS={cameraS} quality={quality} />
          <RMark quality={quality} position={GATE_AT} shadows={false} cameraS={cameraS} nearS={route.sGate} near={35} />
          <WorkCards route={route} quality={quality} gateS={route.sGate} markAt={GATE_AT} cameraS={cameraS} offset={3} />
          <Fork route={route} cameraS={cameraS} />
          <Stops route={route} cameraS={cameraS} />
          <EndNode route={route} cameraS={cameraS} />
          <Beads route={route} cameraS={cameraS} quality={quality} />
        </>
      )}
      {full && !poster && <Floor />}

      <CameraRig route={route} cameraS={cameraS} poster={poster} />
      {!poster && <FrameGovernor max={maxDpr} />}
      <ReadySignal />
    </Canvas>
  );
}
