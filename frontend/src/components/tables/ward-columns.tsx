'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Ward } from '@/types';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WardColumnsProps {
  onDeleteWard: (id: number) => void;
}

export function getWardColumns({ onDeleteWard }: WardColumnsProps): ColumnDef<Ward>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => (
        <span className="font-medium text-foreground">{row.original.name}</span>
      ),
    },
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">{row.original.id}</span>
      ),
    },
    {
      accessorKey: 'zone_name',
      header: 'Zone',
      cell: ({ row }) => {
        const ward = row.original;
        return (
          <span className="text-subtle-foreground">
            {ward.zone_name || <span className="font-mono text-xs">Zone {ward.zones_id}</span>}
          </span>
        );
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Created',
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
        const ward = row.original;
        return (
          <div className="flex justify-end gap-1">
            <Link
              href={`/wards/${ward.id}/edit`}
              aria-label="Edit ward"
              title="Edit"
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'text-muted-foreground')}
            >
              <Pencil strokeWidth={1.5} />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDeleteWard(ward.id)}
              aria-label="Delete ward"
              title="Delete"
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 strokeWidth={1.5} />
            </Button>
          </div>
        );
      },
    },
  ];
}
