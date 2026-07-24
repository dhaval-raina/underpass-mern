'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Underpass } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Eye, Pencil } from 'lucide-react';
import { isUnderpassClosed } from '@/lib/barrier';

/**
 * Column definitions for the underpass data table.
 * Renders Name (as link), Device ID, Zone, Status badge, Barrier badge, Water Level %, and action buttons (view/edit).
 */
export const columns: ColumnDef<Underpass>[] = [
  {
    accessorKey: 'underpass_name',
    header: 'Name',
    cell: ({ row }) => (
      <Link href={`/underpasses/${row.original._id}`} className="font-medium hover:underline">
        {row.original.underpass_name || 'Unnamed'}
      </Link>
    ),
  },
  {
    accessorKey: 'device_id',
    header: 'Device ID',
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm font-mono">{row.original.device_id || '-'}</span>
    ),
  },
  {
    accessorKey: 'zones_id',
    header: 'Zone',
    cell: ({ row }) => row.original.zones_id?.name || '-',
  },
  {
    accessorKey: 'underpass_status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant={row.original.underpass_status === 1 ? 'default' : 'destructive'}>
        {row.original.underpass_status === 1 ? 'Online' : 'Offline'}
      </Badge>
    ),
  },
  {
    accessorKey: 'barrier_status_display',
    header: 'Barrier',
    cell: ({ row }) => {
      const status = row.original.barrier_status_display || row.original.barrier_status || 'Unknown';
      const isClosed = isUnderpassClosed(row.original.barrier_status, row.original.slaves);
      return <Badge variant={isClosed ? 'destructive' : 'secondary'}>{status}</Badge>;
    },
  },
  {
    accessorKey: 'percentage',
    header: 'Water Level',
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.percentage != null ? `${row.original.percentage}%` : '-'}
      </span>
    ),
  },
  {
    id: 'actions',
    cell: ({ row }) => (
      <div className="flex gap-1">
        <Link href={`/underpasses/${row.original._id}`}>
          <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
        </Link>
        <Link href={`/underpasses/${row.original._id}/edit`}>
          <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
        </Link>
      </div>
    ),
  },
];
