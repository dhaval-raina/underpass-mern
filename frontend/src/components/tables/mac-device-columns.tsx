'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Unlink, Trash2, Cpu, MapPin, Calendar } from 'lucide-react';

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
      header: 'MAC Address',
      cell: ({ row }) => {
        const dev = row.original;
        return (
          <div className="flex items-center gap-2.5 min-w-50">
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Cpu className="size-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-mono text-xs font-bold text-foreground tracking-wide">
                {dev.mac_address}
              </span>
              <span className="text-[10px] text-muted-foreground">Device ID #{dev.id}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'assignedUnderpasses',
      header: 'Assigned Underpasses',
      cell: ({ row }) => {
        const assigned = row.original.assignedUnderpasses || [];
        if (!assigned.length) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-normal text-muted-foreground bg-muted/40 border border-dashed border-border/80">
              Unassigned
            </span>
          );
        }

        return (
          <div className="flex items-center gap-1.5 flex-wrap max-w-100 py-1">
            {assigned.map((u) => (
              <Link key={u.id} href={`/underpasses/${u.id}`}>
                <Badge
                  variant="outline"
                  className="px-2 py-0.5 text-xs font-medium bg-primary/5 border-primary/20 text-foreground hover:bg-primary/15 transition-colors cursor-pointer"
                >
                  <MapPin className="size-2.5 mr-1 text-primary" />
                  <span className="truncate max-w-40">{u.underpass_name}</span>
                </Badge>
              </Link>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Registered On',
      cell: ({ row }) => {
        const dateStr = row.original.created_at;
        return (
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            <Calendar className="size-3.5 text-muted-foreground shrink-0" />
            <span>{dateStr ? new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}</span>
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="text-right block pr-2">Actions</span>,
      cell: ({ row }) => {
        const dev = row.original;
        const hasAssignments = dev.assignedUnderpasses.length > 0;

        return (
          <div className="flex items-center justify-end gap-1 pr-1">
            {hasAssignments && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemoveBinding(dev.mac_address)}
                className="hover:bg-amber-500/10 hover:text-amber-600 text-muted-foreground transition-colors"
                title="Unlink all underpasses from this MAC"
              >
                <Unlink className="size-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteDevice(dev.id)}
              className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
              title="Delete MAC device"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
