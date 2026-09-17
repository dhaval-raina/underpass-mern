'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useZones, useDeleteZone } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getZoneColumns } from '@/components/tables/zone-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Plus,
  Search,
  MapPin,
  Layers,
  RotateCw,
  X,
  Building2,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';

export default function ZonesPage() {
  const { data: zones, isLoading, isError, refetch, isFetching } = useZones();
  const deleteZone = useDeleteZone();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const zoneList = useMemo(() => zones || [], [zones]);

  const stats = useMemo(() => {
    const total = zoneList.length;
    return {
      total,
    };
  }, [zoneList]);

  const filteredZones = useMemo(() => {
    if (!search.trim()) return zoneList;
    const q = search.toLowerCase();
    return zoneList.filter(
      (z) => z.name.toLowerCase().includes(q) || String(z.id).includes(q)
    );
  }, [zoneList, search]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteId) return;
    try {
      await deleteZone.mutateAsync(deleteId);
      toast.success('Zone deleted successfully');
      setDeleteId(null);
    } catch {
      toast.error('Failed to delete zone');
    }
  }, [deleteId, deleteZone]);

  const columns = useMemo(
    () => getZoneColumns({ onDeleteZone: (id) => setDeleteId(id) }),
    []
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Municipal Zones
            </h1>
            <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.total} Zones
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage geographical zone boundaries, administrative areas, and regional underpass divisions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3 rounded-xl shadow-xs"
            title="Refresh list"
          >
            <RotateCw className={`size-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Link href="/zones/new">
            <Button size="sm" className="h-9 px-4 rounded-xl shadow-sm font-semibold">
              <Plus className="size-4 mr-1.5" /> Add New Zone
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Municipal Zones</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <MapPin className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Defined Zones</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Ahmedabad Municipal Corporation
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Regional Status</span>
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Layers className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">100%</span>
            <span className="text-xs text-muted-foreground">Mapped</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active boundary coverage
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Infrastructure Allocation</span>
            <div className="size-8 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">Citywide</span>
            <span className="text-xs text-muted-foreground">Coverage</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Wards & underpass grouping
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Zone Directory
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredZones.length} of {zoneList.length} municipal zones
              </CardDescription>
            </div>

            {/* Search Toolbar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search zone name or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 text-xs pl-9 pr-8 rounded-xl bg-background/80"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="text-center py-16 px-4">
              <p className="text-destructive font-medium text-sm">Failed to load municipal zones</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredZones}
                loading={isLoading}
                pageSize={10}
                emptyMessage={
                  search
                    ? 'No zones match your search.'
                    : 'No zones found. Create your first zone.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete Zone"
        description="Are you sure you want to delete this zone? Wards and underpasses associated with this zone will need reassignment."
        confirmLabel="Delete Zone"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteZone.isPending}
      />
    </div>
  );
}
