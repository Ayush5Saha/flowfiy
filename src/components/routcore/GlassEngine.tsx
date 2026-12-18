import { useEffect, useId, useRef } from "react";
import { MARK_BLUE_PATHS, MARK_NAVY_PATHS, MARK_VIEWBOX } from "./three/markPaths";

// Each sheet shares a projected footprint. Separate rims and faces let the
// light travel through the stack, including on phones without WebGL.
const face =
  "M-260 -20 L-40 -133 Q0 -153 40 -133 L260 -20 Q299 0 260 20 L40 133 Q0 153 -40 133 L-260 20 Q-299 0 -260 -20Z";
const rim = "M-279.5 0 V24 Q-279.5 35 -260 44 L-40 157 Q0 177 40 157 L260 44 Q279.5 35 279.5 24 V0";
const bevel = "M-279.5 0 Q-279.5 11 -260 20 L-40 133 Q0 153 40 133 L260 20 Q279.5 11 279.5 0";
const coating = [
  "#6396bd",
  "#e4f9ff",
  "#ffffff",
  "#75addb",
  "#b6d8f3",
  "#ebfaff",
  "#9cc8eb",
  "#fcffff",
  "#b2d2ee",
  "#659fcf",
  "#ecfbff",
  "#8bb5d7",
  "#5488b5",
  "#b9e4ff",
  "#538ec7",
  "#a8d7fe",
  "#e0fbff",
  "#4894d6",
  "#ffffff",
  "#a6d6f6",
  "#3a7fbc",
];
const traces = [
  "M-770 255H-548Q-498 255 -454 232L-33 16",
  "M-735 158H-504Q-464 158 -425 138L-92 -33",
  "M-718 375L-341 181Q-314 167 -283 167H-245Q-219 167 -198 156L-54 82",
  "M-550 353L-230 189Q-210 179 -180 179H-136Q-110 179 -88 167L-20 132",
  "M-736 216H-512Q-478 216 -442 198L-25 -16",
];

