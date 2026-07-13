'use client';

import { useState, useMemo } from 'react';
import { useErrorHistory, useUnderpasses } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/tables/data-table';
import { History } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';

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
      <span className="font-medium">{row.original.underpass_name || '-'}</span>
    ),
  },
  {
    accessorKey: 'device_id',
    header: 'Device ID',
    cell: ({ row }) => (
      <span className="text-muted-foreground font-mono text-xs">{row.original.device_id || '-'}</span>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier Status',
    cell: ({ row }) => {
      const status = row.original.barrier_status;
      return (
        <Badge variant={status === '1' ? 'default' : 'destructive'}>
          {status || '-'}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'water_level',
    header: 'Water Level',
    cell: ({ row }) => (
      <span>{row.original.water_level != null ? `${row.original.water_level}%` : '-'}</span>
    ),
  },
  {
    accessorKey: 'lidar_distance',
    header: 'LiDAR',
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.lidar_distance ?? '-'}</span>
    ),
  },
  {
    accessorKey: 'created_at',
    header: 'Date/Time',
    cell: ({ row }) => {
      const date = row.original.created_at;
      return (
        <span className="text-muted-foreground">
          {date ? format(new Date(date), 'dd MMM yyyy HH:mm:ss') : '-'}
        </span>
      );
    },
  },
];

export default function HistoryPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const { data: underpasses } = useUnderpasses();
  const { data, isLoading, isError, refetch } = useErrorHistory(1, 1000, filters);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  if (isError) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load history</p>
        <Button onClick={() => refetch()} variant="outline" className="mt-4">Retry</Button>
      </div>
    );
  }

  const records = (data?.data || []) as unknown as HistoryRecord[];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-muted-foreground" />
        <h1 className="text-3xl font-bold">History</h1>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Underpass:</label>
              <select
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={filters.underpass_id || ''}
                onChange={(e) => handleFilterChange('underpass_id', e.target.value)}
              >
                <option value="">All</option>
                {underpasses?.map((u) => (
                  <option key={u._id} value={u._id}>{u.underpass_name}</option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={historyColumns}
            data={records}
            loading={isLoading}
            pageSize={20}
            emptyMessage="No history records found."
          />
        </CardContent>
      </Card>
    </div>
  );
}
