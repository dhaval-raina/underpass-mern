'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { badgeVariants } from '@/components/ui/badge';
import Link from 'next/link';
import { Unlink, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MacDeviceRecord {
  id: number;
  mac_address: string;
  created_at: string;
  assignedUnderpasses: { id: number; underpass_name: string }[];
}

interface MacDeviceColumnsProps {
  onRemoveBinding: (macAddress: string) => void;
  onDeleteDevice: (id: number) => void;
}

export function getMacDeviceColumns({
  onRemoveBinding,
  onDeleteDevice,
}: MacDeviceColumnsProps): ColumnDef<MacDeviceRecord>[] {
  return [
    {
      accessorKey: 'mac_address',
      header: 'MAC address',
      cell: ({ row }) => {
        const dev = row.original;
        return (
          <div className="flex min-w-48 flex-col">
            <span className="font-mono text-xs text-foreground">{dev.mac_address}</span>
            <span className="font-mono text-xs text-muted-foreground">Device ID #{dev.id}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'assignedUnderpasses',
      header: 'Assigned underpasses',
      cell: ({ row }) => {
        const assigned = row.original.assignedUnderpasses || [];
        if (!assigned.length) {
          return <span className="text-muted-foreground">Unassigned</span>;
        }

        return (
          <div className="flex max-w-100 flex-wrap items-center gap-1.5 py-1">
            {assigned.map((u) => (
              <Link
                key={u.id}
                href={`/underpasses/${u.id}`}
                className={cn(badgeVariants({ variant: 'outline' }), 'max-w-40 font-normal')}
              >
                <span className="truncate">{u.underpass_name}</span>
              </Link>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Registered',
      cell: ({ row }) => {
        const dateStr = row.original.created_at;
        return (
          <span className="font-mono text-xs text-muted-foreground">
            {dateStr ? new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
          </span>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const dev = row.original;
        const hasAssignments = dev.assignedUnderpasses.length > 0;

        return (
          <div className="flex items-center justify-end gap-1">
            {hasAssignments && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemoveBinding(dev.mac_address)}
                className="text-muted-foreground"
                title="Unlink all underpasses"
                aria-label="Unlink all underpasses"
              >
                <Unlink strokeWidth={1.5} />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDeleteDevice(dev.id)}
              className="text-muted-foreground hover:text-destructive"
              title="Delete MAC device"
              aria-label="Delete MAC device"
            >
              <Trash2 strokeWidth={1.5} />
            </Button>
          </div>
        );
      },
    },
  ];
}
