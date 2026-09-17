'use client';

import { useState, useMemo, useCallback } from 'react';
import { useErrorHistory, useUnderpasses } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import {
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  Search,
  RotateCw,
  X,
  Download,
  Calendar,
  Clock,
  MapPin,
  Cpu,
  Waves,
} from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface ErrorRecord {
  id?: number;
  _id?: string;
  underpass_name?: string;
  device_id?: string;
  barrier_status?: string;
  water_level?: number;
  lidar_distance?: number;
  created_at: string;
}

const columns: ColumnDef<ErrorRecord>[] = [
  {
    accessorKey: 'underpass_name',
    header: 'Underpass Station',
    cell: ({ row }) => (
      <div className="flex items-center gap-2 min-w-45">
        <div className="size-7 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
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
      return (
        <Badge variant="destructive" className="px-2.5 py-0.5 text-xs font-medium">
          {status || 'Fault'}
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

      const isCritical = level >= 75;

      return (
        <div className="flex items-center gap-2">
          <div className="w-16 h-2 rounded-full bg-muted overflow-hidden flex">
            <div
              className={`h-full rounded-full transition-all ${
                isCritical ? 'bg-destructive animate-pulse' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, level))}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-destructive">{level}%</span>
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
    header: 'Incident Timestamp',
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

export default function ErrorHistoryPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const { data: underpasses } = useUnderpasses();
  const { data, isLoading, isError, refetch, isFetching } = useErrorHistory(1, 1000, filters);

  const records = useMemo<ErrorRecord[]>(() => {
    return (data?.data || []) as unknown as ErrorRecord[];
  }, [data]);

  // Executive KPI summary metrics
  const stats = useMemo(() => {
    const total = records.length;
    let criticalWater = 0;
    let barrierFaults = 0;

    records.forEach((r) => {
      if (r.water_level != null && r.water_level >= 75) {
        criticalWater++;
      }
      if (r.barrier_status) {
        barrierFaults++;
      }
    });

    return {
      total,
      criticalWater,
      barrierFaults,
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
      toast.error('No error records available to export');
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
    link.setAttribute('download', `error_history_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Error history exported as CSV');
  }, [records]);

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Error History & Incidents
            </h1>
            <Badge variant="destructive" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.total} Faults
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Audited system error logs, sensor anomalies, barrier malfunction incidents, and water flooding alarms.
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
            <span className="text-xs font-medium text-muted-foreground">Total Error Incidents</span>
            <div className="size-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <AlertCircle className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Logged Events</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Hardware & sensor trigger errors
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Critical Flooding Alarms</span>
            <div className="size-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <Waves className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.criticalWater}</span>
            <span className="text-xs text-muted-foreground">Severe Alarms</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-rose-500 animate-pulse" />
            Water level &gt;= 75% threshold
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Barrier Fault Logs</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <ShieldAlert className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.barrierFaults}</span>
            <span className="text-xs text-muted-foreground">Fault Triggers</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Motor & comm error events
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Incident & Malfunction Event Logs
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredRecords.length} of {records.length} error incident logs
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
                  placeholder="Search error station or device..."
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
              <p className="text-destructive font-medium text-sm">Failed to load error history</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredRecords}
                loading={isLoading}
                pageSize={20}
                emptyMessage={
                  search || filters.underpass_id
                    ? 'No error incident records match your active filter.'
                    : 'No error incidents recorded. System functioning nominally.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
