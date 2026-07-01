"use client";

import type { TakeResult } from "@/lib/types";
import { Fragment } from "react";
import Repurpose from "./Repurpose";

function ScoreRing({ label, value }: { label: string; value: number }) {
  const color = value >= 75 ? "#4ade80" : value >= 50 ? "#fbbf24" : "#f87171";
  const R = 26;
  const CIRC = 2 * Math.PI * R;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-16 h-16">
        <svg viewBox="0 0 64 64" className="-rotate-90">
          <circle cx="32" cy="32" r={R} fill="none" stroke="#2a2a30" strokeWidth="5" />
          <circle
            cx="32" cy="32" r={R} fill="none" stroke={color} strokeWidth="5"
            strokeLinecap="round" strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - value / 100)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-black text-lg">
          {value}
        </span>
      </div>
      <span className="text-[11px] text-neutral-400 uppercase tracking-wide">{label}</span>
    </div>
  );
}

export default function Results({
  result,
  onAgain,
  takeId,
  platform,
}: {
  result: TakeResult;
  onAgain: () => void;
  takeId?: string;
  platform?: string;
}) {
  const { analysis, feedback, durationSec, completed } = result;
  const pauseMap = new Map(analysis.pauses.map((p) => [p.afterWordIndex, p.duration]));
  const topFillers = Object.entries(analysis.fillerBreakdown)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="space-y-4">
      {feedback.mock && (
        <div className="card p-3 text-xs text-warn">
          ⚠️ Demo mode — no API keys set. Transcript & feedback are samples; add keys in
          .env.local for the real pipeline.
        </div>
      )}

      {/* Two columns on desktop, single column on mobile */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4 min-w-0">
      {/* Scores */}
      <div className="card p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold">Today&apos;s take</h2>
          <span className={`text-xs ${completed ? "text-good" : "text-bad"}`}>
            {durationSec}s · {completed ? "✓ completed" : "✗ under 45s — doesn't count"}
          </span>
        </div>
        <div className="flex justify-around">
          <ScoreRing label="Hook" value={feedback.hook_score} />
          <ScoreRing label="Retention" value={feedback.retention_score} />
          <ScoreRing label="Delivery" value={feedback.delivery_score} />
        </div>
        <div className="flex justify-around mt-4 text-center text-xs text-neutral-400">
          <div><span className="text-neutral-100 font-bold">{analysis.wpm}</span> wpm</div>
          <div><span className="text-neutral-100 font-bold">{analysis.fillerCount}</span> fillers</div>
          <div><span className="text-neutral-100 font-bold">{analysis.pauses.length}</span> long pauses</div>
        </div>
      </div>

      {/* One tip */}
      <div className="card p-5 border-accent/40">
        <div className="text-[11px] uppercase tracking-wide text-accent mb-1">
          one thing for tomorrow
        </div>
        <p className="font-medium">{feedback.one_tip}</p>
      </div>

      {/* Transcript */}
      <div className="card p-5">
        <div className="flex justify-between items-baseline mb-3">
          <h3 className="font-bold text-sm">The tape doesn&apos;t lie</h3>
          <span className="text-[11px] text-neutral-500">
            {analysis.languageDetected} · via {analysis.provider}
          </span>
        </div>
        <p className="leading-8 text-[15px]">
          {analysis.words.map((w, idx) => (
            <Fragment key={idx}>
              <span className={w.isFiller ? "filler" : undefined}>{w.word}</span>
              {pauseMap.has(idx) && (
                <span className="pause-chip">⏸ {pauseMap.get(idx)}s</span>
              )}{" "}
            </Fragment>
          ))}
        </p>
        {topFillers.length > 0 && (
          <p className="mt-3 text-xs text-neutral-400">
            Your crutch words:{" "}
            {topFillers.map(([w, n]) => `“${w}” ×${n}`).join(" · ")}
          </p>
        )}
      </div>

      </div>

      <div className="space-y-4 min-w-0">
      {/* Drop-offs + best clip */}
      <div className="card p-5 space-y-3">
        <h3 className="font-bold text-sm">Where viewers would leave</h3>
        {feedback.drop_off_moments.map((d, i) => (
          <div key={i} className="flex gap-3 text-sm">
            <span className="text-bad font-mono shrink-0">{d.at}</span>
            <span className="text-neutral-300">{d.why}</span>
          </div>
        ))}
        <div className="pt-2 border-t border-edge flex gap-3 text-sm">
          <span className="text-good font-mono shrink-0">
            {feedback.best_clip.start}–{feedback.best_clip.end}
          </span>
          <span className="text-neutral-300">
            <b className="text-good">Best clip.</b> {feedback.best_clip.why}
          </span>
        </div>
      </div>

      {/* Hook rewrites */}
      <div className="card p-5">
        <h3 className="font-bold text-sm mb-3">Hooks that would&apos;ve worked</h3>
        <div className="space-y-2">
          {feedback.rewritten_hooks.map((h, i) => (
            <div key={i} className="flex items-center gap-2 text-sm bg-ink rounded-lg px-3 py-2 border border-edge">
              <span className="flex-1">“{h}”</span>
              <button
                onClick={() => navigator.clipboard.writeText(h)}
                className="text-[11px] text-neutral-400 hover:text-accent shrink-0"
              >
                copy
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Phase 3: repurposing — the paid feature in Phase 4 */}
      {takeId && result.completed && (
        <Repurpose
          takeId={takeId}
          transcript={analysis.transcript}
          promptText={result.prompt.text}
          niche={result.prompt.niche}
          lang={result.prompt.lang}
          platform={platform ?? "reels"}
        />
      )}

      </div>
      </div>

      <button onClick={onAgain} className="btn-accent w-full">
        Spin another →
      </button>
      <p className="text-center text-[11px] text-neutral-500">
        Your audio was processed and discarded — we keep the transcript, never the tape.
      </p>
    </div>
  );
}
