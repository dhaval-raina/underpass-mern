'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Ward } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Pencil, Trash2, Calendar, MapPin, Building } from 'lucide-react';
import { getAvatarColors, getInitials } from '@/components/users/underpass-admin-details-dialog';

interface WardColumnsProps {
  onDeleteWard: (id: number) => void;
}

export function getWardColumns({ onDeleteWard }: WardColumnsProps): ColumnDef<Ward>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Ward Name',
      cell: ({ row }) => {
        const ward = row.original;
        const gradient = getAvatarColors(ward.name, ward.id);
        const initials = getInitials(ward.name);

        return (
          <div className="flex items-center gap-3 min-w-50">
            <div
              className={`size-9 rounded-xl bg-linear-to-br ${gradient} flex items-center justify-center text-xs font-bold shadow-xs shrink-0 select-none`}
            >
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">
                {ward.name}
              </span>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Building className="size-3 text-muted-foreground" /> Ward ID #{ward.id}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'zone_name',
      header: 'Parent Zone',
      cell: ({ row }) => {
        const ward = row.original;
        const zoneName = ward.zone_name || `Zone #${ward.zones_id}`;
        return (
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="px-2.5 py-1 text-xs font-medium bg-primary/5 border-primary/20 text-foreground">
              <MapPin className="size-3 mr-1 text-primary" />
              {zoneName}
            </Badge>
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
        const ward = row.original;
        return (
          <div className="flex items-center justify-end gap-1 pr-1">
            <Link href={`/wards/${ward.id}/edit`}>
              <Button
                variant="ghost"
                size="icon-xs"
                className="hover:bg-accent transition-colors"
                title="Edit ward"
              >
                <Pencil className="size-3.5" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteWard(ward.id)}
              className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
              title="Delete ward"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
