import type { Word, PauseGap } from "./types";

// English fillers (single word)
const EN_FILLERS = new Set([
  "um", "umm", "uh", "uhh", "er", "erm", "hmm",
  "like", "basically", "actually", "literally", "honestly",
  "right", "okay", "so",
]);

// Hinglish / Hindi fillers (single word, romanized + Devanagari)
const HI_FILLERS = new Set([
  "matlab", "yaar", "toh", "haan", "accha", "acha", "bas",
  "wo", "woh", "kya", "na", "arre", "arey", "hmm", "chalo",
  "मतलब", "यार", "तो", "हाँ", "अच्छा", "बस", "अरे", "ना",
]);

// Multi-word filler phrases (checked against sliding window)
const PHRASES = [
  ["you", "know"],
  ["i", "mean"],
  ["kind", "of"],
  ["sort", "of"],
  ["you", "know", "what", "i", "mean"],
  ["wo", "kya", "hai", "na"],
  ["kya", "bolte", "hain"],
  ["kaise", "bolun"],
];

const PAUSE_THRESHOLD = 1.5; // seconds of silence = a "quiet pocket"

// "so" / "right" / "toh" only count as fillers at the start of a clause,
// crude heuristic: preceded by a pause or at index 0.
const POSITIONAL = new Set(["so", "right", "okay", "toh", "तो"]);

const norm = (w: string) =>
  w.toLowerCase().replace(/[.,!?;:'"()।]/g, "").trim();

export function analyzeWords(words: Word[]): {
  words: Word[];
  pauses: PauseGap[];
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
} {
  const pauses: PauseGap[] = [];
  const breakdown: Record<string, number> = {};
  const marked = words.map((w) => ({ ...w, isFiller: false }));

  // 1. Pauses from timestamp gaps
  for (let i = 0; i < marked.length - 1; i++) {
    const gap = marked[i + 1].start - marked[i].end;
    if (gap >= PAUSE_THRESHOLD) {
      pauses.push({ afterWordIndex: i, duration: Math.round(gap * 10) / 10 });
    }
  }

  const pauseAfter = new Set(pauses.map((p) => p.afterWordIndex));

  // 2. Multi-word phrases first (so "you know" doesn't double-count "know")
  const normed = marked.map((w) => norm(w.word));
  for (const phrase of PHRASES) {
    for (let i = 0; i <= normed.length - phrase.length; i++) {
      if (phrase.every((pw, j) => normed[i + j] === pw)) {
        const already = phrase.some((_, j) => marked[i + j].isFiller);
        if (already) continue;
        phrase.forEach((_, j) => (marked[i + j].isFiller = true));
        const key = phrase.join(" ");
        breakdown[key] = (breakdown[key] ?? 0) + 1;
      }
    }
  }

  // 3. Single-word fillers
  for (let i = 0; i < marked.length; i++) {
    if (marked[i].isFiller) continue;
    const w = normed[i];
    if (!w) continue;
    const isPlain = EN_FILLERS.has(w) || HI_FILLERS.has(w);
    if (!isPlain) continue;
    if (POSITIONAL.has(w)) {
      const clauseStart = i === 0 || pauseAfter.has(i - 1);
      if (!clauseStart) continue;
    }
    marked[i].isFiller = true;
    breakdown[w] = (breakdown[w] ?? 0) + 1;
  }

  const fillerCount = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { words: marked, pauses, fillerCount, fillerBreakdown: breakdown };
}

export function computeWpm(words: Word[], durationSec: number): number {
  if (durationSec <= 0) return 0;
  return Math.round((words.length / durationSec) * 60);
}
