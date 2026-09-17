'use client';

import { useState, useMemo, useCallback } from 'react';
import { useMacBinding, useBindMac, useRemoveMacBinding, useDeleteMacDevice } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/tables/data-table';
import { getMacDeviceColumns, MacDeviceRecord } from '@/components/tables/mac-device-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Link2,
  Cpu,
  Building2,
  CheckCircle2,
  Loader2,
  Search,
  RotateCw,
  X,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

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

  // Executive KPI summary metrics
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
      toast.error('Please select at least one underpass');
      return;
    }
    if (!macId.trim()) {
      toast.error('MAC ID is required');
      return;
    }
    try {
      await bindMac.mutateAsync({ underpass_ids: selectedIds, mac_id: macId.trim() });
      toast.success('MAC ID bound successfully');
      setSelectedIds([]);
      setMacId('');
    } catch {
      toast.error('Failed to bind MAC ID');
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
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Hardware MAC Binding
            </h1>
            <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.totalDevices} Devices
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Associate telemetry control hardware devices and network MAC addresses with physical underpass stations.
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
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Bound Hardware Devices</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Cpu className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.totalDevices}</span>
            <span className="text-xs text-muted-foreground">MACs</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Registered telemetry controllers
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Underpass Coverage</span>
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.boundPct}%</span>
            <span className="text-xs text-muted-foreground">({stats.boundUnderpasses}/{stats.totalUnderpasses})</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Underpasses with hardware bound
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Awaiting Hardware</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.unboundUnderpasses}</span>
            <span className="text-xs text-muted-foreground">Underpasses</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Pending MAC configuration
          </div>
        </Card>
      </div>

      {/* Binding Form Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Link2 className="size-5 text-primary" />
            Bind Hardware MAC to Underpasses
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Select one or more underpasses and provide their shared hardware MAC identifier.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5">
          <form onSubmit={handleBind} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Left 2 Cols: Underpass Selector */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Select Underpasses ({selectedIds.length} chosen)</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleSelectAll}
                    className="text-xs text-primary"
                  >
                    {selectedIds.length === selectorUnderpasses.length ? 'Deselect All' : 'Select All'}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-muted-foreground" />
                  <Input
                    placeholder="Search underpasses..."
                    value={underpassSearch}
                    onChange={(e) => setUnderpassSearch(e.target.value)}
                    className="h-8 text-xs pl-8 pr-3 rounded-lg mb-2"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto border border-border/70 rounded-xl p-2 space-y-1 bg-background/50">
                  {selectorUnderpasses.map((u) => {
                    const isSelected = selectedIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs ${
                          isSelected ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(u.id)}
                            className="size-4 rounded border-gray-300 text-primary cursor-pointer"
                          />
                          <span className="font-medium text-foreground truncate">{u.underpass_name}</span>
                        </div>
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] shrink-0 font-normal px-2 py-0"
                        >
                          {u.mac_id || 'No MAC'}
                        </Badge>
                      </label>
                    );
                  })}
                  {!selectorUnderpasses.length && (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      No matching underpasses found.
                    </p>
                  )}
                </div>
              </div>

              {/* Right Col: MAC Input & Submit */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <Label htmlFor="mac_id" className="text-xs font-semibold">
                    MAC Address
                  </Label>
                  <Input
                    id="mac_id"
                    value={macId}
                    onChange={(e) => setMacId(e.target.value)}
                    placeholder="e.g. 24:6F:28:AB:CD:EF"
                    className="h-9 font-mono text-xs rounded-xl"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Standard 6-byte hexadecimal format.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={bindMac.isPending || !selectedIds.length || !macId.trim()}
                  className="w-full h-9 rounded-xl font-semibold shadow-xs"
                >
                  {bindMac.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
                  Bind MAC to {selectedIds.length || '0'} Underpasses
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Bound Devices DataTable */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Registered MAC Hardware Devices
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredRecords.length} of {deviceRecords.length} registered hardware devices
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search MAC or underpass..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="h-9 text-xs pl-9 pr-8 rounded-xl bg-background/80"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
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
              <p className="text-destructive font-medium text-sm">Failed to load MAC binding data</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredRecords}
                loading={isLoading}
                pageSize={10}
                emptyMessage={
                  tableSearch
                    ? 'No MAC devices match your search.'
                    : 'No MAC devices registered. Bind a MAC above.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Device Confirmation Modal */}
      <ConfirmDialog
        open={deleteDeviceId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDeviceId(null);
        }}
        title="Delete MAC Device"
        description="Are you sure you want to delete this MAC device? Any underpasses linked to this MAC address will be unlinked."
        confirmLabel="Delete Device"
        variant="destructive"
        onConfirm={handleDeleteDevice}
        loading={deleteMacDevice.isPending}
      />
    </div>
  );
}
