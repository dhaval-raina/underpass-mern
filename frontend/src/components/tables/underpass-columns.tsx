'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Underpass } from '@/types';
import { buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { Eye, Pencil } from 'lucide-react';
import { isUnderpassClosed } from '@/lib/barrier';
import { WaterLevelBar } from '@/components/charts/water-level';
import { cn } from '@/lib/utils';

/**
 * Column definitions for the underpass data table.
 * Renders Name (as link), Device ID, Zone, Status, Barrier, Water Level (bar with closing tick), and view/edit actions.
 */
export const columns: ColumnDef<Underpass>[] = [
  {
    accessorKey: 'underpass_name',
    header: 'Name',
    cell: ({ row }) => (
      <Link
        href={`/underpasses/${row.original._id}`}
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {row.original.underpass_name || 'Unnamed'}
      </Link>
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
    accessorKey: 'zones_id',
    header: 'Zone',
    cell: ({ row }) => <span className="text-subtle-foreground">{row.original.zones_id?.name || '-'}</span>,
  },
  {
    accessorKey: 'underpass_status',
    header: 'Status',
    cell: ({ row }) => {
      const online = row.original.underpass_status === 1;
      return (
        <span className={cn('inline-flex items-center gap-2', online ? 'text-foreground' : 'text-muted-foreground')}>
          <span className={cn('size-1.5 rounded-full', online ? 'bg-positive' : 'bg-muted-foreground/60')} />
          {online ? 'Online' : 'Offline'}
        </span>
      );
    },
  },
  {
    accessorKey: 'barrier_status_display',
    header: 'Barrier',
    cell: ({ row }) => {
      const status = row.original.barrier_status_display || row.original.barrier_status || 'Unknown';
      const isClosed = isUnderpassClosed(row.original.barrier_status, row.original.slaves);
      return <span className={isClosed ? 'font-medium text-destructive' : 'text-subtle-foreground'}>{status}</span>;
    },
  },
  {
    accessorKey: 'percentage',
    header: 'Water level',
    cell: ({ row }) => <WaterLevelBar percentage={row.original.percentage} />,
  },
  {
    id: 'actions',
    cell: ({ row }) => (
      <div className="flex justify-end gap-1">
        <Link
          href={`/underpasses/${row.original._id}`}
          aria-label="View underpass"
          title="View"
          className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'text-muted-foreground')}
        >
          <Eye strokeWidth={1.5} />
        </Link>
        <Link
          href={`/underpasses/${row.original._id}/edit`}
          aria-label="Edit underpass"
          title="Edit"
          className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'text-muted-foreground')}
        >
          <Pencil strokeWidth={1.5} />
        </Link>
      </div>
    ),
  },
];
