'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { RotateCcw, Cpu, MapPin, Calendar, Clock } from 'lucide-react';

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
      header: 'Underpass Station',
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex items-center gap-2.5 min-w-50">
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <MapPin className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <Link
                href={`/underpasses/${u.id}`}
                className="text-xs font-semibold text-foreground hover:text-primary transition-colors truncate hover:underline"
              >
                {u.underpass_name}
              </Link>
              <span className="text-[10px] text-muted-foreground">Station #{u.id}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'mac_id',
      header: 'Hardware MAC ID',
      cell: ({ row }) => {
        const mac = row.original.mac_id;
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Cpu className="size-3 text-muted-foreground shrink-0" />
            <span>{mac || '-'}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'ota_status',
      header: 'Firmware Status',
      cell: ({ row }) => {
        const status = row.original.ota_status;
        if (status === 1) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Updated
            </span>
          );
        }
        if (status === 0) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
              Pending
            </span>
          );
        }
        return (
          <Badge variant="secondary" className="text-xs px-2 py-0">
            N/A
          </Badge>
        );
      },
    },
    {
      accessorKey: 'ota_updated_at',
      header: 'Last Deployed',
      cell: ({ row }) => {
        const dateStr = row.original.ota_updated_at;
        return (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <Clock className="size-3 text-muted-foreground shrink-0" />
            <span>{dateStr ? new Date(dateStr).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}</span>
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="text-right block pr-2">Actions</span>,
      cell: ({ row }) => {
        const u = row.original;
        const isResetting = isResettingId === u.id;

        return (
          <div className="flex items-center justify-end pr-1">
            <Button
              variant="outline"
              size="xs"
              onClick={() => onResetOta(u.id)}
              disabled={isResetting}
              className="h-7 text-xs rounded-lg"
              title="Reset OTA status to pending"
            >
              <RotateCcw className={`size-3 mr-1 ${isResetting ? 'animate-spin' : ''}`} />
              Reset
            </Button>
          </div>
        );
      },
    },
  ];
}
