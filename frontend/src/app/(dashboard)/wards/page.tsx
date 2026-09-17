'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useWards, useDeleteWard, useZones } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getWardColumns } from '@/components/tables/ward-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Plus,
  Search,
  Building,
  MapPin,
  Layers,
  RotateCw,
  X,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

export default function WardsPage() {
  const { data: wards, isLoading, isError, refetch, isFetching } = useWards();
  const { data: zones } = useZones();
  const deleteWard = useDeleteWard();

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const wardList = useMemo(() => wards || [], [wards]);

  // Executive KPI summary metrics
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
      toast.success('Ward deleted successfully');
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
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Administrative Wards
            </h1>
            <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.total} Wards
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage municipal wards, zonal mappings, and local jurisdiction divisions.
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

          <Link href="/wards/new">
            <Button size="sm" className="h-9 px-4 rounded-xl shadow-sm font-semibold">
              <Plus className="size-4 mr-1.5" /> Add New Ward
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Wards</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Building className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Wards</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Administrative wards in operation
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Zonal Distribution</span>
            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <MapPin className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.distinctZones}</span>
            <span className="text-xs text-muted-foreground">Active Zones</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Distributed across municipal zones
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Average Density</span>
            <div className="size-8 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Layers className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.avgPerZone}</span>
            <span className="text-xs text-muted-foreground">Wards / Zone</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Average zonal allocation ratio
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Ward Directory
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredWards.length} of {wardList.length} administrative wards
              </CardDescription>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Zone Selector Filter */}
              {zones && zones.length > 0 && (
                <div className="relative min-w-[160px]">
                  <select
                    value={zoneFilter}
                    onChange={(e) => setZoneFilter(e.target.value)}
                    className="h-9 w-full rounded-xl border border-input bg-background/80 px-3 text-xs font-medium cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="Filter by Zone"
                  >
                    <option value="all">All Zones ({zones.length})</option>
                    {zones.map((z) => (
                      <option key={z.id} value={String(z.id)}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Search Box */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search ward name, zone, ID..."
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
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="text-center py-16 px-4">
              <p className="text-destructive font-medium text-sm">Failed to load administrative wards</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredWards}
                loading={isLoading}
                pageSize={10}
                emptyMessage={
                  search || zoneFilter !== 'all'
                    ? 'No wards match your active filter criteria.'
                    : 'No wards found. Create your first ward.'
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
        title="Delete Ward"
        description="Are you sure you want to delete this ward? Underpasses associated with this ward may lose their ward assignment."
        confirmLabel="Delete Ward"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteWard.isPending}
      />
    </div>
  );
}
