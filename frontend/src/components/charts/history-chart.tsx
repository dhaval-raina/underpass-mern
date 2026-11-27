'use client';

import { UnderpassHistory } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { chartAxis, chartTooltip } from '@/components/charts/water-level';
import { format } from 'date-fns';

interface HistoryChartProps {
  data: UnderpassHistory[];
  loading?: boolean;
}

/**
 * Line chart displaying water level and LiDAR distance history over time.
 * Shows the last 50 records (reversed for chronological order).
 * Renders a skeleton placeholder during loading and a "No data" message when empty.
 */
export function HistoryChart({ data, loading }: HistoryChartProps) {
  const chartData = data
    .slice()
    .reverse()
    .slice(-50)
    .map((h) => ({
      time: format(new Date(h.created_at), 'HH:mm'),
      waterLevel: h.percentage ?? null,
      lidar: h.lidar_distance ?? null,
    }));

  if (loading) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-sm">Water level history</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-sm">Water level history</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-12">No history data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Water level, last 50 readings</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={256}>
          <LineChart data={chartData}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="time" {...chartAxis} minTickGap={24} />
            <YAxis {...chartAxis} />
            <Tooltip {...chartTooltip} />
            <Legend />
            <Line
              type="monotone"
              dataKey="waterLevel"
              stroke="var(--brand)"
              name="Water level %"
              dot={false}
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="lidar"
              stroke="var(--chart-3)"
              name="LiDAR (cm)"
              dot={false}
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
