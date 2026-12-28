"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { VOICE_RATES } from "./content";
import "./voicePricing.css";

const volumes = [500, 1000, 2500];
const number = new Intl.NumberFormat("en-IN");
const rate = (paise: number) => "₹" + (paise / 100).toFixed(2);
const voiceRate = rate(VOICE_RATES[0].paise);

export function VoicePricing() {
  const [minutes, setMinutes] = useState(1000);
  const cost = (paise: number) => "₹" + number.format((minutes * paise) / 100);

  return (
    <div id="voice-pricing" className="rc-pricing" role="region" aria-labelledby="voice-rate-title">
      <div className="rc-price-intro">
        <h3 id="voice-rate-title">Routcore voice agents</h3>
        <p>
          <strong>{voiceRate}</strong> / minute
        </p>
        <a className="rc-action" href="#contact">
          Book a consultation <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="rc-price-compare">
        <div className="rc-price-volume">
          <h4>Monthly minutes</h4>
          <div role="group" aria-label="Monthly billable minutes">
            {volumes.map((value) => (
              <button key={value} type="button" aria-pressed={minutes === value} onClick={() => setMinutes(value)}>
                {number.format(value)}
              </button>
            ))}
          </div>
        </div>
        <table>
          <caption className="sr-only">
            Voice agent costs in India for {number.format(minutes)} billable minutes
          </caption>
          <thead>
            <tr>
              <th scope="col">Provider</th>
              <th scope="col">Per minute</th>
              <th scope="col">Monthly cost</th>
            </tr>
          </thead>
          <tbody>
            {VOICE_RATES.map(({ name, paise, source }) => (
              <tr key={name}>
                <th scope="row">
                  {source ? (
                    <a
                      href={source}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name + " pricing (opens in a new tab)"}
                    >
                      {name} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  ) : (
                    name
                  )}
                </th>
                <td>{rate(paise)}</td>
                <td>{cost(paise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="rc-price-delta" aria-live="polite" aria-atomic="true">
          At {number.format(minutes)} minutes, Routcore costs {cost(VOICE_RATES[1].paise - VOICE_RATES[0].paise)}{" "}
          less than Sarvam and {cost(VOICE_RATES[2].paise - VOICE_RATES[0].paise)} less than Trikon in agent fees.
        </p>
        <p className="rc-price-note">
          Based on Sarvam and Trikon pay-as-you-go rates checked on{" "}
          <time dateTime="2026-12-28">28 December 2026</time>. Estimates use agent rates only. Telephony, number
          rental, GST, billing increments and volume discounts can change your total.
        </p>
      </div>
    </div>
  );
}
