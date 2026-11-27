'use client';

import { useState, useMemo, useCallback } from 'react';
import { useMacBinding, useBindMac, useRemoveMacBinding, useDeleteMacDevice } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/tables/data-table';
import { getMacDeviceColumns, MacDeviceRecord } from '@/components/tables/mac-device-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Loader2, Search, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function MacBindingPage() {
  const { data, isLoading, isError, refetch, isFetching } = useMacBinding();
  const bindMac = useBindMac();
  const removeBinding = useRemoveMacBinding();
  const deleteMacDevice = useDeleteMacDevice();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [underpassSearch, setUnderpassSearch] = useState('');
  const [macId, setMacId] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [deleteDeviceId, setDeleteDeviceId] = useState<number | null>(null);

  const underpasses = useMemo(() => data?.underpasses || [], [data]);
  const macdevices = useMemo(() => data?.macdevices || [], [data]);

  // Stats across every underpass and MAC device returned by /api/mac-binding (not paginated)
  const stats = useMemo(() => {
    const totalDevices = macdevices.length;
    const boundUnderpasses = underpasses.filter((u) => u.mac_id).length;
    const unboundUnderpasses = underpasses.length - boundUnderpasses;

    return {
      totalDevices,
      boundUnderpasses,
      unboundUnderpasses,
      totalUnderpasses: underpasses.length,
      boundPct: underpasses.length > 0 ? Math.round((boundUnderpasses / underpasses.length) * 100) : 0,
    };
  }, [underpasses, macdevices]);

  const kpis = [
    { label: 'MAC devices', value: stats.totalDevices, note: 'registered' },
    {
      label: 'Underpasses with a MAC',
      value: `${stats.boundPct}%`,
      note: `${stats.boundUnderpasses} of ${stats.totalUnderpasses}`,
    },
    { label: 'Underpasses without a MAC', value: stats.unboundUnderpasses, note: `of ${stats.totalUnderpasses}` },
  ];

  // Transform raw devices to MacDeviceRecord rows
  const deviceRecords = useMemo<MacDeviceRecord[]>(() => {
    return macdevices.map((dev) => {
      const assigned = underpasses.filter((u) => u.mac_id === dev.mac_address);
      return {
        id: dev.id,
        mac_address: dev.mac_address,
        created_at: dev.created_at,
        assignedUnderpasses: assigned.map((u) => ({ id: u.id, underpass_name: u.underpass_name })),
      };
    });
  }, [macdevices, underpasses]);

  // Filtered devices for DataTable
  const filteredRecords = useMemo(() => {
    if (!tableSearch.trim()) return deviceRecords;
    const q = tableSearch.toLowerCase();
    return deviceRecords.filter((dev) => {
      const matchMac = dev.mac_address.toLowerCase().includes(q);
      const matchUnderpass = dev.assignedUnderpasses.some((u) =>
        u.underpass_name.toLowerCase().includes(q)
      );
      return matchMac || matchUnderpass;
    });
  }, [deviceRecords, tableSearch]);

  // Filtered underpasses in selector
  const selectorUnderpasses = useMemo(() => {
    if (!underpassSearch.trim()) return underpasses;
    const q = underpassSearch.toLowerCase();
    return underpasses.filter(
      (u) =>
        u.underpass_name.toLowerCase().includes(q) ||
        (u.mac_id?.toLowerCase().includes(q) ?? false)
    );
  }, [underpasses, underpassSearch]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === selectorUnderpasses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectorUnderpasses.map((u) => u.id));
    }
  };

  const handleBind = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIds.length) {
      toast.error('Select at least one underpass');
      return;
    }
    if (!macId.trim()) {
      toast.error('MAC address is required');
      return;
    }
    try {
      await bindMac.mutateAsync({ underpass_ids: selectedIds, mac_id: macId.trim() });
      toast.success('MAC address bound');
      setSelectedIds([]);
      setMacId('');
    } catch {
      toast.error('Failed to bind MAC address');
    }
  };

  const handleRemoveBinding = useCallback(
    async (macAddress: string) => {
      try {
        await removeBinding.mutateAsync({ mac_id: macAddress });
        toast.success('MAC binding removed');
      } catch {
        toast.error('Failed to remove MAC binding');
      }
    },
    [removeBinding]
  );

  const handleDeleteDevice = useCallback(async () => {
    if (!deleteDeviceId) return;
    try {
      await deleteMacDevice.mutateAsync(deleteDeviceId);
      toast.success('MAC device deleted');
      setDeleteDeviceId(null);
    } catch {
      toast.error('Failed to delete MAC device');
    }
  }, [deleteDeviceId, deleteMacDevice]);

  const columns = useMemo(
    () =>
      getMacDeviceColumns({
        onRemoveBinding: handleRemoveBinding,
        onDeleteDevice: (id) => setDeleteDeviceId(id),
      }),
    [handleRemoveBinding]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-medium leading-tight text-foreground">MAC binding</h1>
            <Badge variant="secondary" className="font-mono">
              {stats.totalDevices} devices
            </Badge>
          </div>
          <p className="text-sm text-subtle-foreground">Link controller MAC addresses to underpasses</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => refetch()} disabled={isFetching} title="Refresh">
            <RotateCw className={cn(isFetching && 'animate-spin')} strokeWidth={1.5} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{kpi.label}</div>
              {isLoading ? (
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

      {/* Bind form */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base font-medium text-foreground">Bind a MAC address</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Select underpasses that share one controller
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleBind}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Underpass selector */}
              <div className="space-y-2 md:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <Label className="text-sm font-medium">Underpasses</Label>
                    <span className="font-mono text-xs text-muted-foreground">{selectedIds.length} selected</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleSelectAll}
                    className="text-subtle-foreground"
                  >
                    {selectedIds.length === selectorUnderpasses.length ? 'Deselect all' : 'Select all'}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                  <Input
                    placeholder="Search"
                    value={underpassSearch}
                    onChange={(e) => setUnderpassSearch(e.target.value)}
                    className="h-8 pl-8 pr-3 text-sm"
                  />
                </div>

                <div className="max-h-44 space-y-0.5 overflow-y-auto rounded-lg border border-border p-1">
                  {selectorUnderpasses.map((u) => {
                    const isSelected = selectedIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150 ease-ui',
                          isSelected ? 'bg-muted' : 'hover:bg-muted/60'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(u.id)}
                            className="size-4 shrink-0 cursor-pointer rounded accent-brand"
                          />
                          <span className="truncate text-foreground">{u.underpass_name}</span>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {u.mac_id || 'No MAC'}
                        </span>
                      </label>
                    );
                  })}
                  {!selectorUnderpasses.length && (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No underpasses found
                    </p>
                  )}
                </div>
              </div>

              {/* MAC input and submit */}
              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mac_id" className="text-sm font-medium">
                    MAC address
                  </Label>
                  <Input
                    id="mac_id"
                    value={macId}
                    onChange={(e) => setMacId(e.target.value)}
                    placeholder="00:00:00:00:00:00"
                    className="h-9 font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    6-byte hexadecimal
                  </p>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={bindMac.isPending || !selectedIds.length || !macId.trim()}
                  className="w-full"
                >
                  {bindMac.isPending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
                  Bind to {selectedIds.length || '0'} underpass{selectedIds.length !== 1 ? 'es' : ''}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Registered devices */}
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <CardTitle className="text-base font-medium text-foreground">MAC devices</CardTitle>
              <CardDescription className="font-mono text-xs text-muted-foreground">
                {filteredRecords.length} of {deviceRecords.length}
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
              <Input
                placeholder="Search"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="h-9 pl-9 pr-8 text-sm"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                >
                  <X className="size-4" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError ? (
            <div className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load MAC bindings</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
                Retry
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredRecords}
              loading={isLoading}
              pageSize={10}
              emptyMessage={
                tableSearch
                  ? 'No MAC devices match your search'
                  : 'No MAC devices registered'
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Delete device confirmation */}
      <ConfirmDialog
        open={deleteDeviceId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDeviceId(null);
        }}
        title="Delete MAC device"
        description="Underpasses linked to this MAC address will be unlinked."
        confirmLabel="Delete device"
        variant="destructive"
        onConfirm={handleDeleteDevice}
        loading={deleteMacDevice.isPending}
      />
    </div>
  );
}
