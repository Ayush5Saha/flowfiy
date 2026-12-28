"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";

export type SampleCall = {
  title: string;
  src: string;
  duration: number;
  peaks: readonly number[];
  lines: ReadonlyArray<{ start: number; speaker: string; text: string }>;
};

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export function VoicePlayer({ call }: { call: SampleCall }) {
  const audio = useRef<HTMLAudioElement>(null);
  const id = useId();
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(call.duration);
  const [time, setTime] = useState(0);
  const current = call.lines.reduce((last, line, index) => (line.start <= time ? index : last), 0);
  const line = call.lines[current];

  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);

  function seek(seconds: number) {
    if (!audio.current) return;
    audio.current.currentTime = seconds;
    setTime(seconds);
    setEnded(false);
  }

  async function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    if (failed) player.load();
    if (player.ended) seek(0);
    setFailed(false);
    try {
      await player.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <div className="rc-call" data-playing={playing} role="group" aria-labelledby={id}>
      <audio
        ref={audio}
        src={call.src}
        preload="metadata"
        muted={muted}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlaying={() => {
          setPlaying(true);
          setEnded(false);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setEnded(true);
          setPlaying(false);
        }}
        onError={() => {
          setFailed(true);
          setPlaying(false);
        }}
      />
      <div className="rc-call-head">
        <h3 id={id}>{call.title}</h3>
        <button type="button" aria-label={muted ? "Unmute call" : "Mute call"} onClick={() => setMuted(!muted)}>
          {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
      </div>
      <div className="rc-call-caption">
        <span className="rc-mono">{line.speaker}</span>
        <p key={current}>{line.text}</p>
      </div>
      <div className="rc-call-controls">
        <button
          type="button"
          onClick={toggle}
          className="rc-call-play"
          aria-label={failed ? "Retry call" : playing ? "Pause call" : ended ? "Replay call" : "Play sample call"}
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : ended || failed ? (
            <RotateCcw />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <div className="rc-call-track">
          <div className="rc-call-bars" aria-hidden="true">
            {call.peaks.map((peak, i) => (
              <i
                key={i}
                style={{ height: Math.max(7, peak) + "%", animationDelay: -i * 0.13 + "s" }}
                data-heard={i / call.peaks.length < time / duration}
              />
            ))}
          </div>
          <input
            aria-label="Seek in sample call"
            type="range"
            min="0"
            max={duration}
            step="0.1"
            value={time}
            aria-valuetext={clock(time) + " of " + clock(duration)}
            onChange={(e) => seek(e.currentTarget.valueAsNumber)}
          />
        </div>
        <span className="rc-call-time">
          {clock(time)} / {clock(duration)}
        </span>
      </div>
      {failed && <p role="alert">Audio couldn’t load. Try again or read the transcript.</p>}
      <details>
        <summary>
          Call transcript <ChevronDown size={17} />
        </summary>
        <ol>
          {call.lines.map(({ start, speaker, text }, i) => (
            <li key={start}>
              <button type="button" aria-current={current === i ? "true" : undefined} onClick={() => seek(start)}>
                <span>{clock(start)}</span>
                <span>
                  <b>{speaker}</b> {text}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
