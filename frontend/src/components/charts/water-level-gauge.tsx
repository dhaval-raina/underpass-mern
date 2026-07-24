'use client';

import { motion, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';

interface WaterLevelGaugeProps {
  percentage: number | null | undefined;
  size?: number;
}

/**
 * Hook that animates a numeric value using a Framer Motion spring physics
 * and returns the rounded integer value at each frame.
 */
function useAnimatedNumber(value: number) {
  const spring = useSpring(value, { stiffness: 60, damping: 15 });
  const [rendered, setRendered] = useState(value);

  useEffect(() => {
    const unsubscribe = spring.on('change', (v) => setRendered(Math.round(v)));
    return unsubscribe;
  }, [spring]);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  return rendered;
}

/** Returns a color based on the water level percentage (green < 30%, yellow < 60%, orange < 85%, red >= 85%). */
function getColor(val: number) {
  if (val < 30) return '#22c55e';
  if (val < 60) return '#eab308';
  if (val < 85) return '#f97316';
  return '#ef4444';
}

/** Returns a semi-transparent glow color matching the water level severity. */
function getGlowColor(val: number) {
  if (val < 30) return 'rgba(34,197,94,0.3)';
  if (val < 60) return 'rgba(234,179,8,0.3)';
  if (val < 85) return 'rgba(249,115,22,0.3)';
  return 'rgba(239,68,68,0.3)';
}

/**
 * Circular gauge that visually indicates water level percentage.
 * - Uses an SVG circle with animated stroke-dashoffset via Framer Motion spring
 * - Color transitions from green -> yellow -> orange -> red as level increases
 * - Displays "N/A" when percentage is null/undefined
 */
export function WaterLevelGauge({ percentage, size = 120 }: WaterLevelGaugeProps) {
  const pct = Math.min(Math.max(percentage ?? 0, 0), 100);
  const animatedPct = useAnimatedNumber(pct);
  const r = 45;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;
  const color = getColor(pct);
  const glow = getGlowColor(pct);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          className="-rotate-90"
          style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
        >
          <defs>
            <radialGradient id="gaugeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={color} stopOpacity="0.15" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r={r + 6} fill="url(#gaugeGlow)" />
          <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
          <motion.circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            initial={false}
            animate={{ strokeDashoffset: offset }}
            transition={{ type: 'spring', stiffness: 60, damping: 15 }}
          />
        </svg>
      </div>
      <div className="flex flex-col items-center">
        <motion.span
          className="text-2xl font-bold tabular-nums"
          style={{ color }}
          key={animatedPct}
        >
          {percentage != null ? `${animatedPct}%` : 'N/A'}
        </motion.span>
        <span className="text-xs text-muted-foreground">Water Level</span>
      </div>
    </div>
  );
}
