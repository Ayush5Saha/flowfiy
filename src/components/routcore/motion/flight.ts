import { MARK_BLUE_PATHS, MARK_CENTRE, MARK_NAVY_PATHS } from "../three/markPaths";

const tau = Math.PI * 2;
const smooth = (p: number, start: number, end: number) => {
  const t = Math.min(1, Math.max(0, (p - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

// Sample the actual paths once. Deterministic coordinates let scroll reverse
// the entire camera move, including the last few particles snapping into place.
function sampleMark(ctx: CanvasRenderingContext2D, lite: boolean) {
  const navy = new Path2D(MARK_NAVY_PATHS.join(" "));
  const blue = new Path2D(MARK_BLUE_PATHS.join(" "));
  const spacing = lite ? 9 : 6;
  const dots = [];
  let seed = 712;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 310; y < 786; y += spacing) {
    for (let x = 367; x < 905; x += spacing) {
      const accent = ctx.isPointInPath(blue, x, y);
      if (!accent && !ctx.isPointInPath(navy, x, y)) continue;
      dots.push({
        x: x - MARK_CENTRE.x,
        y: y - MARK_CENTRE.y,
        depth: random(),
        angle: random() * tau,
        size: 0.4 + random() * 0.6,
        radius: 0.45 + random() * 0.75,
        color: accent ? "#38caff" : "#e0f6ff",
      });
    }
  }
  return { dots, spacing };
}

export function createFlight(canvas: HTMLCanvasElement, lite: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  // A breakpoint change can reuse a canvas with the previous pixel ratio.
  // isPointInPath expects unscaled mark coordinates during sampling.
  ctx.resetTransform();
  const { dots, spacing } = sampleMark(ctx, lite);
  let width = 0,
    height = 0,
    unit = 0;
  let progress = 0;

  function render(p: number) {
    progress = p;
    if (!ctx || !width || p < 0.34) return;
    const assemble = smooth(p, 0.62, 0.92);
    const travel = smooth(p, 0.34, 0.85);
    const ringFade = 1 - smooth(p, 0.68, 0.97);
    const time = travel * 2.3;
    const markScale = Math.min(width * 0.62, height * 0.42) / 540;

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height * (0.5 - 0.07 * assemble));
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, unit * 0.45);
    glow.addColorStop(0, "#abefff");
    glow.addColorStop(0.12, "#1989ff");
    glow.addColorStop(0.42, "#0045cf88");
    glow.addColorStop(1, "#00103000");
    ctx.globalAlpha = ringFade;
    ctx.fillStyle = glow;
    ctx.fillRect(-unit / 2, -unit / 2, unit, unit);

    // Perspective projection of a cylindrical rail with alternating twists.
    // The near clipping plane hides each loop before it wraps to the far end.
    if (ringFade > 0) {
      const count = lite ? 28 : 48;
      for (let i = 0; i < count; i++) {
        const z = (i / count + 4 - time) % 1;
        const r = (unit * 0.124) / (z + 0.02);
        if (r > Math.hypot(width, height)) continue;
        const x = unit * 0.09 * Math.sin(4 * z + time * 2) * ringFade;
        const y = unit * 0.055 * Math.cos(6 * z + time * 3) * ringFade;
        const angle = i * 0.14 + p * tau;
        ctx.globalAlpha = ringFade * (1 - z) * (i % 6 === 0 ? 0.95 : 0.38);
        ctx.strokeStyle = i % 3 === 0 ? "#7fe6ff" : "#1e78ff";
        ctx.lineWidth = Math.max(0.7, r * 0.003);
        ctx.beginPath();
        for (let j = 0; j < 6; j++) {
          const a = angle + (j * tau) / 6;
          ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          ctx.arc(x, y, r, a, a + (i % 6 === 0 ? 0.95 : 0.55));
        }
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#70ceff";
      ctx.globalAlpha = ringFade * 0.58;
      ctx.beginPath();
      for (let i = 0; i < 82; i++) {
        const angle = i * 2.39996 + time;
        const r = (unit * 0.11) / (0.1 + ((i * 0.618 + 4 - time) % 1));
        ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        ctx.lineTo(Math.cos(angle) * r * 1.45, Math.sin(angle) * r * 1.45);
      }
      ctx.stroke();
    }

    // Each point travels in depth before leaving its stream to find the mark.
    for (const dot of dots) {
      const t = smooth(p, 0.59 + dot.size * 0.12, 0.85 + dot.size * 0.12);
      const z = (dot.depth + 4 - time) % 1;
      const r = (unit * 0.19 * dot.radius) / (0.09 + z);
      const angle = dot.angle + time + 0.9 * z;
      const x = Math.cos(angle) * r * (1 - t) + dot.x * markScale * t;
      const y = Math.sin(angle) * r * (1 - t) + dot.y * markScale * t;
      const side = Math.max(0.85, (1 - t) * (1.2 + 2 * dot.size) * (1 - z) + t * markScale * spacing * 0.76);
      ctx.globalAlpha =
        ((1 - t) * 0.85 * (1 - z) + t * (0.72 + dot.size * 0.28)) * (1 - (1 - t) * (1 - smooth(z, 0, 0.07)));
      ctx.fillStyle = dot.color;
      ctx.fillRect(x, y, side, side);
    }
    ctx.restore();
  }

  function size() {
    if (!ctx) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    unit = Math.min(width, height);
    const ratio = Math.min(window.devicePixelRatio, lite ? 1.25 : 1.6, 1920 / Math.max(width, height));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    render(progress);
  }
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();
  return { render, dispose: () => observer.disconnect() };
}
