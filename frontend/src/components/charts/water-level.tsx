'use client';

import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { cn } from '@/lib/utils';

/*
 * Water level visuals. The water level percentage follows the Laravel definition:
 *   percentage = (height - lidar_distance) * 100 / closing_height
 * so 100% means the water has reached the closing depth. That threshold is the
 * one signature detail of the interface: a dashed red line wherever water is drawn.
 */

/** Parses a numeric field that may arrive as a string ("120") or be missing. */
export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Picks a tick step that gives roughly 4 to 8 labelled ticks for the given range. */
function niceStep(max: number): number {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  return steps.find((s) => max / s <= 8) ?? 1000;
}

interface DepthStaffProps {
  /** Underpass depth in cm (Underpass.height). */
  depthCm: number | null;
  /** Depth at which the barrier closes, in cm (Underpass.closing_height). */
  closingCm: number | null;
  /** Current water depth in cm (height - lidar_distance, clamped at 0). */
  currentCm: number | null;
  /** Device-reported water level as % of closing depth. */
  percentage: number | null | undefined;
}

/**
 * A vertical depth staff, like the markers painted on underpass walls.
 * Water fills it to the current depth and the closing depth is drawn across it.
 */
export function DepthStaff({ depthCm, closingCm, currentCm, percentage }: DepthStaffProps) {
  const scaleMax = Math.max(depthCm ?? 0, closingCm ?? 0, currentCm ?? 0) || 100;
  const step = niceStep(scaleMax);
  const ticks: number[] = [];
  for (let v = 0; v <= scaleMax + 0.001; v += step) ticks.push(v);

  const fill = currentCm != null ? Math.min(currentCm / scaleMax, 1) : 0;
  const closingPos = closingCm != null ? Math.min(closingCm / scaleMax, 1) : null;
  const overClosing = currentCm != null && closingCm != null && currentCm >= closingCm;

  return (
    <div className="flex items-stretch gap-3" role="img" aria-label={`Water depth ${currentCm ?? 'unknown'} cm of ${depthCm ?? 'unknown'} cm`}>
      {/* Tick labels */}
      <div className="relative w-8 font-mono text-[11px] leading-none text-muted-foreground">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 translate-y-1/2 tabular-nums" style={{ bottom: `${(t / scaleMax) * 100}%` }}>
            {t}
          </span>
        ))}
      </div>

      {/* Staff */}
      <div className="relative h-64 w-14 overflow-hidden rounded-md bg-muted ring-1 ring-border">
        {/* Painted graduations */}
        {ticks.map((t) => (
          <span key={t} className="absolute left-0 h-px w-5 bg-foreground/25" style={{ bottom: `${(t / scaleMax) * 100}%` }} />
        ))}
        {ticks.slice(0, -1).map((t) => (
          <span
            key={'half-' + t}
            className="absolute left-0 h-px w-2.5 bg-foreground/15"
            style={{ bottom: `${((t + step / 2) / scaleMax) * 100}%` }}
          />
        ))}

        {/* Water */}
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 h-full origin-bottom transition-transform duration-500 ease-ui',
            overClosing ? 'bg-destructive/80' : 'bg-brand/80'
          )}
          style={{ transform: `scaleY(${fill})` }}
        />
        <div
          className={cn(
            'absolute inset-x-0 h-0.5 transition-[bottom] duration-500 ease-ui',
            overClosing ? 'bg-destructive' : 'bg-brand'
          )}
          style={{ bottom: `calc(${fill * 100}% - 1px)`, opacity: fill > 0 ? 1 : 0 }}
        />

        {/* Closing depth */}
        {closingPos != null && (
          <span
            className="absolute inset-x-0 border-t border-dashed border-destructive"
            style={{ bottom: `${closingPos * 100}%` }}
          />
        )}
      </div>

      {/* Closing label sits beside the staff, on the same line */}
      <div className="relative w-36">
        {closingPos != null && (
          <span
            className="absolute left-0 flex translate-y-1/2 items-center gap-1.5 whitespace-nowrap font-mono text-xs text-destructive"
            style={{ bottom: `${closingPos * 100}%` }}
          >
            <span className="w-3 border-t border-dashed border-destructive" />
            Closes at {closingCm} cm
          </span>
        )}
        <div className="absolute top-0 left-0 space-y-1">
          <div className="text-4xl font-medium leading-none tabular-nums text-foreground">
            {currentCm != null ? currentCm : '-'}
            <span className="ml-1 text-base text-muted-foreground">cm</span>
          </div>
          <div className="text-sm text-subtle-foreground">
            {percentage != null ? `${Math.round(percentage)}% of closing depth` : 'No reading'}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact water level for table cells: a thin bar on a 0 to 120% scale with
 * the closing depth (100%) marked as a red tick.
 */
