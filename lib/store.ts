import type { TakeResult, Feedback } from "./types";
import type { ContentAssets } from "./repurpose";
import { dayKeyIST } from "./streak";

/**
 * Local-first take store (browser localStorage). Zero setup for solo use.
 *
 * Phase 2.5 migration: swap these functions for Supabase queries against
 * the `takes` table (see supabase.sql) — the shapes match 1:1. Streak
 * validation then moves server-side so clients can't fake a day.
 */

export interface StoredTake {
  id: string;
  ts: number;            // epoch ms
  dayIST: string;        // YYYY-MM-DD (IST) — the streak key
  completed: boolean;    // >= 45s
  durationSec: number;
  promptText: string;
  niche: string;
  format: string;
  lang: string;
  transcript: string;
  wpm: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  scores: { hook: number; retention: number; delivery: number };
  feedback: Feedback;
}

const KEY = "yap-takes-v1";

export function saveTake(result: TakeResult): StoredTake {
  const t: StoredTake = {
    id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    dayIST: dayKeyIST(),
    completed: result.completed,
    durationSec: result.durationSec,
    promptText: result.prompt.text,
    niche: result.prompt.niche,
    format: result.prompt.format,
    lang: result.prompt.lang,
    transcript: result.analysis.transcript,
    wpm: result.analysis.wpm,
    fillerCount: result.analysis.fillerCount,
    fillerBreakdown: result.analysis.fillerBreakdown,
    scores: {
      hook: result.feedback.hook_score,
      retention: result.feedback.retention_score,
      delivery: result.feedback.delivery_score,
    },
    feedback: result.feedback,
  };
  const all = getTakes();
  all.push(t);
  localStorage.setItem(KEY, JSON.stringify(all));
  return t;
}

export function getTakes(): StoredTake[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as StoredTake[];
  } catch {
    return [];
  }
}

export function completedDaySet(takes: StoredTake[]): Set<string> {
  return new Set(takes.filter((t) => t.completed).map((t) => t.dayIST));
}

// ---------------------------------------------------------- Content Bank

export interface SavedAssets {
  id: string;
  takeId: string;
  ts: number;
  dayIST: string;
  niche: string;
  lang: string;
  promptText: string;
  assets: ContentAssets;
}

const ASSETS_KEY = "yap-assets-v1";

export function saveAssets(
  takeId: string,
  meta: { niche: string; lang: string; promptText: string },
  assets: ContentAssets
): SavedAssets {
  const entry: SavedAssets = {
    id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    takeId,
    ts: Date.now(),
    dayIST: dayKeyIST(),
    ...meta,
    assets,
  };
  const all = getAssets().filter((a) => a.takeId !== takeId); // one set per take
  all.push(entry);
  localStorage.setItem(ASSETS_KEY, JSON.stringify(all));
  return entry;
}

export function getAssets(): SavedAssets[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(ASSETS_KEY) ?? "[]") as SavedAssets[];
  } catch {
    return [];
  }
}

/** Crutch words across the last `days` IST days, sorted desc. */
export function crutchWords(
  takes: StoredTake[],
  days = 7
): [string, number][] {
  const cutoff = Date.now() - days * 24 * 3600 * 1000;
  const agg: Record<string, number> = {};
  for (const t of takes) {
    if (t.ts < cutoff) continue;
    for (const [w, n] of Object.entries(t.fillerBreakdown)) {
      agg[w] = (agg[w] ?? 0) + n;
    }
  }
  return Object.entries(agg).sort((a, b) => b[1] - a[1]);
}
