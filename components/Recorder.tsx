"use client";

import { useEffect, useRef, useState } from "react";

const MAX_SEC = 60;
const MIN_SEC = 45;

interface Props {
  onDone: (audio: Blob, durationSec: number) => void;
  disabled?: boolean;
}

export default function Recorder({ onDone, disabled }: Props) {
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startRef = useRef(0);
  const rafRef = useRef(0);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => () => cleanup(), []);

  function cleanup() {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close().catch(() => {});
  }

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Level meter
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyserRef.current = analyser;

      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      mediaRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        const dur = Math.min(
          Math.round((Date.now() - startRef.current) / 1000),
          MAX_SEC
        );
        cleanup();
        setState("done");
        onDone(blob, dur);
      };

      rec.start(250);
      startRef.current = Date.now();
      setState("recording");
      tick();
    } catch {
      setError("Mic access denied. Allow the microphone and try again.");
    }
  }

  function tick() {
    const secs = (Date.now() - startRef.current) / 1000;
    setElapsed(secs);

    const analyser = analyserRef.current;
    if (analyser) {
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      setLevel(data.reduce((a, b) => a + b, 0) / data.length / 255);
    }

    if (secs >= MAX_SEC) {
      mediaRef.current?.stop();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(rafRef.current);
    mediaRef.current?.stop();
  }

  const remaining = Math.max(0, MAX_SEC - elapsed);
  const pct = Math.min(elapsed / MAX_SEC, 1);
  const hitMin = elapsed >= MIN_SEC;
  const R = 54;
  const CIRC = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-36 h-36">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" stroke="#2a2a30" strokeWidth="6" />
          <circle
            cx="60" cy="60" r={R} fill="none"
            stroke={state === "recording" ? (hitMin ? "#4ade80" : "#f5c518") : "#2a2a30"}
            strokeWidth="6" strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - pct)}
          />
        </svg>
        <button
          onClick={state === "recording" ? stop : start}
          disabled={disabled || state === "done"}
          className="absolute inset-3 rounded-full bg-card border border-edge flex flex-col items-center justify-center hover:border-neutral-500 transition disabled:opacity-40"
          style={{
            boxShadow:
              state === "recording"
                ? `0 0 ${8 + level * 40}px rgba(245,197,24,${0.2 + level * 0.6})`
                : undefined,
          }}
        >
          {state === "recording" ? (
            <>
              <span className="text-2xl font-black tabular-nums">
                {Math.ceil(remaining)}
              </span>
              <span className="text-[10px] text-neutral-400 uppercase tracking-wide">
                tap to stop
              </span>
            </>
          ) : (
            <>
              <span className="text-3xl">🎙️</span>
              <span className="text-[10px] text-neutral-400 uppercase tracking-wide mt-1">
                record
              </span>
            </>
          )}
        </button>
      </div>

      {state === "recording" && (
        <p className={`text-xs ${hitMin ? "text-good" : "text-neutral-400"}`}>
          {hitMin
            ? "✓ counts as a completed take — keep going"
            : `speak at least ${MIN_SEC}s for it to count`}
        </p>
      )}
      {error && <p className="text-xs text-bad">{error}</p>}
    </div>
  );
}
