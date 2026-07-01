/**
 * Streak engine. A "day" is an IST (Asia/Kolkata) calendar day — same rule
 * the challenge money-back will use in Phase 4, so it's centralized here.
 * Works identically client- or server-side.
 */

const TZ = "Asia/Kolkata";

/** YYYY-MM-DD in IST for a given instant. */
export function dayKeyIST(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function shiftDay(key: string, deltaDays: number): string {
  // key is YYYY-MM-DD; noon UTC avoids DST/offset edge cases
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export interface StreakInfo {
  current: number;      // consecutive IST days incl. today (or ending yesterday)
  best: number;
  todayDone: boolean;
  aliveButNotToday: boolean; // streak alive, but today's rep still pending
  totalDays: number;
}

/** completedDays: set of YYYY-MM-DD IST keys with >=1 completed take. */
export function computeStreak(completedDays: Set<string>): StreakInfo {
  const today = dayKeyIST();
  const todayDone = completedDays.has(today);

  // current streak: walk back from today (or yesterday if today pending)
  let current = 0;
  let cursor = todayDone ? today : shiftDay(today, -1);
  while (completedDays.has(cursor)) {
    current++;
    cursor = shiftDay(cursor, -1);
  }

  // best streak: scan all days
  const sorted = Array.from(completedDays).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of sorted) {
    run = prev !== null && shiftDay(prev, 1) === day ? run + 1 : 1;
    if (run > best) best = run;
    prev = day;
  }

  return {
    current,
    best,
    todayDone,
    aliveButNotToday: !todayDone && current > 0,
    totalDays: completedDays.size,
  };
}

/** Last n IST day keys, oldest first (for the calendar strip). */
export function lastNDays(n: number): string[] {
  const today = dayKeyIST();
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftDay(today, -i));
  return out;
}

/** Short label like "Mon 29" for a day key. */
export function dayLabel(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}