export function GlassEngine() {
  const machine = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = machine.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const id = useId().replace(/:/g, "");
  const url = (key: string) => "url(#" + id + key + ")";
  function gradient(key: string, colors: string[], diagonal = false) {
    return (
      <linearGradient id={id + key} x2="1" y2={diagonal ? "0.75" : "0"}>
        {colors.map((color, i) => (
          <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
        ))}
      </linearGradient>
    );
  }

  function sheet(layer: "top" | "core" | "foot") {
    const lit = layer === "core";
    return (
      <g className={"rc-sheet rc-" + layer}>
        <path d={face} transform="translate(0 24)" fill={lit ? "#006aff" : "#a3d7fe"} opacity=".32" />
        <path d={rim} fill={url(lit ? "power" : "rim")} stroke="#ffffff" strokeWidth="1.5" />
        {[2, 5, 19, 22].map((y) => (
          <path
            key={y}
            d={bevel}
            transform={"translate(0 " + y + ")"}
            stroke={y === 19 ? "#175b9b" : "white"}
            opacity={y === 22 ? 0.9 : 0.42}
            fill="none"
          />
        ))}
        <path
          d={face}
          fill={url(lit ? "blue" : "ice")}
          fillOpacity={lit ? 1 : 0.88}
          stroke="white"
          strokeWidth="3"
        />
        <path d={face} transform="scale(.977)" fill="none" stroke={lit ? "#82faff" : "#789fcc"} opacity=".55" />
        <path
          d={face}
          transform="scale(.948)"
          fill={lit ? url("light") : url("shine")}
          stroke="white"
          strokeWidth="1.6"
          opacity=".93"
        />
        <path
          d={face}
          transform="scale(.88)"
          fill="none"
          stroke={lit ? "white" : "#4077a7"}
          strokeDasharray="1 5"
          opacity=".5"
        />
        {[-1, 1].map((side) => (
          <g key={side} transform={"scale(" + side + " 1)"}>
            <ellipse cx="237" cy="0" rx="6" ry="3.5" fill="white" stroke="#89beef" />
            <ellipse cy="122" rx="6" ry="3" fill="white" transform={side === -1 ? "rotate(180)" : ""} />
            {Array.from({ length: 18 }, (_, i) => (
              <path
                key={i}
                d="M0 0v6"
                transform={"translate(" + (134 + i * 4) + " " + (92 - i * 2.05) + ")"}
                stroke={lit ? "#eeffff" : "#1a699f"}
                opacity=".6"
              />
            ))}
          </g>
        ))}
        {layer === "top" ? (
          <g transform="matrix(.84 .43 -.84 .43 -7 -98)">
            {[7, 6, 5, 4, 3, 2, 1, 0].map((y) => (
              <svg key={y} viewBox={MARK_VIEWBOX} width="242" height="214" x={y} y={y}>
                {MARK_NAVY_PATHS.map((d) => (
                  <path key={d} d={d} fill={y ? "#06264c" : url("navy")} />
                ))}
                {MARK_BLUE_PATHS.map((d) => (
                  <path key={d} d={d} fill={y ? "#0041b6" : url("brand")} />
                ))}
              </svg>
            ))}
          </g>
        ) : (
          <path d={face} transform="scale(.68)" stroke="white" strokeWidth="3" opacity=".6" fill="none" />
        )}
        <path d={bevel} stroke="white" strokeWidth="3" fill="none" />
        <path
          d={bevel}
          className="rc-reflection"
          stroke="white"
          strokeWidth="5"
          fill="none"
          strokeDasharray="82 590"
          filter={url("bloom")}
        />
      </g>
    );
  }

  return (
    <svg ref={machine} className="rc-machine" viewBox="-340 -320 680 640" fill="none" aria-hidden="true">
      <defs>
        {gradient("rim", coating)}
        {gradient("ice", ["#b8deff", "#fbfeff", "#d3ebff", "#f8fcff", "#a0cbf6"], true)}
        {gradient("blue", ["#b9faff", "#1dbfff", "#006bff", "#003fe0", "#138aff"], true)}
        {gradient("power", [
          "#0761ea",
          "#72fcff",
          "#058dff",
          "#0041d8",
          "#16cdff",
          "#0451fe",
          "#012cc4",
          "#4cffff",
          "#005dff",
        ])}
        {gradient("brand", ["#37d8ff", "#118dff", "#0051f6"], true)}
        {gradient("navy", ["#0b1b3a", "#21507c", "#031933", "#042457"], true)}
        <linearGradient id={id + "shine"} x2="1" y2=".24">
          <stop stopColor="white" stopOpacity=".2" />
          <stop offset=".31" stopColor="white" stopOpacity=".66" />
          <stop offset=".32" stopColor="white" stopOpacity=".05" />
          <stop offset=".68" stopColor="#cbeaff" stopOpacity=".4" />
          <stop offset=".7" stopColor="white" stopOpacity=".68" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "light"}>
          <stop stopColor="white" />
          <stop offset="1" stopColor="#92edff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "trace"}>
          <stop stopColor="#3791ff" stopOpacity="0" />
          <stop offset=".47" stopColor="#67b8ff" stopOpacity=".72" />
          <stop offset="1" stopColor="#0066ff" />
        </linearGradient>
        <filter id={id + "bloom"} x="-50%" y="-80%" width="200%" height="260%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <filter id={id + "blur"} x="-50%" y="-80%" width="200%" height="260%">
          <feGaussianBlur stdDeviation="23" />
        </filter>
        <linearGradient id={id + "wireFade"}>
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".13" stopColor="white" />
          <stop offset=".9" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id={id + "routes"} maskUnits="userSpaceOnUse" x="-470" y="-440" width="1180" height="880">
          <rect x="-470" y="-440" width="1180" height="880" fill={url("wireFade")} />
        </mask>
      </defs>
      <path d={face} transform="translate(5 160) scale(1.04)" fill="#235a9c" opacity=".24" filter={url("blur")} />
      <g className="rc-wires" mask={url("routes")}>
        {[1, -1].map((s) => (
          <g key={s} transform={s < 0 ? "rotate(180)" : ""}>
            {traces.map((d, i) => (
              <g key={d}>
                <path d={d} stroke={url("trace")} strokeWidth={i === 0 ? 2.5 : 1} />
                <path
                  d={d}
                  className="rc-pulse"
                  pathLength="100"
                  stroke={i === 0 ? "#0074ff" : "#6dbdff"}
                  strokeWidth={i === 0 ? 4 : 2}
                  strokeLinecap="round"
                  strokeDasharray="3 97"
                  style={{ animationDelay: -i * 0.78 + "s" }}
                />
              </g>
            ))}
            {[-1, 1].map((n) => (
              <circle
                key={n}
                cx={n > 0 ? -341 : -425}
                cy={n > 0 ? 181 : 138}
                r="5"
                fill="white"
                stroke="#2a89ff"
                strokeWidth="2"
              />
            ))}
          </g>
        ))}
      </g>
      <g className="rc-assembly">
        {sheet("foot")}
        <path d={face} fill="#007eff" filter={url("blur")} opacity=".75" transform="translate(0 29)" />
        {sheet("core")}
        <path d={face} fill="#3ea6ff" opacity=".42" filter={url("blur")} transform="translate(0 -49)" />
        {sheet("top")}
      </g>
    </svg>
  );
}
