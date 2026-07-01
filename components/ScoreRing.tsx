"use client";

/**
 * Dependency-free circular progress ring for a single 0-100 score.
 * Used on the dashboard for average hook / retention / delivery.
 */
export default function ScoreRing({
  value,
  label,
  color,
  size = 96,
}: {
  value: number | null;
  label: string;
  color: string;
  size?: number;
}) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value ?? 0));
  const dash = (pct / 100) * c;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#2a2a30"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c - dash}`}
            style={{ transition: "stroke-dasharray 700ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-black">{value ?? "—"}</span>
        </div>
      </div>
      <span className="text-[11px] uppercase tracking-wide text-neutral-400">
        {label}
      </span>
    </div>
  );
}
