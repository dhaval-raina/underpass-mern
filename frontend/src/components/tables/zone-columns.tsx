'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Zone } from '@/types';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ZoneColumnsProps {
  onDeleteZone: (id: number) => void;
}

export function getZoneColumns({ onDeleteZone }: ZoneColumnsProps): ColumnDef<Zone>[] {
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
        const zone = row.original;
        return (
          <div className="flex justify-end gap-1">
            <Link
              href={`/zones/${zone.id}/edit`}
              aria-label="Edit zone"
              title="Edit"
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'text-muted-foreground')}
            >
              <Pencil strokeWidth={1.5} />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDeleteZone(zone.id)}
              aria-label="Delete zone"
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
