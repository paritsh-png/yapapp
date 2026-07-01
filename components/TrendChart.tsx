"use client";

/**
 * Dependency-free SVG line chart for the three scores over recent takes.
 * Swap for recharts later if you want tooltips/zoom.
 */

interface Series {
  label: string;
  color: string;
  values: number[]; // 0-100
}

export default function TrendChart({ series }: { series: Series[] }) {
  const n = Math.max(...series.map((s) => s.values.length), 0);
  if (n < 2)
    return (
      <p className="text-xs text-neutral-500">
        Record at least 2 takes to see your trend.
      </p>
    );

  const W = 560;
  const H = 160;
  const PAD = 8;

  const x = (i: number) => PAD + (i / (n - 1)) * (W - PAD * 2);
  const y = (v: number) => H - PAD - (v / 100) * (H - PAD * 2);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {[25, 50, 75].map((g) => (
          <line
            key={g}
            x1={PAD} x2={W - PAD} y1={y(g)} y2={y(g)}
            stroke="#2a2a30" strokeDasharray="3 5"
          />
        ))}
        {series.map((s) => (
          <polyline
            key={s.label}
            fill="none"
            stroke={s.color}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          />
        ))}
        {series.map((s) =>
          s.values.map((v, i) => (
            <circle key={`${s.label}${i}`} cx={x(i)} cy={y(v)} r="3" fill={s.color} />
          ))
        )}
      </svg>
      <div className="flex gap-4 mt-2">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
