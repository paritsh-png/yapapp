"use client";

import { useEffect, useState } from "react";
import Recorder from "@/components/Recorder";
import Results from "@/components/Results";
import { NICHES, FORMATS } from "@/lib/prompts";
import { saveTake } from "@/lib/store";
import type { Prompt, TakeResult } from "@/lib/types";

type Stage = "setup" | "spin" | "prompt" | "processing" | "results";

interface Prefs {
  niche: string;
  format: string;
  lang: string;
  platform: string;
}

const DEFAULT_PREFS: Prefs = {
  niche: "tech",
  format: "",
  lang: "any",
  platform: "reels",
};

export default function Home() {
  const [stage, setStage] = useState<Stage>("setup");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [result, setResult] = useState<TakeResult | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Phase 2: prefs move to users table; localStorage keeps it simple for now.
  useEffect(() => {
    const saved = localStorage.getItem("yap-prefs");
    if (saved) {
      setPrefs(JSON.parse(saved));
      setStage("spin");
    }
  }, []);

  function savePrefs() {
    localStorage.setItem("yap-prefs", JSON.stringify(prefs));
    setStage("spin");
  }

  async function spin() {
    setError(null);
    const q = new URLSearchParams();
    if (prefs.niche) q.set("niche", prefs.niche);
    if (prefs.format) q.set("format", prefs.format);
    if (prefs.lang) q.set("lang", prefs.lang);
    const res = await fetch(`/api/prompt/spin?${q}`);
    const data = await res.json();
    setPrompt(data.prompt);
    setStage("prompt");
  }

  async function handleAudio(audio: Blob, durationSec: number) {
    setStage("processing");
    setError(null);
    try {
      const form = new FormData();
      form.append("audio", audio);
      form.append("prompt", JSON.stringify(prompt));
      form.append("durationSec", String(durationSec));
      form.append("langPref", prefs.lang);
      form.append("platform", prefs.platform);
      const res = await fetch("/api/take", { method: "POST", body: form });
      if (!res.ok) throw new Error((await res.json()).error ?? "failed");
      const takeResult: TakeResult = await res.json();
      const stored = saveTake(takeResult); // persists locally; powers /dashboard
      setSavedId(stored.id);
      setResult(takeResult);
      setStage("results");
    } catch (e: any) {
      setError(e.message);
      setStage("prompt");
    }
  }

  // ---------------------------------------------------------------- setup
  if (stage === "setup")
    return (
      <div className="card p-6 space-y-5 max-w-xl mx-auto">
        <div>
          <h1 className="text-2xl font-black">Set up your reps</h1>
          <p className="text-sm text-neutral-400 mt-1">
            30 seconds, once. Everything else is just yapping.
          </p>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-400">Your niche</label>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {NICHES.map((n) => (
              <button
                key={n}
                onClick={() => setPrefs({ ...prefs, niche: n })}
                className={`btn-ghost text-sm py-2 capitalize ${prefs.niche === n ? "border-accent text-accent" : ""}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-400">Language</label>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {[
              { id: "en", label: "English" },
              { id: "hinglish", label: "Hinglish" },
              { id: "any", label: "Mix karo" },
            ].map((l) => (
              <button
                key={l.id}
                onClick={() => setPrefs({ ...prefs, lang: l.id })}
                className={`btn-ghost text-sm py-2 ${prefs.lang === l.id ? "border-accent text-accent" : ""}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-neutral-400">Platform</label>
          <div className="grid grid-cols-4 gap-2 mt-2">
            {["reels", "shorts", "tiktok", "podcast"].map((pf) => (
              <button
                key={pf}
                onClick={() => setPrefs({ ...prefs, platform: pf })}
                className={`btn-ghost text-xs py-2 capitalize ${prefs.platform === pf ? "border-accent text-accent" : ""}`}
              >
                {pf}
              </button>
            ))}
          </div>
        </div>

        <button onClick={savePrefs} className="btn-accent w-full">
          Let&apos;s yap →
        </button>
      </div>
    );

  // ----------------------------------------------------------------- spin
  if (stage === "spin")
    return (
      <div className="card p-8 flex flex-col items-center gap-6 text-center max-w-xl mx-auto">
        <div>
          <h1 className="text-2xl font-black">Today&apos;s rep</h1>
          <p className="text-sm text-neutral-400 mt-1">
            No prep. The topic lands when you hit spin.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setPrefs({ ...prefs, format: "" })}
            className={`btn-ghost text-xs py-1.5 px-3 ${prefs.format === "" ? "border-accent text-accent" : ""}`}
          >
            🎲 Any format
          </button>
          {FORMATS.map((f) => (
            <button
              key={f.id}
              onClick={() => setPrefs({ ...prefs, format: f.id })}
              className={`btn-ghost text-xs py-1.5 px-3 ${prefs.format === f.id ? "border-accent text-accent" : ""}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button onClick={spin} className="btn-accent text-lg px-10">
          Spin ↻
        </button>
        <button
          onClick={() => setStage("setup")}
          className="text-xs text-neutral-500 hover:text-neutral-300"
        >
          change niche / language
        </button>
      </div>
    );

  // --------------------------------------------------------------- prompt
  if (stage === "prompt" && prompt)
    return (
      <div className="space-y-4 max-w-xl mx-auto">
        <div className="card p-6 text-center">
          <div className="text-[11px] uppercase tracking-wide text-neutral-400 mb-2">
            {prompt.niche} · {prompt.format} · {prompt.lang === "hinglish" ? "hinglish" : "english"}
          </div>
          <p className="text-xl font-bold leading-snug">“{prompt.text}”</p>
          <button onClick={spin} className="text-xs text-neutral-500 hover:text-neutral-300 mt-3">
            ↻ re-spin (last one before you have to speak)
          </button>
        </div>
        <div className="card p-6">
          <Recorder onDone={handleAudio} />
        </div>
        {error && <p className="text-sm text-bad text-center">{error}</p>}
      </div>
    );

  // ----------------------------------------------------------- processing
  if (stage === "processing")
    return (
      <div className="card p-10 text-center space-y-3 max-w-xl mx-auto">
        <div className="text-3xl animate-pulse">🎧</div>
        <p className="font-bold">Reading the tape…</p>
        <p className="text-sm text-neutral-400">
          Transcribing, counting fillers, judging your hook like a ruthless editor.
        </p>
      </div>
    );

  // -------------------------------------------------------------- results
  if (stage === "results" && result)
    return (
      <Results
        result={result}
        takeId={savedId ?? undefined}
        platform={prefs.platform}
        onAgain={() => {
          setResult(null);
          setSavedId(null);
          setStage("spin");
        }}
      />
    );

  return null;
}
