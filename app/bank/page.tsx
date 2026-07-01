"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAssets, type SavedAssets } from "@/lib/store";

type Tab = "script" | "titles" | "caption" | "thread";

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

export default function Bank() {
  const [items, setItems] = useState<SavedAssets[] | null>(null);
  const [niche, setNiche] = useState<string>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("script");

  useEffect(() => setItems(getAssets()), []);
  if (!items) return null;

  if (items.length === 0)
    return (
      <div className="card p-10 text-center space-y-4">
        <div className="text-4xl">📦</div>
        <h1 className="text-xl font-black">Content Bank is empty</h1>
        <p className="text-sm text-neutral-400">
          After any completed take, hit “Turn into content” — your scripts,
          captions, and threads collect here.
        </p>
        <Link href="/" className="btn-accent inline-block">
          Go yap →
        </Link>
      </div>
    );

  const niches = ["all", ...Array.from(new Set(items.map((i) => i.niche)))];
  const filtered = (niche === "all" ? items : items.filter((i) => i.niche === niche))
    .slice()
    .reverse();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">Content Bank</h1>
        <span className="text-xs text-neutral-400">
          {items.length} pack{items.length === 1 ? "" : "s"} · every yap pays rent
        </span>
      </div>

      <div className="flex gap-2 flex-wrap">
        {niches.map((n) => (
          <button
            key={n}
            onClick={() => setNiche(n)}
            className={`btn-ghost text-xs py-1.5 px-3 capitalize ${niche === n ? "border-accent text-accent" : ""}`}
          >
            {n}
          </button>
        ))}
      </div>

      {filtered.map((item) => {
        const isOpen = open === item.id;
        return (
          <div key={item.id} className="card">
            <button
              onClick={() => {
                setOpen(isOpen ? null : item.id);
                setTab("script");
              }}
              className="w-full flex items-center gap-3 p-4 text-left"
            >
              <span className="text-[11px] text-neutral-500 font-mono shrink-0">
                {item.dayIST.slice(5)}
              </span>
              <span className="text-sm flex-1 truncate">{item.promptText}</span>
              <span className="text-[11px] text-neutral-500 capitalize shrink-0">
                {item.niche} · {item.lang}
              </span>
            </button>

            {isOpen && (
              <div className="px-4 pb-4 space-y-3">
                <div className="flex gap-2">
                  {(["script", "titles", "caption", "thread"] as Tab[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`btn-ghost text-xs py-1 px-3 ${tab === t ? "border-accent text-accent" : ""}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {tab === "script" && (
                  <div>
                    <div className="flex justify-end mb-1">
                      <CopyBtn text={item.assets.clean_script} />
                    </div>
                    <p className="text-sm leading-6 bg-ink border border-edge rounded-lg p-3">
                      {item.assets.clean_script}
                    </p>
                  </div>
                )}

                {tab === "titles" && (
                  <div className="space-y-1.5">
                    {item.assets.titles.map((t, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm bg-ink border border-edge rounded-lg px-3 py-2">
                        <span className="flex-1">{t}</span>
                        <CopyBtn text={t} />
                      </div>
                    ))}
                  </div>
                )}

                {tab === "caption" && (
                  <div>
                    <div className="flex justify-end mb-1">
                      <CopyBtn
                        text={`${item.assets.caption}\n\n${item.assets.hashtags.join(" ")}`}
                      />
                    </div>
                    <p className="text-sm leading-6 whitespace-pre-line bg-ink border border-edge rounded-lg p-3">
                      {item.assets.caption}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1.5 leading-5">
                      {item.assets.hashtags.join(" ")}
                    </p>
                  </div>
                )}

                {tab === "thread" && (
                  <div>
                    <div className="flex justify-end mb-1">
                      <CopyBtn text={item.assets.thread.join("\n\n")} />
                    </div>
                    <div className="space-y-1.5">
                      {item.assets.thread.map((t, i) => (
                        <div key={i} className="flex gap-2 text-sm bg-ink border border-edge rounded-lg px-3 py-2">
                          <span className="text-neutral-500 text-xs font-mono shrink-0">{i + 1}/</span>
                          <span className="flex-1 leading-5">{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
