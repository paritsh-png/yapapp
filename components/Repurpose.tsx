"use client";

import { useState } from "react";
import type { ContentAssets } from "@/lib/repurpose";
import { saveAssets } from "@/lib/store";

interface Props {
  takeId: string;
  transcript: string;
  promptText: string;
  niche: string;
  lang: string;
  platform: string;
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1200);
      }}
      className="text-[11px] text-neutral-400 hover:text-accent shrink-0"
    >
      {ok ? "✓ copied" : "copy"}
    </button>
  );
}

export default function Repurpose({
  takeId,
  transcript,
  promptText,
  niche,
  lang,
  platform,
}: Props) {
  const [assets, setAssets] = useState<ContentAssets | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/repurpose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, promptText, niche, platform }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "failed");
      const data = await res.json();
      setAssets(data.assets);
      saveAssets(takeId, { niche, lang, promptText }, data.assets);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (!assets)
    return (
      <div className="card p-5 text-center space-y-3">
        <h3 className="font-bold text-sm">This yap is raw material 📦</h3>
        <p className="text-xs text-neutral-400">
          Turn it into a tightened script, titles, a caption, hashtags, and a
          thread — in your voice, saved to your Content Bank.
        </p>
        <button onClick={generate} disabled={loading} className="btn-accent w-full">
          {loading ? "Writing your assets…" : "Turn into content →"}
        </button>
        {error && <p className="text-xs text-bad">{error}</p>}
      </div>
    );

  return (
    <div className="card p-5 space-y-4">
      {assets.mock && (
        <p className="text-xs text-warn">
          ⚠️ Demo assets — add ANTHROPIC_API_KEY for the real thing.
        </p>
      )}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm">Your content pack</h3>
        <span className="text-[11px] text-good">saved to Content Bank ✓</span>
      </div>

      <div>
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-[11px] uppercase tracking-wide text-neutral-400">
            clean script · re-record this
          </span>
          <CopyBtn text={assets.clean_script} />
        </div>
        <p className="text-sm leading-6 bg-ink border border-edge rounded-lg p-3">
          {assets.clean_script}
        </p>
      </div>

      <div>
        <span className="text-[11px] uppercase tracking-wide text-neutral-400">titles</span>
        <div className="space-y-1.5 mt-1">
          {assets.titles.map((t, i) => (
            <div key={i} className="flex items-center gap-2 text-sm bg-ink border border-edge rounded-lg px-3 py-2">
              <span className="flex-1">{t}</span>
              <CopyBtn text={t} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-[11px] uppercase tracking-wide text-neutral-400">caption</span>
          <CopyBtn text={`${assets.caption}\n\n${assets.hashtags.join(" ")}`} />
        </div>
        <p className="text-sm leading-6 whitespace-pre-line bg-ink border border-edge rounded-lg p-3">
          {assets.caption}
        </p>
        <p className="text-xs text-neutral-500 mt-1.5 leading-5">
          {assets.hashtags.join(" ")}
        </p>
      </div>

      <div>
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-[11px] uppercase tracking-wide text-neutral-400">
            thread · {assets.thread.length} posts
          </span>
          <CopyBtn text={assets.thread.join("\n\n")} />
        </div>
        <div className="space-y-1.5">
          {assets.thread.map((t, i) => (
            <div key={i} className="flex gap-2 text-sm bg-ink border border-edge rounded-lg px-3 py-2">
              <span className="text-neutral-500 text-xs font-mono shrink-0">{i + 1}/</span>
              <span className="flex-1 leading-5">{t}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
