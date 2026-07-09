'use client';

interface WaterLevelGaugeProps {
  percentage: number | null | undefined;
  size?: number;
}

export function WaterLevelGauge({ percentage, size = 120 }: WaterLevelGaugeProps) {
  const pct = Math.min(Math.max(percentage ?? 0, 0), 100);
  const r = 45;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;

  const getColor = (val: number) => {
    if (val < 30) return '#22c55e';
    if (val < 60) return '#eab308';
    if (val < 85) return '#f97316';
    return '#ef4444';
  };

  const color = getColor(pct);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="flex flex-col items-center">
        <span className="text-2xl font-bold" style={{ color }}>
          {percentage != null ? `${percentage}%` : 'N/A'}
        </span>
        <span className="text-xs text-muted-foreground">Water Level</span>
      </div>
    </div>
  );
}