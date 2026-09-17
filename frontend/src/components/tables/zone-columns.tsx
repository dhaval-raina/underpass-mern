'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Zone } from '@/types';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Trash2, Calendar, MapPin } from 'lucide-react';
import { getAvatarColors, getInitials } from '@/components/users/underpass-admin-details-dialog';

interface ZoneColumnsProps {
  onDeleteZone: (id: number) => void;
}

export function getZoneColumns({ onDeleteZone }: ZoneColumnsProps): ColumnDef<Zone>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Zone Name',
      cell: ({ row }) => {
        const zone = row.original;
        const gradient = getAvatarColors(zone.name, zone.id);
        const initials = getInitials(zone.name);

        return (
          <div className="flex items-center gap-3 min-w-50">
            <div
              className={`size-9 rounded-xl bg-linear-to-br ${gradient} flex items-center justify-center text-xs font-bold shadow-xs shrink-0 select-none`}
            >
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">
                {zone.name}
              </span>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <MapPin className="size-3 text-primary" /> Zone ID #{zone.id}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Created On',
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
        const zone = row.original;
        return (
          <div className="flex items-center justify-end gap-1 pr-1">
            <Link href={`/zones/${zone.id}/edit`}>
              <Button
                variant="ghost"
                size="icon-xs"
                className="hover:bg-accent transition-colors"
                title="Edit zone"
              >
                <Pencil className="size-3.5" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteZone(zone.id)}
              className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
              title="Delete zone"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