export function WaterLevelBar({ percentage }: { percentage: number | null | undefined }) {
  if (percentage == null) return <span className="text-muted-foreground">-</span>;
  const SCALE = 120;
  const width = Math.min(Math.max(percentage, 0), SCALE) / SCALE;
  const over = percentage >= 100;
  return (
    <div className="flex items-center gap-2.5" title={`${percentage}% of closing depth`}>
      <div className="relative h-1.5 w-16 rounded-full bg-muted">
        <div
          className={cn('absolute inset-y-0 left-0 rounded-full', over ? 'bg-destructive' : 'bg-brand')}
          style={{ width: `${width * 100}%` }}
        />
        <span className="absolute -top-1 -bottom-1 w-px bg-destructive" style={{ left: `${(100 / SCALE) * 100}%` }} />
      </div>
      <span className={cn('w-10 font-mono text-xs tabular-nums', over ? 'text-destructive' : 'text-subtle-foreground')}>
        {Math.round(percentage)}%
      </span>
    </div>
  );
}

/** Shared recharts styling: muted hairline grid, mono axis labels, popover tooltip. */
export const chartAxis = {
  tick: { fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'var(--font-geist-mono), monospace' },
  axisLine: false,
  tickLine: false,
} as const;

export const chartTooltip = {
  contentStyle: {
    backgroundColor: 'var(--popover)',
    color: 'var(--popover-foreground)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    fontSize: 12,
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 4 },
  cursor: { stroke: 'var(--border)' },
} as const;

export interface WaterChartPoint {
  time: string;
  waterLevel: number | null;
  lidar: number | null;
  submersible: number | null;
}

const SERIES = [
  { key: 'waterLevel', label: 'Water level %', swatch: 'bg-brand' },
  { key: 'lidar', label: 'LiDAR distance (cm)', swatch: 'bg-chart-3' },
  { key: 'submersible', label: 'Submersible value', swatch: 'bg-chart-2' },
] as const;

/**
 * Main water level chart: water level leads in the accent, LiDAR and submersible
 * sit in neutral steps, and the closing depth (100%) is a dashed red reference line.
 */
export function WaterLevelChart({ data, height = 320 }: { data: WaterChartPoint[]; height?: number }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-subtle-foreground">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span className={cn('h-0.5 w-3 rounded-full', s.swatch)} />
            {s.label}
          </span>
        ))}
        <span className="flex items-center gap-2 text-destructive">
          <span className="w-3 border-t border-dashed border-destructive" />
          Closing depth
        </span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="time" {...chartAxis} minTickGap={24} />
          <YAxis {...chartAxis} />
          <Tooltip {...chartTooltip} />
          <ReferenceLine y={100} stroke="var(--destructive)" strokeDasharray="4 4" strokeWidth={1} ifOverflow="extendDomain" />
          <Line type="monotone" dataKey="submersible" name="Submersible value" stroke="var(--chart-2)" strokeWidth={1.5} dot={false} />
          <Line type="monotone" dataKey="lidar" name="LiDAR distance (cm)" stroke="var(--chart-3)" strokeWidth={1.5} dot={false} />
          <Area
            type="monotone"
            dataKey="waterLevel"
            name="Water level %"
            stroke="var(--brand)"
            strokeWidth={2}
            fill="var(--brand)"
            fillOpacity={0.08}
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
