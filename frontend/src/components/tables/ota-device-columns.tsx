'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface OtaDeviceRecord {
  id: number;
  underpass_name: string;
  device_id: string | null;
  mac_id: string | null;
  ota_status: number | null;
  ota_updated_at: string | null;
}

interface OtaDeviceColumnsProps {
  onResetOta: (id: number) => void;
  isResettingId?: number | null;
}

export function getOtaDeviceColumns({
  onResetOta,
  isResettingId,
}: OtaDeviceColumnsProps): ColumnDef<OtaDeviceRecord>[] {
  return [
    {
      accessorKey: 'underpass_name',
      header: 'Underpass',
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex min-w-48 flex-col">
            <Link
              href={`/underpasses/${u.id}`}
              className="truncate font-medium text-foreground underline-offset-4 hover:underline"
            >
              {u.underpass_name}
            </Link>
            <span className="font-mono text-xs text-muted-foreground">Station #{u.id}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'mac_id',
      header: 'MAC address',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.mac_id || '-'}</span>
      ),
    },
    {
      accessorKey: 'ota_status',
      header: 'Firmware',
      cell: ({ row }) => {
        const status = row.original.ota_status;
        if (status === 1 || status === 0) {
          const updated = status === 1;
          return (
            <span className={cn('inline-flex items-center gap-2', updated ? 'text-foreground' : 'text-muted-foreground')}>
              <span className={cn('size-1.5 rounded-full', updated ? 'bg-positive' : 'bg-muted-foreground/60')} />
              {updated ? 'Updated' : 'Pending'}
            </span>
          );
        }
        return <span className="text-muted-foreground">N/A</span>;
      },
    },
    {
      accessorKey: 'ota_updated_at',
      header: 'Last deployed',
      cell: ({ row }) => {
        const dateStr = row.original.ota_updated_at;
        return (
          <span className="font-mono text-xs text-muted-foreground">
            {dateStr ? new Date(dateStr).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
          </span>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const u = row.original;
        const isResetting = isResettingId === u.id;

        return (
          <div className="flex items-center justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onResetOta(u.id)}
              disabled={isResetting}
              title="Reset OTA status to pending"
            >
              <RotateCcw className={cn('size-4', isResetting && 'animate-spin')} strokeWidth={1.5} />
              Reset
            </Button>
          </div>
        );
      },
    },
  ];
}
