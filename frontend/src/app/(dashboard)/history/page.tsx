'use client';

import { useState, useMemo, useCallback } from 'react';
import { useErrorHistory, useUnderpasses } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import {
  History,
  Activity,
  Waves,
  Shield,
  Search,
  RotateCw,
  X,
  Download,
  Calendar,
  Clock,
  MapPin,
  Cpu,
} from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { toast } from 'sonner';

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
    header: 'Underpass Station',
    cell: ({ row }) => (
      <div className="flex items-center gap-2 min-w-45">
        <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MapPin className="size-3.5" />
        </div>
        <span className="text-xs font-semibold text-foreground truncate">
          {row.original.underpass_name || 'Station #'+(row.original.id || '-')}
        </span>
      </div>
    ),
  },
  {
    accessorKey: 'device_id',
    header: 'Device ID',
    cell: ({ row }) => (
      <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <Cpu className="size-3 text-muted-foreground shrink-0" />
        <span>{row.original.device_id || '-'}</span>
      </div>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier Status',
    cell: ({ row }) => {
      const status = row.original.barrier_status;
      const isOpen = status === '1' || status?.toLowerCase() === 'open';
      const isClosed = status === '2' || status?.toLowerCase() === 'closed';

      if (isOpen) {
        return (
          <Badge variant="outline" className="px-2 py-0.5 text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
            Open
          </Badge>
        );
      }
      if (isClosed) {
        return (
          <Badge variant="destructive" className="px-2 py-0.5 text-xs">
            Closed
          </Badge>
        );
      }
      return (
        <Badge variant="secondary" className="px-2 py-0.5 text-xs">
          {status || 'Normal'}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'water_level',
    header: 'Water Level',
    cell: ({ row }) => {
      const level = row.original.water_level;
      if (level == null) return <span className="text-muted-foreground text-xs">-</span>;

      const isHigh = level >= 75;
      const isMedium = level >= 40 && level < 75;

      return (
        <div className="flex items-center gap-2">
          <div className="w-16 h-2 rounded-full bg-muted overflow-hidden flex">
            <div
              className={`h-full rounded-full transition-all ${
                isHigh ? 'bg-rose-500' : isMedium ? 'bg-amber-500' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, level))}%` }}
            />
          </div>
          <span className="text-xs font-mono font-medium">{level}%</span>
        </div>
      );
    },
  },
  {
    accessorKey: 'lidar_distance',
    header: 'LiDAR Sensor',
    cell: ({ row }) => {
      const distance = row.original.lidar_distance;
      return (
        <span className="text-xs text-muted-foreground font-mono">
          {distance != null ? `${distance} cm` : '-'}
        </span>
      );
    },
  },
  {
    accessorKey: 'created_at',
    header: 'Timestamp',
    cell: ({ row }) => {
      const date = row.original.created_at;
      return (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
          <Clock className="size-3 text-muted-foreground shrink-0" />
          <span>{date ? format(new Date(date), 'dd MMM yyyy HH:mm:ss') : '-'}</span>
        </div>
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

  // Executive KPI summary metrics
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
      toast.error('No telemetry records available to export');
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
    toast.success('Telemetry history exported as CSV');
  }, [records]);

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Telemetry History Logs
            </h1>
            <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.total} Records
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Real-time IoT water level measurements, barrier position states, and LiDAR telemetry sensor feeds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3 rounded-xl shadow-xs"
            title="Refresh logs"
          >
            <RotateCw className={`size-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!records.length}
            className="h-9 px-3 rounded-xl shadow-xs font-medium"
          >
            <Download className="size-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Telemetry Logs</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Activity className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Datapoints</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Captured from active field sensors
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Average Water Level</span>
            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Waves className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.avgWater}%</span>
            <span className="text-xs text-muted-foreground">Average</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-blue-500 animate-pulse" />
            Overall drainage equilibrium
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Barrier Deployments</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Shield className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.closedCount}</span>
            <span className="text-xs text-muted-foreground">Closed Events</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Safety closure log entries
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Sensor Telemetry Stream
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredRecords.length} of {records.length} captured sensor records
              </CardDescription>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Underpass Selector */}
              {underpasses && underpasses.length > 0 && (
                <div className="relative min-w-[180px]">
                  <select
                    value={filters.underpass_id || ''}
                    onChange={(e) => handleFilterChange('underpass_id', e.target.value)}
                    className="h-9 w-full rounded-xl border border-input bg-background/80 px-3 text-xs font-medium cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="Filter by Underpass"
                  >
                    <option value="">All Underpasses ({underpasses.length})</option>
                    {underpasses.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.underpass_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Search Box */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search station or device..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 text-xs pl-9 pr-8 rounded-xl bg-background/80"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="text-center py-16 px-4">
              <p className="text-destructive font-medium text-sm">Failed to load telemetry history</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={historyColumns}
                data={filteredRecords}
                loading={isLoading}
                pageSize={20}
                emptyMessage={
                  search || filters.underpass_id
                    ? 'No telemetry logs match your active filter.'
                    : 'No telemetry history records found.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
