'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useWards, useDeleteWard, useZones } from '@/hooks/use-underpasses';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getWardColumns } from '@/components/tables/ward-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Search, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';

export default function WardsPage() {
  const { data: wards, isLoading, isError, refetch, isFetching } = useWards();
  const { data: zones, isLoading: zonesLoading } = useZones();
  const deleteWard = useDeleteWard();

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const wardList = useMemo(() => wards || [], [wards]);

  // Counts derived from the ward list: total, distinct zones referenced, and wards per zone
  const stats = useMemo(() => {
    const total = wardList.length;
    const distinctZones = new Set(wardList.map((w) => w.zones_id)).size;
    const avgPerZone = distinctZones > 0 ? (total / distinctZones).toFixed(1) : '0';

    return {
      total,
      distinctZones,
      avgPerZone,
    };
  }, [wardList]);

  const kpis = [
    { label: 'Wards', value: stats.total, note: `across ${stats.distinctZones} zones`, loading: isLoading },
    {
      label: 'Zones with wards',
      value: stats.distinctZones,
      note: `of ${zones?.length ?? 0} zones`,
      loading: isLoading || zonesLoading,
    },
    { label: 'Wards per zone', value: stats.avgPerZone, note: 'average', loading: isLoading },
  ];

  const filteredWards = useMemo(() => {
    return wardList.filter((ward) => {
      if (zoneFilter !== 'all' && String(ward.zones_id) !== zoneFilter) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = ward.name.toLowerCase().includes(q);
        const matchesZone = ward.zone_name?.toLowerCase().includes(q) ?? false;
        const matchesId = String(ward.id).includes(q);
        if (!matchesName && !matchesZone && !matchesId) return false;
      }

      return true;
    });
  }, [wardList, search, zoneFilter]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteId) return;
    try {
      await deleteWard.mutateAsync(deleteId);
      toast.success('Ward deleted');
      setDeleteId(null);
    } catch {
      toast.error('Failed to delete ward');
    }
  }, [deleteId, deleteWard]);

  const columns = useMemo(
    () => getWardColumns({ onDeleteWard: (id) => setDeleteId(id) }),
    []
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-medium leading-tight text-foreground">Wards</h1>
            <Badge variant="secondary" className="font-mono">
              {stats.total} wards
            </Badge>
          </div>
          <p className="text-sm text-subtle-foreground">Municipal wards and the zone each belongs to</p>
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

          <Link href="/wards/new" className={buttonVariants({ size: 'lg' })}>
            <Plus strokeWidth={1.5} /> Add ward
          </Link>
        </div>
      </div>

      {/* Stats */}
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

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base font-medium text-foreground">All wards</CardTitle>
              <CardDescription className="font-mono text-xs text-muted-foreground">
                {filteredWards.length} of {wardList.length}
              </CardDescription>
            </div>

            {/* Filter and search */}
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              {zones && zones.length > 0 && (
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors duration-150 ease-ui focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-44 dark:bg-input/30"
                  aria-label="Filter by zone"
                >
                  <option value="all">All zones ({zones.length})</option>
                  {zones.map((z) => (
                    <option key={z.id} value={String(z.id)}>
                      {z.name}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <Input
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-9 pr-8 text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  >
                    <X className="size-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError ? (
            <div className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load wards</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
                Retry
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredWards}
              loading={isLoading}
              pageSize={10}
              emptyMessage={
                search || zoneFilter !== 'all'
                  ? 'No wards match the current filters'
                  : 'No wards yet'
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete ward"
        description="Underpasses assigned to this ward may lose their ward assignment."
        confirmLabel="Delete ward"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteWard.isPending}
      />
    </div>
  );
}
