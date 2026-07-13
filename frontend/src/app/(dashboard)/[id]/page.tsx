'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useUnderpass, useUnderpassHistory, useChangeBarrier } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/tables/data-table';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { WaterLevelGauge } from '@/components/charts/water-level-gauge';
import { HistoryChart } from '@/components/charts/history-chart';
import { toast } from 'sonner';
import { ArrowUp, ArrowDown, ArrowLeft, Activity, MapPin, Ruler, Video, AlertCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { UnderpassHistory } from '@/types';
import { format } from 'date-fns';

const historyColumns: ColumnDef<UnderpassHistory>[] = [
  {
    accessorKey: 'created_at',
    header: 'Timestamp',
    cell: ({ row }) => format(new Date(row.original.created_at), 'dd MMM yyyy HH:mm:ss'),
  },
  {
    accessorKey: 'percentage',
    header: 'Water Level',
    cell: ({ row }) => (
      <span>{row.original.percentage != null ? `${row.original.percentage}%` : '-'}</span>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier Status',
  },
  {
    accessorKey: 'lidar_distance',
    header: 'LiDAR',
    cell: ({ row }) => (
      <span>{row.original.lidar_distance != null ? `${row.original.lidar_distance}cm` : '-'}</span>
    ),
  },
  {
    accessorKey: 'submersible_value',
    header: 'Submersible',
    cell: ({ row }) => row.original.submersible_value ?? '-',
  },
  {
    accessorKey: 'water_level',
    header: 'Water Level (calc)',
    cell: ({ row }) => (
      <span>{row.original.water_level != null ? `${row.original.water_level}cm` : '-'}</span>
    ),
  },
  {
    accessorKey: 'version',
    header: 'Version',
  },
];

export default function UnderpassDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: underpass, isLoading, isError, refetch } = useUnderpass(id);
  const { data: historyData, isLoading: historyLoading } = useUnderpassHistory(id);
  const changeBarrier = useChangeBarrier();
  const [confirmAction, setConfirmAction] = useState<'up' | 'down' | null>(null);

  const handleBarrierAction = async (action: 'up' | 'down') => {
    try {
      await changeBarrier.mutateAsync({
        underpass_id: Number(underpass?._id),
        device_id: Number(underpass?.device_id),
        action,
      });
      toast.success(`Barrier ${action === 'up' ? 'opened' : 'closed'} command sent`);
    } catch {
      toast.error('Failed to send barrier command');
    } finally {
      setConfirmAction(null);
    }
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg font-medium text-destructive">Failed to load underpass details</p>
        <Button onClick={() => refetch()} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!underpass) {
    return <div className="text-center text-muted-foreground py-12">Underpass not found</div>;
  }

  const barrierClosed =
    (underpass.barrier_status_display || underpass.barrier_status || '').toLowerCase() === 'closed';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{underpass.underpass_name || 'Unnamed'}</h1>
          <p className="text-sm text-muted-foreground">
            Device: <span className="font-mono">{underpass.device_id || '-'}</span>
            {underpass.mac_id && (
              <>
                {' | '}MAC: <span className="font-mono">{underpass.mac_id}</span>
              </>
            )}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge
            variant={underpass.underpass_status === 1 ? 'default' : 'destructive'}
            className="text-sm"
          >
            {underpass.underpass_status === 1 ? 'Online' : 'Offline'}
          </Badge>
          <Badge variant={barrierClosed ? 'destructive' : 'secondary'} className="text-sm">
            {underpass.barrier_status_display || underpass.barrier_status || 'Unknown'}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Location
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{underpass.address || 'No address'}</p>
            {underpass.zones_id && (
              <p className="text-xs text-muted-foreground mt-1">
                Zone: {underpass.zones_id.name}
                {underpass.ward_id && ` / Ward: ${underpass.ward_id.name}`}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Ruler className="h-4 w-4" /> Dimensions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Height: {underpass.height || '-'} | Closing: {underpass.closing_height || '-'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              LiDAR: {underpass.lidar_distance != null ? `${underpass.lidar_distance}cm` : '-'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" /> Water Level
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {underpass.percentage != null ? `${underpass.percentage}%` : 'N/A'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Status: {underpass.water_status || 'Normal'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Video className="h-4 w-4" /> RTSP
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm truncate">{underpass.rtsp_url || 'No camera'}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Water Level Gauge</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center py-4">
            <WaterLevelGauge percentage={underpass.percentage} />
          </CardContent>
        </Card>

        {underpass.slaves && underpass.slaves.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Dual Barriers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {underpass.slaves.map((slave, i) => (
                  <div key={i} className="flex gap-4 text-sm items-center">
                    <span className="text-muted-foreground w-16">Slave {i + 1}:</span>
                    <Badge variant={slave.left_status === 2 ? 'destructive' : 'secondary'}>
                      Left: {slave.left_status ?? 'N/A'}
                    </Badge>
                    <Badge variant={slave.right_status === 2 ? 'destructive' : 'secondary'}>
                      Right: {slave.right_status ?? 'N/A'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manual Barrier Control</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <Button
            onClick={() => setConfirmAction('up')}
            disabled={changeBarrier.isPending}
            variant="default"
          >
            <ArrowUp className="mr-2 h-4 w-4" /> Open Barrier
          </Button>
          <Button
            onClick={() => setConfirmAction('down')}
            disabled={changeBarrier.isPending}
            variant="destructive"
          >
            <ArrowDown className="mr-2 h-4 w-4" /> Close Barrier
          </Button>
        </CardContent>
      </Card>

      <HistoryChart data={historyData?.data || []} loading={historyLoading} />

      <Card>
        <CardHeader>
          <CardTitle>History Table</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={historyColumns}
            data={historyData?.data || []}
            loading={historyLoading}
            pageSize={10}
            emptyMessage="No history records found."
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => { if (!open) setConfirmAction(null); }}
        title={confirmAction === 'up' ? 'Open Barrier' : 'Close Barrier'}
        description={
          confirmAction === 'up'
            ? `Are you sure you want to open the barrier at ${underpass.underpass_name || 'this underpass'}?`
            : `Are you sure you want to close the barrier at ${underpass.underpass_name || 'this underpass'}?`
        }
        confirmLabel={confirmAction === 'up' ? 'Open' : 'Close'}
        variant={confirmAction === 'down' ? 'destructive' : 'default'}
        onConfirm={() => confirmAction && handleBarrierAction(confirmAction)}
        loading={changeBarrier.isPending}
      />
    </div>
  );
}
