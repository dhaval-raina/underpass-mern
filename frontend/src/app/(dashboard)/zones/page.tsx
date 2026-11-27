'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useZones, useDeleteZone, useWards, useUnderpasses } from '@/hooks/use-underpasses';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getZoneColumns } from '@/components/tables/zone-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Plus,
  Search,
  RotateCw,
  X,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export default function ZonesPage() {
  const { data: zones, isLoading, isError, refetch, isFetching } = useZones();
  const deleteZone = useDeleteZone();
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const zoneList = useMemo(() => zones || [], [zones]);

  const { data: wards, isLoading: wardsLoading } = useWards();
  const { data: underpasses, isLoading: underpassesLoading } = useUnderpasses();

  // Real counts only: zones, wards, and underpasses that have a zone assigned
  const stats = useMemo(() => {
    const total = zoneList.length;
    const wardCount = wards?.length ?? 0;
    const underpassTotal = underpasses?.length ?? 0;
    const assigned = (underpasses ?? []).filter((u) => u.zones_id).length;
    return { total, wardCount, underpassTotal, assigned };
  }, [zoneList, wards, underpasses]);

  const kpis = [
    { label: 'Zones', value: stats.total, note: 'Ahmedabad Municipal Corporation', loading: isLoading },
    { label: 'Wards', value: stats.wardCount, note: `across ${stats.total} zones`, loading: wardsLoading || isLoading },
    {
      label: 'Underpasses with a zone',
      value: stats.assigned,
      note: `of ${stats.underpassTotal}`,
      loading: underpassesLoading,
    },
  ];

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
            <h1 className="text-3xl font-medium leading-tight text-foreground">
              Zones
            </h1>
            <Badge variant="secondary" className="font-mono">
              {stats.total} zones
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage geographical zone boundaries, administrative areas, and regional underpass divisions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Refresh list"
          >
            <RotateCw className={isFetching ? 'animate-spin' : undefined} strokeWidth={1.5} />
            Refresh
          </Button>

          <Link href="/zones/new" className={buttonVariants({ size: 'lg' })}>
            <Plus strokeWidth={1.5} /> Add zone
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{kpi.label}</div>
              {kpi.loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-medium leading-none tabular-nums text-foreground">{kpi.value}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{kpi.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Table Card */}
      <Card className="overflow-hidden">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-base font-medium text-foreground">
                All zones
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredZones.length} of {zoneList.length} municipal zones
              </CardDescription>
            </div>

            {/* Search Toolbar */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search zones"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-9 pr-8 text-sm"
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
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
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
