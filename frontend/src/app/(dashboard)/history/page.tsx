'use client';

import { useState, useMemo, useCallback } from 'react';
import { useErrorHistory, useUnderpasses } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { RotateCw, Search, X, Download } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface HistoryRecord {
  id?: number;
  _id?: string;
  underpass_name?: string;
  device_id?: string;
  barrier_status?: string;
  water_level?: number;
  lidar_distance?: number;
  created_at?: string;
}

const historyColumns: ColumnDef<HistoryRecord>[] = [
  {
    accessorKey: 'underpass_name',
    header: 'Underpass',
    cell: ({ row }) => (
      <span className="block max-w-56 truncate font-medium text-foreground">
        {row.original.underpass_name || 'Station #'+(row.original.id || '-')}
      </span>
    ),
  },
  {
    accessorKey: 'device_id',
    header: 'Device ID',
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">{row.original.device_id || '-'}</span>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier',
    cell: ({ row }) => {
      const status = row.original.barrier_status;
      const isOpen = status === '1' || status?.toLowerCase() === 'open';
      const isClosed = status === '2' || status?.toLowerCase() === 'closed';

      if (isOpen) return <span className="text-subtle-foreground">Open</span>;
      if (isClosed) return <span className="font-medium text-destructive">Closed</span>;
      return <span className="text-muted-foreground">{status || 'Normal'}</span>;
    },
  },
  {
    accessorKey: 'water_level',
    header: 'Water level',
    cell: ({ row }) => {
      const level = row.original.water_level;
      if (level == null) return <span className="text-muted-foreground">-</span>;

      const isHigh = level >= 75;

      return (
        <div className="flex items-center gap-2.5">
          <div className="relative h-1.5 w-16 overflow-hidden rounded-full bg-muted">
            <div
              className={cn('absolute inset-y-0 left-0 rounded-full', isHigh ? 'bg-destructive' : 'bg-brand')}
              style={{ width: `${Math.min(100, Math.max(0, level))}%` }}
            />
          </div>
          <span className={cn('font-mono text-xs', isHigh ? 'text-destructive' : 'text-subtle-foreground')}>
            {level}%
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: 'lidar_distance',
    header: 'LiDAR',
    cell: ({ row }) => {
      const distance = row.original.lidar_distance;
      return (
        <span className="font-mono text-xs text-muted-foreground">
          {distance != null ? `${distance} cm` : '-'}
        </span>
      );
    },
  },
  {
    accessorKey: 'created_at',
    header: 'Time',
    cell: ({ row }) => {
      const date = row.original.created_at;
      return (
        <span className="font-mono text-xs text-muted-foreground">
          {date ? format(new Date(date), 'dd MMM yyyy HH:mm:ss') : '-'}
        </span>
      );
    },
  },
];

export default function HistoryPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const { data: underpasses } = useUnderpasses();
  const { data, isLoading, isError, refetch, isFetching } = useErrorHistory(1, 1000, filters);

  const records = useMemo<HistoryRecord[]>(() => {
    return (data?.data || []) as unknown as HistoryRecord[];
  }, [data]);

  // Stats from the loaded records only (the API returns the newest page, not the full history)
  const stats = useMemo(() => {
    const total = records.length;
    let totalWater = 0;
    let waterCount = 0;
    let closedCount = 0;

    records.forEach((r) => {
      if (r.water_level != null) {
        totalWater += r.water_level;
        waterCount++;
      }
      if (r.barrier_status === '2' || r.barrier_status?.toLowerCase() === 'closed') {
        closedCount++;
      }
    });

    const avgWater = waterCount > 0 ? (totalWater / waterCount).toFixed(1) : '0';

    return {
      total,
      avgWater,
      closedCount,
    };
  }, [records]);

  // Filtered records by search query
  const filteredRecords = useMemo(() => {
    if (!search.trim()) return records;
    const q = search.toLowerCase();
    return records.filter(
      (r) =>
        r.underpass_name?.toLowerCase().includes(q) ||
        r.device_id?.toLowerCase().includes(q) ||
        r.barrier_status?.toLowerCase().includes(q)
    );
  }, [records, search]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (!value) delete next[key];
      else next[key] = value;
      return next;
    });
  };

  const handleExportCSV = useCallback(() => {
    if (!records.length) {
      toast.error('No readings to export');
      return;
    }

    const headers = ['Underpass', 'Device ID', 'Barrier Status', 'Water Level (%)', 'LiDAR (cm)', 'Timestamp'];
    const rows = records.map((r) => [
      r.underpass_name || '',
      r.device_id || '',
      r.barrier_status || '',
      r.water_level != null ? r.water_level : '',
      r.lidar_distance != null ? r.lidar_distance : '',
      r.created_at ? format(new Date(r.created_at), 'yyyy-MM-dd HH:mm:ss') : '',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `telemetry_history_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('History exported as CSV');
  }, [records]);

  const kpis = [
    { label: 'Records loaded', value: stats.total, note: 'newest first' },
    { label: 'Average water level', value: `${stats.avgWater}%`, note: `in latest ${stats.total}` },
    { label: 'Closed barrier readings', value: stats.closedCount, note: `of ${stats.total}` },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-medium leading-tight text-foreground">History</h1>
            <Badge variant="secondary" className="font-mono">
              {stats.total} loaded
            </Badge>
          </div>
          <p className="text-sm text-subtle-foreground">Water level, barrier and LiDAR readings</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => refetch()} disabled={isFetching} title="Refresh">
            <RotateCw className={cn(isFetching && 'animate-spin')} strokeWidth={1.5} />
            Refresh
          </Button>
          <Button variant="outline" size="lg" onClick={handleExportCSV} disabled={!records.length}>
            <Download strokeWidth={1.5} />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{kpi.label}</div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-medium leading-none tabular-nums text-foreground">{kpi.value}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{kpi.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-0.5">
              <CardTitle className="text-base font-medium text-foreground">Readings</CardTitle>
              <CardDescription className="font-mono text-xs text-muted-foreground">
                {filteredRecords.length} of {records.length}
              </CardDescription>
            </div>

            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              {underpasses && underpasses.length > 0 && (
                <select
                  value={filters.underpass_id || ''}
                  onChange={(e) => handleFilterChange('underpass_id', e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-48"
                  aria-label="Filter by underpass"
                >
                  <option value="">All underpasses ({underpasses.length})</option>
                  {underpasses.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.underpass_name}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                <Input
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-9 pr-8 text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  >
                    <X className="size-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError ? (
            <div className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load history</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
                Retry
              </Button>
            </div>
          ) : (
            <DataTable
              columns={historyColumns}
              data={filteredRecords}
              loading={isLoading}
              pageSize={20}
              emptyMessage={
                search || filters.underpass_id
                  ? 'No readings match your filters'
                  : 'No readings found'
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
