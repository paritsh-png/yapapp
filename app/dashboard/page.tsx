"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import TrendChart from "@/components/TrendChart";
import ScoreRing from "@/components/ScoreRing";
import {
  getTakes,
  completedDaySet,
  crutchWords,
  type StoredTake,
} from "@/lib/store";
import { computeStreak, lastNDays, dayLabel, dayKeyIST, type StreakInfo } from "@/lib/streak";

const avgScore = (t: StoredTake) =>
  Math.round((t.scores.hook + t.scores.retention + t.scores.delivery) / 3);

const mean = (nums: number[]) =>
  nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null;

const NICHE_LABEL: Record<string, string> = {
  fitness: "Fitness",
  finance: "Finance",
  tech: "Tech",
  food: "Food",
  lifestyle: "Lifestyle",
  education: "Education",
};

function pacing(wpm: number | null): { label: string; color: string } {
  if (wpm === null) return { label: "—", color: "text-neutral-400" };
  if (wpm < 110) return { label: "a touch slow", color: "text-warn" };
  if (wpm > 175) return { label: "rushing", color: "text-bad" };
  return { label: "in the pocket", color: "text-good" };
}

export default function Dashboard() {
  const [takes, setTakes] = useState<StoredTake[] | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const t = getTakes();
    setTakes(t);
    setStreak(computeStreak(completedDaySet(t)));
  }, []);

  const derived = useMemo(() => {
    if (!takes) return null;
    const completed = takes.filter((t) => t.completed);
    const recent = completed.slice(-30);

    const DAY = 24 * 3600 * 1000;
    const now = Date.now();
    const last7 = completed.filter((t) => t.ts > now - 7 * DAY);
    const prev7 = completed.filter(
      (t) => t.ts <= now - 7 * DAY && t.ts > now - 14 * DAY
    );

    const pool = recent.length ? recent : completed;
    const rings = {
      hook: mean(pool.map((t) => t.scores.hook)),
      retention: mean(pool.map((t) => t.scores.retention)),
      delivery: mean(pool.map((t) => t.scores.delivery)),
    };

    const avgWpm = mean(pool.map((t) => t.wpm));
    const avgFillers =
      pool.length
        ? Math.round(
            (pool.reduce((a, t) => a + t.fillerCount, 0) / pool.length) * 10
          ) / 10
        : null;

    const best = completed.reduce<StoredTake | null>(
      (b, t) => (!b || avgScore(t) > avgScore(b) ? t : b),
      null
    );

    const niches = completed.reduce<Record<string, number>>((acc, t) => {
      acc[t.niche] = (acc[t.niche] ?? 0) + 1;
      return acc;
    }, {});
    const nicheRows = Object.entries(niches).sort((a, b) => b[1] - a[1]);
    const nicheMax = nicheRows[0]?.[1] ?? 1;

    return {
      completedCount: completed.length,
      recent,
      rings,
      avg7: mean(last7.map(avgScore)),
      last7Count: last7.length,
      prev7Count: prev7.length,
      avgWpm,
      avgFillers,
      best,
      nicheRows,
      nicheMax,
    };
  }, [takes]);

  if (!takes || !streak || !derived) return null;

  if (takes.length === 0)
    return (
      <div className="card p-10 text-center space-y-4">
        <div className="text-4xl">📊</div>
        <h1 className="text-xl font-black">Nothing on the tape yet</h1>
        <p className="text-sm text-neutral-400">
          Your streak, score trends, and crutch words show up here after your
          first take.
        </p>
        <Link href="/" className="btn-accent inline-block">
          Record your first take →
        </Link>
      </div>
    );

  const doneDays = completedDaySet(takes);
  const strip = lastNDays(28);
  const today = dayKeyIST();
  const crutches = crutchWords(takes, 7).slice(0, 5);
  const pace = pacing(derived.avgWpm);
  const repsDelta = derived.last7Count - derived.prev7Count;

  return (
    <div className="space-y-4">
      {/* ---------------------------------------------------- Streak hero */}
      <div className="card p-6 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #f5c518, transparent 70%)" }}
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-end gap-2">
              <span className="text-5xl leading-none">🔥</span>
              <span className="text-6xl font-black leading-none">
                {streak.current}
              </span>
              <span className="mb-1 text-lg font-bold text-neutral-400">
                day{streak.current === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-2 text-sm text-neutral-400">
              {streak.todayDone
                ? "Today's rep is in. See you tomorrow."
                : streak.aliveButNotToday
                ? "Streak alive — today's rep still pending (resets midnight IST)."
                : "Start a new streak today."}
            </p>
          </div>
          {!streak.todayDone && (
            <Link href="/" className="btn-accent shrink-0 text-sm">
              Yap now →
            </Link>
          )}
        </div>

        {/* 28-day activity strip */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wide text-neutral-500">
            <span>Last 28 days</span>
            <span>{doneDays.size} active days total</span>
          </div>
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: "repeat(14, 1fr)" }}
          >
            {strip.map((day) => {
              const done = doneDays.has(day);
              const isToday = day === today;
              return (
                <div
                  key={day}
                  title={`${dayLabel(day)}${done ? " · done" : ""}`}
                  className={`aspect-square rounded-md transition ${
                    done ? "bg-good/80" : "bg-edge"
                  } ${isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-card" : ""}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------- Stat tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { v: streak.best, l: "best streak" },
          { v: derived.completedCount, l: "total takes" },
          {
            v: derived.avg7 ?? "—",
            l: "avg score · 7d",
          },
          {
            v: derived.last7Count,
            l: "reps this week",
            hint:
              derived.prev7Count > 0
                ? `${repsDelta >= 0 ? "+" : ""}${repsDelta} vs last`
                : undefined,
            hintColor: repsDelta >= 0 ? "text-good" : "text-bad",
          },
        ].map((s) => (
          <div key={s.l} className="card p-4 text-center">
            <div className="text-3xl font-black">{s.v}</div>
            <div className="mt-1 text-[11px] uppercase tracking-wide text-neutral-400">
              {s.l}
            </div>
            {s.hint && (
              <div className={`mt-0.5 text-[11px] font-semibold ${s.hintColor}`}>
                {s.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ---------------------------------------------------- Two columns */}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        {/* Left column */}
        <div className="min-w-0 space-y-4">
          {/* Score averages */}
          <div className="card p-5">
            <h2 className="mb-4 text-sm font-bold">
              Score averages · last {derived.recent.length} takes
            </h2>
            <div className="flex items-center justify-around">
              <ScoreRing value={derived.rings.hook} label="Hook" color="#f5c518" />
              <ScoreRing
                value={derived.rings.retention}
                label="Retention"
                color="#4ade80"
              />
              <ScoreRing
                value={derived.rings.delivery}
                label="Delivery"
                color="#818cf8"
              />
            </div>
          </div>

          {/* Trend */}
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-bold">
              Score trend · last {derived.recent.length} takes
            </h2>
            <TrendChart
              series={[
                {
                  label: "Hook",
                  color: "#f5c518",
                  values: derived.recent.map((t) => t.scores.hook),
                },
                {
                  label: "Retention",
                  color: "#4ade80",
                  values: derived.recent.map((t) => t.scores.retention),
                },
                {
                  label: "Delivery",
                  color: "#818cf8",
                  values: derived.recent.map((t) => t.scores.delivery),
                },
              ]}
            />
          </div>

          {/* Pacing + fillers */}
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-5">
              <div className="text-[11px] uppercase tracking-wide text-neutral-400">
                Pacing
              </div>
              <div className="mt-1 text-3xl font-black">
                {derived.avgWpm ?? "—"}
                <span className="ml-1 text-sm font-bold text-neutral-500">
                  wpm
                </span>
              </div>
              <div className={`mt-1 text-xs font-semibold ${pace.color}`}>
                {pace.label}
              </div>
            </div>
            <div className="card p-5">
              <div className="text-[11px] uppercase tracking-wide text-neutral-400">
                Fillers / take
              </div>
              <div className="mt-1 text-3xl font-black">
                {derived.avgFillers ?? "—"}
              </div>
              <div className="mt-1 text-xs text-neutral-500">avg recent</div>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-4">
          {/* Best take */}
          {derived.best && (
            <div className="card p-5">
              <h2 className="mb-3 text-sm font-bold">🏆 Best take</h2>
              <p className="line-clamp-2 text-sm text-neutral-300">
                {derived.best.promptText}
              </p>
              <div className="mt-3 flex items-center gap-4 text-xs text-neutral-400">
                <span className="text-2xl font-black text-good">
                  {avgScore(derived.best)}
                </span>
                <span>hook {derived.best.scores.hook}</span>
                <span>ret {derived.best.scores.retention}</span>
                <span>del {derived.best.scores.delivery}</span>
              </div>
            </div>
          )}

          {/* Crutch words */}
          {crutches.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 text-sm font-bold">
                Your crutch words · this week
              </h2>
              <div className="space-y-2">
                {crutches.map(([w, n]) => (
                  <div key={w} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-sm">“{w}”</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-edge">
                      <div
                        className="h-full rounded-full bg-bad/70"
                        style={{
                          width: `${Math.min((n / crutches[0][1]) * 100, 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs text-neutral-400">
                      ×{n}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Niche breakdown */}
          {derived.nicheRows.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 text-sm font-bold">Where you practice</h2>
              <div className="space-y-2">
                {derived.nicheRows.map(([niche, n]) => (
                  <div key={niche} className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-sm capitalize">
                      {NICHE_LABEL[niche] ?? niche}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-edge">
                      <div
                        className="h-full rounded-full bg-accent/70"
                        style={{ width: `${(n / derived.nicheMax) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs text-neutral-400">
                      {n}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---------------------------------------------------- History */}
      <div className="card p-5">
        <h2 className="mb-3 text-sm font-bold">History</h2>
        <div className="space-y-2">
          {[...takes].reverse().slice(0, 20).map((t) => (
            <div key={t.id} className="rounded-xl border border-edge">
              <button
                onClick={() => setOpen(open === t.id ? null : t.id)}
                className="flex w-full items-center gap-3 p-3 text-left"
              >
                <span className="w-20 shrink-0 font-mono text-[11px] text-neutral-500">
                  {t.dayIST.slice(5)}
                </span>
                <span className="flex-1 truncate text-sm">{t.promptText}</span>
                <span
                  className={`shrink-0 text-xs font-bold ${
                    t.completed ? "text-good" : "text-bad"
                  }`}
                >
                  {t.completed ? avgScore(t) : "✗"}
                </span>
              </button>
              {open === t.id && (
                <div className="space-y-2 px-3 pb-3 text-sm">
                  <div className="flex flex-wrap gap-4 text-xs text-neutral-400">
                    <span>hook {t.scores.hook}</span>
                    <span>retention {t.scores.retention}</span>
                    <span>delivery {t.scores.delivery}</span>
                    <span>{t.wpm} wpm</span>
                    <span>{t.fillerCount} fillers</span>
                  </div>
                  <p className="leading-6 text-neutral-300">{t.transcript}</p>
                  <p className="text-xs text-accent">💡 {t.feedback.one_tip}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
