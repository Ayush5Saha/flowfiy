import { gsap } from "gsap";
import { createFlight } from "./flight";
import type { Quality } from "./quality";

/** Called inside the hero's GSAP matchMedia context. Native sticky positioning
 * keeps the document's scroll and keyboard navigation intact. */
export function voyage(track: HTMLElement, quality: Quality) {
  const panel = track.querySelector<HTMLElement>(".rc-hero")!;
  const engine = track.querySelector<HTMLElement>(".rc-engine")!;
  const frame = track.querySelector<HTMLElement>(".rc-stage")!;
  const canvas = panel.querySelector("canvas")!;
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  const flight = createFlight(canvas, mobile || quality === "lite");
  if (!flight) return;
  track.dataset.travel = "true";

  const measure = () => {
    panel.style.setProperty("--panel-height", panel.offsetHeight + "px");
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(panel);

  const centerY = () => {
    const center = panel.offsetHeight - Math.min(panel.offsetHeight, window.innerHeight) / 2;
    return (
      center -
      frame.parentElement!.offsetTop -
      frame.offsetTop -
      engine.offsetTop -
      (mobile ? engine.offsetHeight / 2 : 0)
    );
  };
  const camera = { progress: 0 };
  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.28,
      invalidateOnRefresh: true,
    },
  });

  tl.to(
    camera,
    {
      progress: 1,
      duration: 1,
      ease: "none",
      onUpdate: () => flight.render(camera.progress),
    },
    0,
  )
    .to(".rc-meter", { autoAlpha: 0, y: 34, duration: 0.1 }, 0)
    .to(".rc-intro", { autoAlpha: 0, xPercent: mobile ? 0 : -55, yPercent: mobile ? -70 : -10, duration: 0.18 }, 0)
    .to(
      ".rc-ports span:first-child",
      { xPercent: 390, yPercent: -340, scale: 0.2, opacity: 0, duration: 0.19 },
      0.01,
    )
    .to(
      ".rc-ports span:last-child",
      { xPercent: -390, yPercent: 340, scale: 0.2, opacity: 0, duration: 0.19 },
      0.04,
    )
    .to(
      ".rc-engine-inner",
      {
        x: () => (mobile ? 0 : -frame.clientWidth / 4),
        y: centerY,
        rotation: -10,
        scale: mobile ? 1 : 0.91,
        duration: 0.26,
      },
      0,
    )
    .to(".rc-machine", { "--spread": "66px", duration: 0.23 }, 0)
    .to(".rc-wires", { opacity: 0, duration: 0.14 }, 0.04)
    .fromTo(
      ".rc-orbit",
      { scale: 0.42, rotation: -85 },
      { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.18 },
      0.1,
    )
    .to(".rc-orbit", { rotation: 64, scale: 1.65, opacity: 0, duration: 0.17 }, 0.29)
    .to(".rc-engine-inner", { scale: mobile ? 2.5 : 2.15, rotation: 28, duration: 0.22, ease: "power2.in" }, 0.26)
    .to(".rc-machine", { "--spread": "232px", duration: 0.2 }, 0.26)
    .set(".rc-flight", { autoAlpha: 1 }, 0.34)
    .fromTo(
      ".rc-flight",
      { clipPath: "circle(0% at 50% 50%)" },
      { clipPath: "circle(72% at 50% 50%)", duration: 0.15, ease: "power2.in" },
      0.34,
    )
    .to(".rc-engine-inner", { autoAlpha: 0, duration: 0.02 }, 0.49)
    .to(".rc-flight-title", { autoAlpha: 1, y: 0, duration: 0.13 }, 0.83)
    .to(".rc-skip-flight", { autoAlpha: 1, duration: 0.05 }, 0.13)
    .to(".rc-skip-flight", { autoAlpha: 0, duration: 0.05 }, 0.81);

  return () => {
    observer.disconnect();
    flight.dispose();
    delete track.dataset.travel;
    panel.style.removeProperty("--panel-height");
  };
}
