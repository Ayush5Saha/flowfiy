"use client";

import { useState } from "react";
import { Building2, CarFront, ShoppingBag, Stethoscope, Utensils } from "lucide-react";
import { VoicePlayer } from "./VoicePlayer";
import { VoicePricing } from "./VoicePricing";
import { voiceSamples } from "./voiceSamples";
import "./voice.css";

const icons = [Building2, Stethoscope, Utensils, CarFront, ShoppingBag];

function VoiceArt() {
  return (
    <div className="rc-voice-art" aria-hidden="true">
      <svg viewBox="0 0 500 320" preserveAspectRatio="none">
        {["#90f5ff", "#80a2ff"].map((color, group) => (
          <g
            key={color}
            stroke={color}
            strokeWidth=".85"
            fill="none"
            opacity=".48"
            transform={group ? "rotate(180 250 160)" : undefined}
          >
            {Array.from({ length: 34 }, (_, i) => (
              <path
                key={i}
                d={`M -5 ${130 + i * 2} C 90 ${280 - 5 * i} 116 ${-98 + i * 10} 250 160 S 400 ${76 + i * 7} 505 ${186 - i * 2}`}
              />
            ))}
          </g>
        ))}
      </svg>
      <div className="rc-voice-orb">
        {[20, 38, 60, 45, 29, 16].map((h, i) => (
          <i key={i} style={{ height: h + "%", animationDelay: -i * 0.17 + "s" }} />
        ))}
      </div>
    </div>
  );
}

export function VoiceAgents() {
  const [call, select] = useState(voiceSamples[0]);
  return (
    <section id="voice-agent" aria-labelledby="rc-voice-heading">
      <div className="rc-wrap">
        <div className="rc-brief">
          <p className="rc-eyebrow">
            <span className="rc-beacon" />
            AI voice agents
          </p>
          <h2 id="rc-voice-heading">
            Hear Routcore <span>on a call.</span>
          </h2>
          <p>
            AI-generated sample calls · <a href="#voice-pricing">Compare rates</a>
          </p>
        </div>
        <div className="rc-industries" role="group" aria-label="Choose a sample call">
          {voiceSamples.map((sample, i) => {
            const Icon = icons[i];
            return (
              <button key={sample.src} type="button" aria-pressed={sample === call} onClick={() => select(sample)}>
                <Icon size={18} aria-hidden="true" />
                {sample.industry}
              </button>
            );
          })}
        </div>
        <div className="rc-recording">
          <div className="rc-voice-cover">
            <VoiceArt />
            <div className="rc-voice-name">
              <strong>{call.agent}</strong>
              <span>AI agent · {call.language}</span>
            </div>
          </div>
          <VoicePlayer key={call.src} call={call} />
        </div>
        <VoicePricing />
      </div>
    </section>
  );
}
